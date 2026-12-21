import api from '../config/axios'
import type { ApiResponse } from '../types/ApiResponse'
import type {
    StudentEnrollmentData,
    StudentEnrollmentStatusesData,
    StudentGraphData,
} from '../types/StudentJsonData'
import { getApiErrorStatus } from '../utils/apiError'

function getStudentDataPath(studentId: number, resource: string) {
    if (!Number.isInteger(studentId) || studentId < 1) {
        throw new Error('Student id must be a positive integer')
    }

    return `/students/${studentId}/${resource}`
}

export function isStudentGradeDataMissingError(error: unknown): boolean {
    return getApiErrorStatus(error) === 404
}

export async function getStudentEnrollment(
    studentId: number,
): Promise<StudentEnrollmentData> {
    const response = await api.get<ApiResponse<StudentEnrollmentData>>(
        getStudentDataPath(studentId, 'enrollments'),
    )

    return response.data.data
}

export async function getStudentEnrollmentStatuses(
    studentId: number,
): Promise<StudentEnrollmentStatusesData> {
    const response = await api.get<ApiResponse<StudentEnrollmentStatusesData>>(
        getStudentDataPath(studentId, 'enrollment-statuses'),
    )

    return response.data.data
}

export async function getStudentGraphs(
    studentId: number,
): Promise<StudentGraphData> {
    const response = await api.get<ApiResponse<StudentGraphData>>(
        getStudentDataPath(studentId, 'performance-summary'),
    )

    return response.data.data
}
