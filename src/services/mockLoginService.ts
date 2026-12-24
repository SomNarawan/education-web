import api from '../config/axios'
import type { MockLoginStudent, MockLoginUser } from '../types/MockLogin'

const mockLoginBaseUrl = import.meta.env.VITE_API_URL ?? ''

export async function searchMockLoginUsers(
    query: string,
): Promise<MockLoginUser[]> {
    const response = await api.get<MockLoginUser[]>(
        '/mock-login/search',
        { params: { q: query } },
    )

    return response.data
}

export interface MockLoginExtraRoles {
    admin?: boolean
    /** Ignored by the API when it runs in production. */
    departmentHead?: boolean
}

export function mockLoginRedirectUrl(
    nontriId: string,
    { admin = false, departmentHead = false }: MockLoginExtraRoles = {},
) {
    const params = new URLSearchParams()
    if (admin) params.set('admin', '1')
    if (departmentHead) params.set('department_head', '1')
    const query = params.toString()

    return `${mockLoginBaseUrl}/mock-login/system-teacher/${encodeURIComponent(nontriId)}${
        query ? `?${query}` : ''
    }`
}

export async function searchMockLoginStudents(
    query: string,
): Promise<MockLoginStudent[]> {
    const response = await api.get<MockLoginStudent[]>(
        '/mock-login/students/search',
        { params: { q: query } },
    )

    return response.data
}

export function mockStudentLoginRedirectUrl(studentCode: string) {
    return `${mockLoginBaseUrl}/mock-login/student/${encodeURIComponent(studentCode)}`
}
