import api from '../config/axios'
import type { AdvisorHistory, AdvisorHistoryStudent, AdvisorPrerequisiteSubject, AdvisorSourceStatus, AdvisorSummary, DepartmentDashboardOptions, DepartmentDashboardScope, DashboardGpaxKey } from '../types/AdvisorSummary'
import type { ApiResponse } from '../types/ApiResponse'

async function getDashboardData<T>(path: string, scope?: DepartmentDashboardScope): Promise<T> {
    const base = scope ? '/students/department-dashboard' : '/students/advisor-summary'
    const response = await api.get<ApiResponse<T>>(base + path, { params: scope && scopeParams(scope) })
    return response.data.data
}

// Empty values are left out by axios, so an unfiltered scope sends nothing.
function scopeParams({ teacherId, calendar, curriculumId, term }: DepartmentDashboardScope) {
    return {
        teacher_id: teacherId || undefined,
        calendar,
        curriculum_id: curriculumId,
        academic_year: term?.academicYear,
        semester: term?.semester,
    }
}

export function getDepartmentDashboardOptions(): Promise<DepartmentDashboardOptions> {
    return getDashboardData('/options', {})
}

export function getAdvisorSummary(scope?: DepartmentDashboardScope): Promise<AdvisorSummary> {
    return getDashboardData('', scope)
}

export function getAdvisorHistory(scope?: DepartmentDashboardScope): Promise<AdvisorHistory> {
    return getDashboardData('/history', scope)
}

export async function getAdvisorGpaxStudents(range: DashboardGpaxKey, scope?: DepartmentDashboardScope): Promise<AdvisorHistoryStudent[]> {
    const data = await getDashboardData<{ students: AdvisorHistoryStudent[] }>(`/gpax/${range}`, scope)
    return data.students
}

export async function getAdvisorTermStudents(academicYear: number, semester: number, scope?: DepartmentDashboardScope): Promise<AdvisorHistoryStudent[]> {
    const data = await getDashboardData<{ students: AdvisorHistoryStudent[] }>(`/history/${academicYear}/${semester}`, scope)
    return data.students
}

export async function getAdvisorTermMissingStudents(academicYear: number, semester: number, scope?: DepartmentDashboardScope): Promise<AdvisorHistoryStudent[]> {
    const data = await getDashboardData<{ students: AdvisorHistoryStudent[] }>(`/history/${academicYear}/${semester}/missing`, scope)
    return data.students
}

export async function getAdvisorPrerequisites(subjectIds: number[], signal: AbortSignal): Promise<AdvisorPrerequisiteSubject[]> {
    const response = await api.post<ApiResponse<AdvisorPrerequisiteSubject[]>>(
        '/students/advisor-dashboard/prerequisites',
        { subject_ids: subjectIds },
        { signal },
    )
    return response.data.data
}

export async function getAdvisorSourceStatus(signal: AbortSignal): Promise<AdvisorSourceStatus> {
    const response = await api.get<ApiResponse<{ status: AdvisorSourceStatus }>>(
        '/students/advisor-dashboard/source-status/cmis',
        { signal },
    )
    return response.data.data.status
}
