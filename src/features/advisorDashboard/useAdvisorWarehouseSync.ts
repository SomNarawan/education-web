import { useEffect, useRef, useState } from 'react'
import { getAdvisorWarehouseSyncStatus, requestAdvisorWarehouseSync } from '../../services/advisorSummaryService'
import type { AdvisorWarehouseSyncStatus } from '../../types/AdvisorSummary'

const waitForNextCheck = () => new Promise<void>((resolve) => window.setTimeout(resolve, 3000))

export function useAdvisorWarehouseSync(onCompleted: () => void) {
    const [status, setStatus] = useState<AdvisorWarehouseSyncStatus | 'requesting' | null>(null)
    const active = useRef<AbortController | null>(null)

    useEffect(() => () => active.current?.abort(), [])

    const requestSync = async () => {
        if (active.current) return
        const controller = new AbortController()
        active.current = controller
        setStatus('requesting')

        try {
            let result = await requestAdvisorWarehouseSync(controller.signal)
            while (!controller.signal.aborted && (result === 'queued' || result === 'running')) {
                setStatus(result)
                await waitForNextCheck()
                if (controller.signal.aborted) return
                result = await getAdvisorWarehouseSyncStatus(controller.signal)
            }
            if (controller.signal.aborted) return
            setStatus(result)
            if (result === 'completed' || result === 'up_to_date') onCompleted()
        } catch {
            if (!controller.signal.aborted) setStatus('failed')
        } finally {
            if (active.current === controller) active.current = null
        }
    }

    return { status, busy: status === 'requesting' || status === 'queued' || status === 'running', requestSync }
}
