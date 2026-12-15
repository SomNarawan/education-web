import { toast, toastApiError } from '../../config/toast'
import { useCallback, useState } from 'react'
import { useAsyncData } from '../../hooks/useAsyncData'
import {
    getStudentAcademicPeriodPreview,
    getStudentAcademicPeriodSyncHistory,
    syncStudentAcademicPeriods,
} from '../../services/studentAcademicPeriodSyncService'
import type {
    StudentAcademicPeriodPreview,
    StudentAcademicPeriodSyncHistory,
} from '../../types/StudentAcademicPeriodSync'
import { logError } from '../../utils/logger'

interface AcademicPeriodSyncData {
    preview: StudentAcademicPeriodPreview | null
    history: StudentAcademicPeriodSyncHistory[]
}

async function fetchSyncData(): Promise<AcademicPeriodSyncData> {
    const [preview, history] = await Promise.all([
        getStudentAcademicPeriodPreview(),
        getStudentAcademicPeriodSyncHistory(),
    ])

    return { preview, history }
}

function handleLoadError(error: unknown) {
    logError('Unable to load student academic period sync', error)
    toastApiError(error, 'โหลดข้อมูลชั้นปีและภาคการศึกษาไม่สำเร็จ')
}

export function useAcademicPeriodSync() {
    const [selectedHistory, setSelectedHistory] = useState<StudentAcademicPeriodSyncHistory | null>(null)
    const [syncing, setSyncing] = useState(false)
    const [confirmOpen, setConfirmOpen] = useState(false)
    const {
        data: { preview, history },
        loading,
        reload: loadData,
    } = useAsyncData(fetchSyncData, {
        initialData: { preview: null, history: [] },
        onError: handleLoadError,
    })

    const syncAcademicPeriods = useCallback(async () => {
        setSyncing(true)
        try {
            const results = await syncStudentAcademicPeriods()
            setConfirmOpen(false)
            const successful = results.filter((item) => item.status === 'success')
            const partial = results.filter((item) => item.status === 'partial')
            const updated = results.reduce((sum, item) => sum + item.updated_count, 0)

            if (successful.length === results.length) {
                toast.success(`Sync สำเร็จ ${results.length} กลุ่ม อัปเดตนิสิต ${updated.toLocaleString()} คน`)
            } else if (successful.length > 0 || partial.length > 0) {
                toast.warning(`Sync สำเร็จบางส่วน (${successful.length + partial.length}/${results.length} กลุ่ม) กรุณาตรวจสอบประวัติ`)
            } else {
                toast.error('Sync ไม่สำเร็จ กรุณาตรวจสอบประวัติ')
            }
            loadData()
        } catch (syncError) {
            setConfirmOpen(false)
            logError('Unable to sync student academic periods', syncError)
            toastApiError(syncError, 'Sync ชั้นปีและภาคการศึกษาไม่สำเร็จ')
        } finally {
            setSyncing(false)
        }
    }, [loadData])

    return {
        preview,
        history,
        selectedHistory,
        loading,
        syncing,
        confirmOpen,
        loadData,
        syncAcademicPeriods,
        setConfirmOpen,
        setSelectedHistory,
    }
}
