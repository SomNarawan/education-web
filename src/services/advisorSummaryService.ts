import api from '../config/axios'
import type { AdvisorHistory, AdvisorHistoryStudent, AdvisorPrerequisiteSubject, AdvisorSource, AdvisorSourceStatus, AdvisorSummary, AdvisorWarehouseBacklog, GpaxRanges } from '../types/AdvisorSummary'
import type { ApiResponse } from '../types/ApiResponse'

// The API reads the advisor from the signed-in teacher's token.
export async function getAdvisorSummary(): Promise<AdvisorSummary> {
    const response = await api.get<ApiResponse<AdvisorSummary>>(
        '/students/advisor-summary',
    )

    return response.data.data
}

export async function getAdvisorHistory(): Promise<AdvisorHistory> {
    const response = await api.get<ApiResponse<AdvisorHistory>>(
        '/students/advisor-summary/history',
    )

    return response.data.data
}

export async function getAdvisorGpaxStudents(range: keyof GpaxRanges): Promise<AdvisorHistoryStudent[]> {
    const response = await api.get<ApiResponse<{ students: AdvisorHistoryStudent[] }>>(
        `/students/advisor-summary/gpax/${range}`,
    )
    return response.data.data.students
}

export async function getAdvisorTermStudents(academicYear: number, semester: number): Promise<AdvisorHistoryStudent[]> {
    const response = await api.get<ApiResponse<{ students: AdvisorHistoryStudent[] }>>(
        `/students/advisor-summary/history/${academicYear}/${semester}`,
    )

    return response.data.data.students
}

export async function getAdvisorPrerequisites(subjectIds: number[], signal: AbortSignal): Promise<AdvisorPrerequisiteSubject[]> {
    const response = await api.post<ApiResponse<AdvisorPrerequisiteSubject[]>>(
        '/students/advisor-dashboard/prerequisites',
        { subject_ids: subjectIds },
        { signal },
    )
    return response.data.data
}

export async function getDepartmentAdvisorReport(signal: AbortSignal): Promise<AdvisorWarehouseBacklog> {
    const response = await api.get<ApiResponse<AdvisorWarehouseBacklog>>(
        '/students/advisor-dashboard/v2/course-backlog',
        { params: { scope: 'department' }, signal },
    )
    return response.data.data
}

export async function getAdvisorSourceStatus(source: AdvisorSource, signal: AbortSignal): Promise<AdvisorSourceStatus> {
    const response = await api.get<ApiResponse<{ status: AdvisorSourceStatus }>>(
        `/students/advisor-dashboard/source-status/${source}`,
        { signal },
    )
    return response.data.data.status
}
