import { useCallback } from 'react'
import { toastApiError } from '../../config/toast'
import { useAsyncData } from '../../hooks/useAsyncData'
import { getAdvisorSummary } from '../../services/advisorSummaryService'
import type { AdvisorSummary, DepartmentDashboardScope } from '../../types/AdvisorSummary'
import { logError } from '../../utils/logger'

function handleLoadError(error: unknown) {
    logError('Unable to load advisor summary', error)
    toastApiError(error, 'โหลดข้อมูลภาพรวมนิสิตในที่ปรึกษาไม่สำเร็จ')
}

export function useAdvisorSummary(scope?: DepartmentDashboardScope, enabled = true) {
    const fetcher = useCallback(() => enabled ? getAdvisorSummary(scope) : Promise.resolve(null), [scope, enabled])
    const { data, error, loading, reload } = useAsyncData<AdvisorSummary | null>(
        fetcher,
        { initialData: null, onError: handleLoadError, keepPreviousData: !!scope },
    )

    return {
        summary: scope && (loading || error) ? null : data,
        advisors: data?.advisors ?? [],
        error,
        loading,
        load: reload,
    }
}
