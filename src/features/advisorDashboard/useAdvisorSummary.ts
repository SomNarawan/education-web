import { toastApiError } from '../../config/toast'
import { useAsyncData } from '../../hooks/useAsyncData'
import { getAdvisorSummary } from '../../services/advisorSummaryService'
import type { AdvisorSummary } from '../../types/AdvisorSummary'
import { logError } from '../../utils/logger'

function handleLoadError(error: unknown) {
    logError('Unable to load advisor summary', error)
    toastApiError(error, 'โหลดข้อมูลภาพรวมนิสิตในที่ปรึกษาไม่สำเร็จ')
}

export function useAdvisorSummary() {
    const { data, loading, reload } = useAsyncData<AdvisorSummary | null>(
        getAdvisorSummary,
        { initialData: null, onError: handleLoadError },
    )

    return {
        summary: data,
        loading,
        load: reload,
    }
}
