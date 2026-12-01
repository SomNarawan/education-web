import {
    expect,
    test,
    type APIRequestContext,
    type Page,
} from '@playwright/test'

// Runs against the real API and its database (see playwright.config.ts).
const API = process.env.E2E_API_URL ?? 'http://localhost:8000/api'
const AUTHOR = 'fengvry'
const OTHER_TEACHER = 'mock-teacher'

// php artisan serve answers one request at a time and the detail page makes
// about a dozen, so these pages take longer than the default 30 s.
test.describe.configure({ timeout: 120_000 })
const slowExpect = expect.configure({ timeout: 60_000 })

interface Note {
    id: number
    created_by: string
    deleted_at: string | null
}

async function tokenFor(request: APIRequestContext, nontriId: string) {
    const response = await request.get(
        `${API}/mock-login/system-teacher/${nontriId}`,
        { maxRedirects: 0 },
    )
    const location = response.headers()['location'] ?? ''
    const token = location ? new URL(location).searchParams.get('token') : null

    expect(token, `mock login for ${nontriId}`).toBeTruthy()

    return token as string
}

/**
 * A student with an active note written by AUTHOR, or null when the
 * database has none.
 */
async function studentWithAuthorNote(
    request: APIRequestContext,
    token: string,
): Promise<number | null> {
    const headers = { Authorization: `Bearer ${token}` }
    const students = (await (await request.get(`${API}/students`, { headers })).json())
        .data as { id: number }[]

    for (const student of students) {
        const response = await request.get(`${API}/notes?student_id=${student.id}`, {
            headers,
        })
        const notes = (await response.json()).data as Note[]

        if (notes.some((note) => note.created_by === AUTHOR && !note.deleted_at)) {
            return student.id
        }
    }

    return null
}

async function signIn(page: Page, token: string) {
    await page.goto(`/auth/callback?token=${token}`)
    // Wait for the role's landing page, or its redirect would override the
    // next navigation.
    await page.waitForURL(
        (url) => url.pathname !== '/' && !url.pathname.includes('/auth/callback'),
    )
}

async function openNoteHistory(page: Page, studentId: number) {
    await page.goto(`/students/department/detail/${studentId}`)
    await page.getByRole('button', { name: 'ดูประวัติ Note' }).click()

    const dialog = page.getByRole('dialog', { name: 'ประวัติ Note' })
    await slowExpect(dialog.locator('tbody tr').first()).toBeVisible()

    return dialog
}

test('TC-STUDENT-001 หน้ารายละเอียดนิสิตโหลดข้อมูลผลการเรียนด้วย id และผู้เขียนลบ Note ของตัวเองได้', async ({
    page,
    request,
}) => {
    const token = await tokenFor(request, AUTHOR)
    const studentId = await studentWithAuthorNote(request, token)
    test.skip(studentId === null, `no active note written by ${AUTHOR}`)

    const academicCalls: { url: string; status: number }[] = []
    page.on('response', (response) => {
        if (/\/api\/students\/[^/]+\/(enrollments|enrollment-statuses|performance-summary|academic-overview)/.test(response.url())) {
            academicCalls.push({ url: response.url(), status: response.status() })
        }
    })

    await signIn(page, token)
    const dialog = await openNoteHistory(page, studentId as number)

    // Grade data is requested by the student's id, never by student code.
    expect(academicCalls.length).toBeGreaterThan(0)
    for (const call of academicCalls) {
        expect(call.url).toContain(`/api/students/${studentId}/`)
        expect([200, 404]).toContain(call.status)
    }

    await slowExpect(dialog.locator('button.ant-btn-dangerous').first()).toBeVisible()

    await page.screenshot({
        path: 'test-results/screenshots/TC-STUDENT-001-author-notes.png',
        fullPage: true,
    })
})

test('TC-STUDENT-002 อาจารย์ที่ไม่ได้เขียน Note ไม่เห็นปุ่มลบ', async ({
    page,
    request,
}) => {
    const studentId = await studentWithAuthorNote(
        request,
        await tokenFor(request, AUTHOR),
    )
    test.skip(studentId === null, `no active note written by ${AUTHOR}`)

    await signIn(page, await tokenFor(request, OTHER_TEACHER))
    const dialog = await openNoteHistory(page, studentId as number)

    await expect(dialog.locator('button.ant-btn-dangerous')).toHaveCount(0)

    await page.screenshot({
        path: 'test-results/screenshots/TC-STUDENT-002-other-teacher-notes.png',
        fullPage: true,
    })
})
