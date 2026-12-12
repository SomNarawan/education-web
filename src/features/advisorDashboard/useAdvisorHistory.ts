import { useCallback } from 'react'
import { useAsyncData } from '../../hooks/useAsyncData'
import { getAdvisorHistory } from '../../services/advisorSummaryService'
import type { AdvisorHistory, DepartmentDashboardScope } from '../../types/AdvisorSummary'
import { logError } from '../../utils/logger'

function handleLoadError(error: unknown) {
    logError('Unable to load advisor history', error)
}

export function useAdvisorHistory(scope?: DepartmentDashboardScope) {
    const fetcher = useCallback(() => getAdvisorHistory(scope), [scope])
    const { data, loading, error, reload } = useAsyncData<AdvisorHistory | null>(
        fetcher,
        { initialData: null, onError: handleLoadError },
    )
    return {
        history: data,
        loading,
        loadError: error ? 'โหลดข้อมูลย้อนหลังไม่สำเร็จ' : null,
        load: reload,
    }
}
