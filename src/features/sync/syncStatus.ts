import type {
    SyncOutcome,
    SyncRunResult,
    SyncStatus,
} from '../../types/SyncData'

/** What each status is called, in the tables and in the run's details. */
export const syncStatusDisplay: Record<
    SyncStatus,
    {
        color: string
        label: string
        alertType: 'success' | 'info' | 'warning' | 'error'
        description: string
    }
> = {
    waiting: {
        color: 'default',
        label: 'ยังไม่ Sync',
        alertType: 'info',
        description: 'ยังไม่เคย Sync',
    },
    running: {
        color: 'processing',
        label: 'กำลัง Sync',
        alertType: 'info',
        description: 'กำลัง Sync',
    },
    updated: {
        color: 'success',
        label: 'อัปเดตแล้ว',
        alertType: 'success',
        description: 'อัปเดตข้อมูลแล้ว',
    },
    up_to_date: {
        color: 'blue',
        label: 'ไม่ได้ update',
        alertType: 'info',
        description: 'ไม่ได้ update เนื่องจากข้อมูลเป็นปัจจุบันแล้ว',
    },
    not_updated: {
        color: 'warning',
        label: 'ไม่ได้ update',
        alertType: 'warning',
        description: 'ไม่ได้ update ข้อมูล กรุณาดูสาเหตุ',
    },
    partial: {
        color: 'warning',
        label: 'อัปเดตบางส่วน',
        alertType: 'warning',
        description: 'อัปเดตข้อมูลได้บางส่วน',
    },
    failed: {
        color: 'error',
        label: 'ไม่สำเร็จ',
        alertType: 'error',
        description: 'Sync ไม่สำเร็จ',
    },
}

/** The result of a request that failed before the API could report one. */
export function createFailedResult(message: string): SyncRunResult {
    return {
        outcome: 'failed',
        updated: [],
        not_updated: [],
        failed: [message],
        notes: [],
    }
}

function getNoticeDescription(
    outcome: SyncOutcome,
    result: SyncRunResult,
): string | undefined {
    const lines = [
        ...result.updated.map((line) => `อัปเดตแล้ว: ${line}`),
        ...result.failed.map((line) => `ไม่สำเร็จ: ${line}`),
        // The title already says this when nothing else happened.
        ...(outcome === 'up_to_date' ? [] : result.not_updated),
    ]

    return lines.length > 0 ? lines.join(' · ') : undefined
}

/** The toast shown when a sync finishes. */
export function getSyncNotice(label: string, result: SyncRunResult) {
    const display = syncStatusDisplay[result.outcome]

    return {
        type: display.alertType,
        title: `${label}: ${display.description}`,
        description: getNoticeDescription(result.outcome, result),
    }
}
