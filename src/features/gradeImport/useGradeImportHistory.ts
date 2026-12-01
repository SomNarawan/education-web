import { toast } from '../../config/toast'
import { useCallback, useEffect, useRef } from 'react'
import { useAsyncData } from '../../hooks/useAsyncData'
import { getGradeImportHistory } from '../../services/gradeImportService'
import type { GradeImportHistory } from '../../types/GradeImport'
import { logError } from '../../utils/logger'
import {
    getErrorMessage,
    isGradeImportRunning,
    notifyGradeImportResult,
} from './gradeImportUtils'

const POLL_INTERVAL_MS = 3000

function handleLoadError(error: unknown) {
    logError('Unable to load grade import history', error)
    toast.error(
        getErrorMessage(error, 'โหลดประวัติการนำเข้าเกรดไม่สำเร็จ'),
    )
}

/**
 * The grade import history. While a job is queued or processing it is polled,
 * and the user is told the result of each import they started here.
 */
export function useGradeImportHistory() {
    // Imports started on this page whose result has not been announced yet.
    const pendingImports = useRef(new Map<number, GradeImportHistory>())

    const fetchHistory = useCallback(async () => {
        const records = await getGradeImportHistory()
        const missingImports = new Map(pendingImports.current)

        for (const record of records) {
            missingImports.delete(record.id)
        }

        // A just-queued import may not be listed yet; keep it visible.
        return [...missingImports.values(), ...records]
    }, [])

    const {
        data: history,
        setData: setHistory,
        loading,
        reload,
    } = useAsyncData(fetchHistory, {
        initialData: [],
        onError: handleLoadError,
    })

    const refreshSilently = useCallback(async () => {
        try {
            setHistory(await fetchHistory())
        } catch (error) {
            logError('Unable to refresh grade import history', error)
        }
    }, [fetchHistory, setHistory])

    useEffect(() => {
        for (const record of history) {
            if (
                !isGradeImportRunning(record.status) &&
                pendingImports.current.delete(record.id)
            ) {
                notifyGradeImportResult(record)
            }
        }
    }, [history])

    const hasRunningJobs = history.some((item) =>
        isGradeImportRunning(item.status),
    )

    useEffect(() => {
        if (!hasRunningJobs) return

        const intervalId = window.setInterval(() => {
            void refreshSilently()
        }, POLL_INTERVAL_MS)

        return () => window.clearInterval(intervalId)
    }, [hasRunningJobs, refreshSilently])

    /** Shows a newly submitted import and follows it until it finishes. */
    const addImport = useCallback(
        (record: GradeImportHistory) => {
            if (isGradeImportRunning(record.status)) {
                pendingImports.current.set(record.id, record)
                toast.info('เพิ่มงานนำเข้าเกรดลงในคิวแล้ว')
            } else {
                notifyGradeImportResult(record)
            }

            setHistory((current) => [
                record,
                ...current.filter((item) => item.id !== record.id),
            ])
            void refreshSilently()
        },
        [refreshSilently, setHistory],
    )

    return { history, loading, reload, addImport }
}
