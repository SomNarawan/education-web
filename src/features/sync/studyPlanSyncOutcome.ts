import type { SyncResult, SyncTableRecord } from '../../types/SyncData'
import { mapSyncResult } from './syncData'

interface SyncNotice {
    type: 'success' | 'warning' | 'error'
    message: string
}

interface StudyPlanSyncOutcome {
    record: Partial<SyncTableRecord>
    notice: SyncNotice
}

/**
 * The API counts regenerated students in updated_count and students that
 * failed in skipped_count; no update at all means the plan was unchanged.
 */
export function getStudyPlanSyncOutcome(
    result: SyncResult,
): StudyPlanSyncOutcome {
    const record = mapSyncResult(result)
    const updated = result.updated_count.toLocaleString()
    const failed = result.skipped_count.toLocaleString()

    if (result.status === 'failed') {
        return {
            record,
            notice: {
                type: 'error',
                message: result.skipped_count > 0
                    ? `Sync แผนการเรียนไม่สำเร็จ · อัปเดตนิสิตไม่สำเร็จ ${failed} คน (ดูรายละเอียดที่สาเหตุ)`
                    : 'Sync แผนการเรียนไม่สำเร็จ',
            },
        }
    }

    if (result.status === 'partial_success') {
        return {
            record,
            notice: {
                type: 'warning',
                message: `Sync แผนการเรียนสำเร็จบางส่วน · อัปเดตนิสิต ${updated} คน ไม่สำเร็จ ${failed} คน (ดูรายละเอียดที่สาเหตุ)`,
            },
        }
    }

    return {
        record,
        notice: {
            type: 'success',
            message: result.updated_count > 0
                ? `Sync แผนการเรียนสำเร็จ · อัปเดตข้อมูลนิสิต ${updated} คน`
                : 'Sync แผนการเรียนสำเร็จ · รายวิชาในแผนเป็นปัจจุบันแล้ว',
        },
    }
}
