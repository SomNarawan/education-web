import type {
    LatestSyncRecord,
    SyncResult,
    SyncRunResult,
    SyncRunRow,
    SyncTableDataType,
    SyncTableRecord,
    SyncType,
} from '../../types/SyncData'
import { formatThaiDateTime } from '../../utils/dateFormat'

export const studyPlanSyncType: SyncType = 4

const syncOptions: {
    label: string
    value: SyncTableDataType
    type: SyncType
}[] = [
    { label: 'คณะ', value: 'faculty', type: 1 },
    { label: 'ภาควิชา', value: 'department', type: 2 },
    { label: 'ปฏิทินการศึกษา', value: 'academic-calendar', type: 3 },
    { label: 'แผนการเรียน', value: 'study-plan', type: studyPlanSyncType },
]

function createWaitingRecord(
    key: SyncTableDataType,
    label: string,
): SyncTableRecord {
    return {
        key,
        label,
        inserted: null,
        updated: null,
        inactivated: null,
        skipped: null,
        status: 'waiting',
        syncedAt: null,
        syncedBy: null,
        result: null,
    }
}

/** What the tables and the details show of one sync. */
export function mapSyncResult(sync: SyncResult): Omit<SyncRunRow, 'label'> {
    // A study plan sync only updates students: it never adds or deactivates.
    const isStudyPlan = sync.sync_type === studyPlanSyncType

    return {
        inserted: isStudyPlan ? null : sync.inserted_count,
        updated: sync.updated_count,
        inactivated: isStudyPlan ? null : sync.inactivated_count,
        skipped: sync.skipped_count,
        status: sync.result.outcome,
        syncedAt: formatThaiDateTime(sync.created_at),
        syncedBy: sync.created_by,
        result: sync.result,
    }
}

/** One row per data type, with its latest sync if it has one. */
export function mapLatestSyncsToRecords(
    latestSyncs: LatestSyncRecord[],
): SyncTableRecord[] {
    return syncOptions.map((option) => {
        const sync = latestSyncs.find(
            (item) => item.sync_type === option.type,
        )

        if (!sync || sync.id === null) {
            return createWaitingRecord(option.value, option.label)
        }

        return {
            key: option.value,
            label: sync.sync_type_name || option.label,
            ...mapSyncResult(sync),
        }
    })
}

function findNote(result: SyncRunResult | null, prefix: string): string | null {
    return (
        result?.notes
            .find((note) => note.startsWith(prefix))
            ?.slice(prefix.length) ?? null
    )
}

/**
 * What a study plan sync was for. The plan is null when the sync failed before
 * knowing it; the curriculum also for syncs from before it was recorded.
 */
export function getStudyPlanSyncTarget(result: SyncRunResult | null) {
    return {
        curriculum: findNote(result, 'หลักสูตร: '),
        studyPlan: findNote(result, 'แผนการเรียน: '),
    }
}

export interface SyncHistoryRow extends SyncRunRow {
    key: number
}

export function mapSyncHistoryRow(sync: SyncResult): SyncHistoryRow {
    const option = syncOptions.find((item) => item.type === sync.sync_type)

    return {
        key: sync.id,
        label: sync.sync_type_name || (option?.label ?? '-'),
        ...mapSyncResult(sync),
    }
}
