export type SyncDataType = 'faculty' | 'department'

export type SyncTableDataType = SyncDataType | 'academic-calendar' | 'study-plan'

export type SyncType = 1 | 2 | 3 | 4

export type SyncExecutionStatus =
    | 'running'
    | 'success'
    | 'partial_success'
    | 'failed'

/**
 * How a sync ended. `status` is "success" both when data was written and when
 * it already matched; this tells the two apart.
 */
export type SyncOutcome =
    | 'running'
    | 'updated'
    | 'up_to_date'
    | 'not_updated'
    | 'partial'
    | 'failed'

/** What a sync did, as lines written for the user. */
export interface SyncRunResult {
    outcome: SyncOutcome
    updated: string[]
    /** Each line gives its reason. */
    not_updated: string[]
    failed: string[]
    notes: string[]
}

export interface GetSyncsParams {
    sync_type?: SyncType
    status?: SyncExecutionStatus
}

export interface GetSyncHistoryParams extends GetSyncsParams {
    page?: number
    per_page?: number
}

export interface SyncResult {
    id: number
    sync_type: SyncType
    sync_type_name?: string
    inserted_count: number
    updated_count: number
    inactivated_count: number
    skipped_count: number
    status: SyncExecutionStatus
    error_message: string | null
    result: SyncRunResult
    created_at: string
    created_by: string | null
    updated_at: string
    updated_by: string | null
}

/** A sync type's latest run; only the type is set when it never ran. */
export type LatestSyncRecord =
    | SyncResult
    | { id: null; sync_type: SyncType; sync_type_name: string }

export interface SyncHistoryData {
    items: SyncResult[]
    pagination: {
        current_page: number
        last_page: number
        per_page: number
        total: number
    }
}

export type SystemMasterDataStatus = 'active' | 'inactive'

interface SyncedDataBase {
    id: number
    created_at: string | null
    created_by: string | null
    updated_at: string | null
    updated_by: string | null
    status: SystemMasterDataStatus
    sync_id: number | null
}

export interface SyncedSystemFaculty extends SyncedDataBase {
    th_name: string
    en_name: string
    th_short_name: string
    en_short_name: string
}

export interface SyncedSystemDepartment extends SyncedDataBase {
    th_name: string
    en_name: string
    th_short_name: string
    en_short_name: string
    system_faculty_id: number
    faculty_name: string | null
}

export type SyncStatus = 'waiting' | SyncOutcome

/** One sync as the latest results, the history and the details show it. */
export interface SyncRunRow {
    label: string
    inserted: number | null
    updated: number | null
    inactivated: number | null
    skipped: number | null
    status: SyncStatus
    syncedAt: string | null
    syncedBy: string | null
    result: SyncRunResult | null
}

export interface SyncTableRecord extends SyncRunRow {
    key: SyncTableDataType
}
