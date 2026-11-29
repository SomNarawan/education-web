import { useCallback, useEffect, useState } from 'react'
import { useLatestRequest } from '../../hooks/useLatestRequest'
import { getAdvisorSummary } from '../../services/advisorSummaryService'
import type { AdvisorSummary } from '../../types/AdvisorSummary'

export function useAdvisorSummary() {
    const startRequest = useLatestRequest()
    const [summary, setSummary] = useState<AdvisorSummary | null>(null)
    const [loading, setLoading] = useState(true)
    const [loadError, setLoadError] = useState<string | null>(null)

    const load = useCallback(async () => {
        const isLatest = startRequest()
        setLoading(true)
        setLoadError(null)

        try {
            const result = await getAdvisorSummary()
            if (isLatest()) setSummary(result)
        } catch (error) {
            console.error('Unable to load advisor summary', error)
            if (isLatest()) setLoadError('โหลดข้อมูลภาพรวมนิสิตในที่ปรึกษาไม่สำเร็จ')
        } finally {
            if (isLatest()) setLoading(false)
        }
    }, [startRequest])

    useEffect(() => {
        // Initial API load is intentionally triggered when the page mounts.
        /* eslint-disable react-hooks/set-state-in-effect */
        void load()
        /* eslint-enable react-hooks/set-state-in-effect */
    }, [load])

    return { summary, loading, loadError, load }
}
