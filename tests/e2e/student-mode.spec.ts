import {
    expect,
    test,
    type APIRequestContext,
    type Page,
} from '@playwright/test'

// Student mode runs as its own frontend (VITE_APP_MODE=student), where the
// API's student mock login redirects. Start it with:
//   VITE_APP_MODE=student npx vite --mode localdeploy.private --port 3002 --strictPort
// (the mode file sets VITE_AUTH_PROVIDER=mock, which /auth/callback needs).
const STUDENT_WEB = process.env.E2E_STUDENT_URL ?? 'http://localhost:3002'
const API = process.env.E2E_API_URL ?? 'http://localhost:8000/api'
const STUDENT_CODE = process.env.E2E_STUDENT_CODE ?? '6020500001'

test.use({ baseURL: STUDENT_WEB })
test.describe.configure({ timeout: 120_000 })
const slowExpect = expect.configure({ timeout: 60_000 })

const academicDataPath =
    /\/api\/students\/[^/]+\/(enrollments|enrollment-statuses|performance-summary|academic-overview|unattempted-courses)$/

interface ApiCall {
    url: string
    status: number
}

function recordAcademicCalls(page: Page): ApiCall[] {
    const calls: ApiCall[] = []
    page.on('response', (response) => {
        if (academicDataPath.test(new URL(response.url()).pathname)) {
            calls.push({ url: response.url(), status: response.status() })
        }
    })

    return calls
}

async function studentToken(request: APIRequestContext, code: string) {
    const response = await request.get(`${API}/mock-login/student/${code}`, {
        maxRedirects: 0,
    })
    const location = response.headers()['location'] ?? ''
    const token = location ? new URL(location).searchParams.get('token') : null

    expect(token, `mock login for student ${code}`).toBeTruthy()

    return token as string
}

async function studentIdOf(request: APIRequestContext, token: string) {
    const me = await request.get(`${API}/me`, {
        headers: { Authorization: `Bearer ${token}` },
    })
    const studentId = (await me.json()).data.student_id as number | null

    expect(studentId, '/api/me returns the student_id claim').toBeGreaterThan(0)

    return studentId as number
}

function expectCallsByIdOnly(calls: ApiCall[], studentId: number) {
    expect(calls.length).toBeGreaterThan(0)
    for (const call of calls) {
        expect(call.url).toContain(`/api/students/${studentId}/`)
        expect(call.url).not.toContain(STUDENT_CODE)
        // 404 = no grade files imported yet for this student, which the page shows as empty.
        expect([200, 404]).toContain(call.status)
    }
}

test('TC-STUDENT-101 นิสิตล็อกอินผ่าน Mock Login แล้วหน้าหลักโหลดกราฟผลการเรียนด้วย id', async ({
    page,
    request,
}) => {
    const studentId = await studentIdOf(
        request,
        await studentToken(request, STUDENT_CODE),
    )
    const calls = recordAcademicCalls(page)

    await page.goto('/student/mock-login')
    await page.getByPlaceholder('รหัสนิสิต หรือ ชื่อ').fill(STUDENT_CODE)
    await page.getByPlaceholder('รหัสนิสิต หรือ ชื่อ').press('Enter')
    await page.getByRole('button', { name: 'เข้าสู่ระบบ' }).first().click()

    await page.waitForURL('**/student/home')
    await expect(page.getByRole('heading', { name: 'หน้าหลัก' })).toBeVisible()
    await slowExpect
        .poll(() => calls.some((call) => call.url.endsWith('/performance-summary')))
        .toBe(true)
    await page.waitForLoadState('networkidle')

    expectCallsByIdOnly(calls, studentId)
    await page.screenshot({
        path: 'test-results/screenshots/TC-STUDENT-101-student-home.png',
        fullPage: true,
    })
})

test('TC-STUDENT-102 หน้าผลการเรียนของนิสิตโหลดรายวิชาและสถานะการลงทะเบียนด้วย id', async ({
    page,
    request,
}) => {
    const token = await studentToken(request, STUDENT_CODE)
    const studentId = await studentIdOf(request, token)
    const calls = recordAcademicCalls(page)

    await page.goto(`/auth/callback?token=${token}`)
    await page.waitForURL('**/student/home')
    await page.goto('/student/grades')

    await expect(page.getByRole('heading', { name: 'ผลการเรียน' })).toBeVisible()
    await slowExpect
        .poll(() => [
            calls.some((call) => call.url.endsWith('/enrollments')),
            calls.some((call) => call.url.endsWith('/enrollment-statuses')),
        ])
        .toEqual([true, true])
    await page.waitForLoadState('networkidle')

    expectCallsByIdOnly(calls, studentId)
    await page.screenshot({
        path: 'test-results/screenshots/TC-STUDENT-102-student-grades.png',
        fullPage: true,
    })
})

test('TC-STUDENT-103 session เก่าที่ไม่มี studentId ยังโหลดข้อมูลได้ เพราะเติม id จาก /api/me', async ({
    page,
    request,
}) => {
    const token = await studentToken(request, STUDENT_CODE)
    const studentId = await studentIdOf(request, token)

    // A browser that signed in before the change: auth_user has no studentId.
    await page.addInitScript(({ storedToken, code }) => {
        if (sessionStorage.getItem('seeded')) return
        sessionStorage.setItem('seeded', '1')
        localStorage.setItem('auth_token', storedToken)
        localStorage.setItem('current_role', 'student')
        localStorage.setItem(
            'auth_user',
            JSON.stringify({ studentCode: code, roles: ['student'], currentRole: 'student' }),
        )
    }, { storedToken: token, code: STUDENT_CODE })
    const calls = recordAcademicCalls(page)

    await page.goto('/student/home')
    await expect(page.getByRole('heading', { name: 'หน้าหลัก' })).toBeVisible()
    await slowExpect
        .poll(() => calls.some((call) => call.url.endsWith('/performance-summary')))
        .toBe(true)
    await page.waitForLoadState('networkidle')

    expectCallsByIdOnly(calls, studentId)
    const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('auth_user') ?? '{}'))
    expect(stored.studentId).toBe(studentId)
    await page.screenshot({
        path: 'test-results/screenshots/TC-STUDENT-103-stale-session.png',
        fullPage: true,
    })
})

test('TC-STUDENT-104 นิสิตเปิดข้อมูลของคนอื่นด้วย id ไม่ได้ และ URL แบบรหัสนิสิตเดิมใช้ไม่ได้แล้ว', async ({
    request,
}) => {
    const token = await studentToken(request, STUDENT_CODE)
    const studentId = await studentIdOf(request, token)
    const headers = { Authorization: `Bearer ${token}` }
    const otherId = studentId === 1 ? 2 : 1

    for (const path of ['enrollments', 'enrollment-statuses', 'performance-summary']) {
        const own = await request.get(`${API}/students/${studentId}/${path}`, { headers })
        expect([200, 404], `own ${path}`).toContain(own.status())

        const other = await request.get(`${API}/students/${otherId}/${path}`, { headers })
        expect(other.status(), `other student's ${path}`).toBe(403)

        const byCode = await request.get(`${API}/students/${STUDENT_CODE}/${path}`, { headers })
        expect(byCode.status(), `old URL by student code: ${path}`).toBe(404)
    }
})
