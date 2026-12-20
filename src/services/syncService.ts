import api from '../config/axios'
import type { ApiResponse } from '../types/ApiResponse'
import type {
    GetSyncHistoryParams,
    GetSyncsParams,
    LatestSyncRecord,
    SyncDataType,
    SyncHistoryData,
    SyncResult,
    SyncedSystemDepartment,
    SyncedSystemFaculty,
} from '../types/SyncData'

const syncEndpoints: Record<SyncDataType, string> = {
    faculty: '/system-faculties/sync',
    department: '/system-departments/sync',
}

export async function syncMasterData(
    dataType: SyncDataType,
): Promise<SyncResult> {
    const response = await api.post<ApiResponse<SyncResult>>(
        syncEndpoints[dataType],
    )

    return response.data.data
}

/**
 * Refreshes one study plan from CMIS and, when its courses changed,
 * regenerates the data of every student on it. Waits until that is done.
 */
export async function syncStudyPlan(
    curriculumId: number,
    studyPlanId: number,
): Promise<SyncResult> {
    const response = await api.post<ApiResponse<SyncResult>>(
        '/study-plans/sync',
        {
            curriculum_id: curriculumId,
            study_plan_id: studyPlanId,
        },
    )

    return response.data.data
}

/** The latest run of each sync type. */
export async function getLatestSyncs(
    filters: GetSyncsParams = {},
): Promise<LatestSyncRecord[]> {
    const params: GetSyncsParams = {}

    if (filters.sync_type !== undefined) {
        params.sync_type = filters.sync_type
    }

    if (filters.status !== undefined) {
        params.status = filters.status
    }

    const response = await api.get<ApiResponse<LatestSyncRecord[]>>('/syncs', {
        params,
    })

    return response.data.data
}

/** One page of every past run, newest first. */
export async function getSyncHistory(
    params: GetSyncHistoryParams,
): Promise<SyncHistoryData> {
    // Axios leaves out the filters that are undefined.
    const response = await api.get<ApiResponse<SyncHistoryData>>(
        '/syncs/history',
        { params },
    )

    return response.data.data
}

export async function getSyncedSystemFaculties(): Promise<
    SyncedSystemFaculty[]
> {
    const response = await api.get<ApiResponse<SyncedSystemFaculty[]>>(
        '/system-faculties/all',
    )

    return response.data.data
}

export async function getSyncedSystemDepartments(): Promise<
    SyncedSystemDepartment[]
> {
    const response = await api.get<ApiResponse<SyncedSystemDepartment[]>>(
        '/system-departments/all',
    )

    return response.data.data
}
