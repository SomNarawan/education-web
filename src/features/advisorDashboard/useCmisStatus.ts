import { useCallback, useEffect, useRef, useState } from 'react'
import { getAdvisorSourceStatus } from '../../services/advisorSummaryService'
import type { AdvisorSourceStatus } from '../../types/AdvisorSummary'

/** Whether CMIS can answer the prerequisite lookups of the course backlog table. */
export function useCmisStatus() {
    const [cmisStatus, setCmisStatus] = useState<AdvisorSourceStatus>('checking')
    const request = useRef<AbortController | null>(null)
    const refresh = useCallback(() => {
        request.current?.abort()
        const controller = new AbortController()
        request.current = controller
        setCmisStatus('checking')
        void getAdvisorSourceStatus(controller.signal).then(
            status => {
                if (!controller.signal.aborted) setCmisStatus(status)
            },
            () => {
                if (!controller.signal.aborted) setCmisStatus('check_failed')
            },
        )
    }, [])

    useEffect(() => {
        /* eslint-disable react-hooks/set-state-in-effect */
        refresh()
        /* eslint-enable react-hooks/set-state-in-effect */
        return () => request.current?.abort()
    }, [refresh])

    return { cmisStatus, refresh }
}
