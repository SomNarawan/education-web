import api from '../config/axios'
import type { ApiResponse } from '../types/ApiResponse'
import type { StudentCreateFormOptions } from '../types/StudentCreateFormOptions'
import type { StudentListResponse } from '../types/StudentListResponse'
import type { StudentDetailResponse } from '../types/StudentDetailResponse'
import type {
    CreateStudentRequest,
    ListStudentsRequest,
    ResetStudentGradesRequest,
    ResetStudentGradesResponse,
    UpdateStudentRequest,
} from '../types/StudentRequest'
import { getStudentStatuses } from './listOfValueService'

export async function getStudents(
    filters: ListStudentsRequest = {},
): Promise<StudentListResponse[]> {
    const params: ListStudentsRequest = {
        ...filters,
        search_note: filters.search_note?.trim() || undefined,
        search_text: filters.search_text?.trim() || undefined,
    }

    const response = await api.get<ApiResponse<StudentListResponse[]>>(
        '/students',
        {
            params,
        },
    )

    return response.data.data
}

export async function getStudyingStudents(): Promise<StudentListResponse[]> {
    const statuses = await getStudentStatuses()
    const studyingStatus = statuses.find(({ name_th }) => name_th === 'กำลังศึกษา')

    if (!studyingStatus) {
        throw new Error('Studying student status is missing')
    }

    return getStudents({ student_status_id: studyingStatus.id })
}

export async function getStudentCreateFormOptions(): Promise<StudentCreateFormOptions> {
    const response = await api.get<ApiResponse<StudentCreateFormOptions>>(
        '/students/create-form-options',
    )

    return response.data.data
}

export async function getStudentDetail(
    id: number,
): Promise<StudentDetailResponse> {
    const response = await api.get<ApiResponse<StudentDetailResponse>>(
        `/students/${id}`,
    )

    return response.data.data
}

export async function getStudentDetailByCode(
    studentCode: string,
): Promise<StudentDetailResponse | null> {
    const normalizedStudentCode = studentCode.trim()

    if (!normalizedStudentCode) return null

    const students = await getStudents({ search_text: normalizedStudentCode })
    const student = students.find(
        (item) => item.student_code === normalizedStudentCode,
    )

    return student ? getStudentDetail(student.id) : null
}

export async function createStudent(
    data: CreateStudentRequest,
): Promise<StudentDetailResponse> {
    const response = await api.post<ApiResponse<StudentDetailResponse>>(
        '/students',
        data,
    )

    return response.data.data
}

export async function updateStudent(
    id: number,
    data: UpdateStudentRequest,
): Promise<StudentDetailResponse> {
    const response = await api.patch<ApiResponse<StudentDetailResponse>>(
        `/students/${id}`,
        data,
    )

    return response.data.data
}

export async function deleteStudent(id: number): Promise<void> {
    await api.delete<ApiResponse<null>>(`/students/${id}`)
}

export async function resetStudentGrades(
    studentCode: string,
    data: ResetStudentGradesRequest,
): Promise<ResetStudentGradesResponse> {
    const response = await api.delete<ApiResponse<ResetStudentGradesResponse>>(
        `/students/${encodeURIComponent(studentCode)}/grades`,
        { data },
    )

    return response.data.data
}
