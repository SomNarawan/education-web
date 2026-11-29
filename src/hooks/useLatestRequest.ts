import { useCallback, useRef } from 'react'

/**
 * Tracks the most recent async request so stale responses can be ignored.
 * Call `startRequest()` when a request begins and check the returned
 * `isLatest()` before applying its result or resetting loading state.
 */
export function useLatestRequest() {
    const sequenceRef = useRef(0)

    return useCallback(() => {
        const sequence = ++sequenceRef.current

        return () => sequence === sequenceRef.current
    }, [])
}
