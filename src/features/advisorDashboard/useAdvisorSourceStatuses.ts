import { useCallback, useEffect, useRef, useState } from 'react'
import { getAdvisorSourceStatus } from '../../services/advisorSummaryService'
import type { AdvisorSource, AdvisorSourceStatus } from '../../types/AdvisorSummary'

const checking: Record<AdvisorSource, AdvisorSourceStatus> = { cmis: 'checking', warehouse: 'checking' }

export function useAdvisorSourceStatuses() {
    const [statuses, setStatuses] = useState(checking)
    const request = useRef<AbortController | null>(null)
    const refresh = useCallback(() => {
        request.current?.abort()
        const controller = new AbortController()
        request.current = controller
        setStatuses(checking)

        for (const key of Object.keys(checking) as AdvisorSource[]) {
            void getAdvisorSourceStatus(key, controller.signal).then(
                status => {
                    if (!controller.signal.aborted) setStatuses(previous => ({ ...previous, [key]: status }))
                },
                () => {
                    if (!controller.signal.aborted) setStatuses(previous => ({ ...previous, [key]: 'check_failed' }))
                },
            )
        }
    }, [])

    useEffect(() => {
        /* eslint-disable react-hooks/set-state-in-effect */
        refresh()
        /* eslint-enable react-hooks/set-state-in-effect */
        return () => request.current?.abort()
    }, [refresh])

    return { statuses, refresh }
}
