import { toast } from '../../config/toast'
import type {
    GradeImportHistory,
    GradeImportStatus,
} from '../../types/GradeImport'
import { getApiErrorReason } from '../../utils/apiError'

export const statusDisplay: Record<
    GradeImportStatus,
    { color: string; label: string }
> = {
    queued: { color: 'default', label: 'รอประมวลผล' },
    processing: { color: 'processing', label: 'กำลังประมวลผล' },
    completed: { color: 'success', label: 'สำเร็จ' },
    completed_with_errors: { color: 'warning', label: 'สำเร็จบางส่วน' },
    failed: { color: 'error', label: 'ไม่สำเร็จ' },
}

export function getErrorMessage(error: unknown, fallback: string) {
    const reason = getApiErrorReason(error)
    if (reason) return reason

    return error instanceof Error && error.message ? error.message : fallback
}

export function getProgress(record: GradeImportHistory) {
    if (record.status === 'completed') return 100
    if (record.total_count === 0) return 0

    return Math.min(
        100,
        Math.round(
            ((record.success_count + record.failed_count) /
                record.total_count) *
                100,
        ),
    )
}

export function getProgressStatus(status: GradeImportStatus) {
    if (status === 'completed') return 'success' as const
    if (status === 'failed') return 'exception' as const
    if (status === 'processing') return 'active' as const

    return 'normal' as const
}

export function isGradeImportRunning(status: GradeImportStatus) {
    return status === 'queued' || status === 'processing'
}

export function notifyGradeImportResult(record: GradeImportHistory) {
    const { file_name, status, total_count, success_count, failed_count } = record

    if (status === 'failed' && total_count === 0) {
        toast.error(`นำเข้าเกรด ${file_name} ไม่สำเร็จ กรุณาตรวจสอบสาเหตุในประวัติการ Import`)
        return
    }

    const summary = `นำเข้าเกรด ${file_name} ทั้งหมด ${total_count} รายการ สำเร็จ ${success_count} รายการ และไม่สำเร็จ ${failed_count} รายการ`

    switch (status) {
        case 'completed':
            toast.success(summary)
            break
        case 'completed_with_errors':
            toast.warning(summary)
            break
        case 'failed':
            toast.error(summary)
            break
    }
}
