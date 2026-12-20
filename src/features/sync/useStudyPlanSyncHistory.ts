import { useCallback, useRef, useState } from 'react'
import { toastApiError } from '../../config/toast'
import { getSyncHistory } from '../../services/syncService'
import type { SyncResult } from '../../types/SyncData'
import { logError } from '../../utils/logger'
import { studyPlanSyncType } from './syncData'

/**
 * One page of past study plan syncs. The page calls `load` before opening the
 * history modal, so the modal opens with its rows.
 */
export function useStudyPlanSyncHistory() {
    const [runs, setRuns] = useState<SyncResult[]>([])
    const [total, setTotal] = useState(0)
    const [page, setPage] = useState(1)
    const [pageSize, setPageSize] = useState(10)
    const [loading, setLoading] = useState(false)
    const requestRef = useRef(0)

    /** Resolves to whether the page loaded; a newer request wins. */
    const load = useCallback(
        async (nextPage: number, nextPageSize: number) => {
            const request = ++requestRef.current
            setLoading(true)

            try {
                const data = await getSyncHistory({
                    sync_type: studyPlanSyncType,
                    page: nextPage,
                    per_page: nextPageSize,
                })

                if (request !== requestRef.current) return false

                setRuns(data.items)
                setTotal(data.pagination.total)
                setPage(nextPage)
                setPageSize(nextPageSize)
                return true
            } catch (error) {
                if (request !== requestRef.current) return false

                logError('Unable to load study plan sync history', error)
                toastApiError(error, 'โหลดประวัติการ Sync แผนการเรียนไม่สำเร็จ')
                return false
            } finally {
                if (request === requestRef.current) setLoading(false)
            }
        },
        [],
    )

    return { runs, total, page, pageSize, loading, load }
}

export type StudyPlanSyncHistoryState = ReturnType<
    typeof useStudyPlanSyncHistory
>
