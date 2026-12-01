import { useAsyncData } from '../../hooks/useAsyncData'
import { getAdvisorSummary } from '../../services/advisorSummaryService'
import type { AdvisorSummary } from '../../types/AdvisorSummary'
import { logError } from '../../utils/logger'

function logLoadError(error: unknown) {
    logError('Unable to load advisor summary', error)
}

export function useAdvisorSummary() {
    const { data, loading, error, reload } = useAsyncData<AdvisorSummary | null>(
        getAdvisorSummary,
        { initialData: null, onError: logLoadError },
    )

    return {
        summary: data,
        loading,
        loadError: error ? 'โหลดข้อมูลภาพรวมนิสิตในที่ปรึกษาไม่สำเร็จ' : null,
        load: reload,
    }
}
