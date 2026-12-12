import {
    useCallback,
    useEffect,
    useEffectEvent,
    useState,
    type SetStateAction,
} from 'react'

interface UseAsyncDataOptions<T> {
    initialData: T
    /** When false nothing is requested and `loading` stays false. */
    enabled?: boolean
    /**
     * Keep showing the previous inputs' data while new inputs load or after
     * they fail. By default the data goes back to `initialData` instead.
     */
    keepPreviousData?: boolean
    /** Runs once per failed request that is still current. */
    onError?: (error: unknown) => void
}

interface LoadedResult<T> {
    /** The request this result answers. */
    fetcher: (() => Promise<T>) | null
    version: number
    /** The fetcher that produced `data`; null for `initialData`. */
    dataFetcher: (() => Promise<T>) | null
    data: T
    error: unknown
}

/**
 * Loads data when the component mounts and again whenever `fetcher` changes
 * (wrap it in useCallback with its inputs as dependencies). A response that
 * arrives after the inputs changed or the component unmounted is ignored.
 *
 * `setData` edits the loaded data in place, e.g. after saving one row;
 * `reload` requests it again with the same inputs.
 */
export function useAsyncData<T>(
    fetcher: () => Promise<T>,
    {
        initialData,
        enabled = true,
        keepPreviousData = false,
        onError,
    }: UseAsyncDataOptions<T>,
) {
    const [version, setVersion] = useState(0)
    const [result, setResult] = useState<LoadedResult<T>>({
        fetcher: null,
        version: -1,
        dataFetcher: null,
        data: initialData,
        error: null,
    })

    const reportError = useEffectEvent((error: unknown) => {
        onError?.(error)
    })

    useEffect(() => {
        if (!enabled) return

        let current = true

        fetcher().then(
            (data) => {
                if (current) {
                    setResult({
                        fetcher,
                        version,
                        dataFetcher: fetcher,
                        data,
                        error: null,
                    })
                }
            },
            (error: unknown) => {
                if (!current) return

                setResult((previous) => ({
                    ...previous,
                    fetcher,
                    version,
                    error,
                }))
                reportError(error)
            },
        )

        return () => {
            current = false
        }
    }, [enabled, fetcher, version])

    const setData = useCallback((update: SetStateAction<T>) => {
        setResult((previous) => ({
            ...previous,
            data:
                typeof update === 'function'
                    ? (update as (current: T) => T)(previous.data)
                    : update,
        }))
    }, [])

    const reload = useCallback(() => {
        setVersion((current) => current + 1)
    }, [])

    const loading =
        enabled && (result.fetcher !== fetcher || result.version !== version)

    const hasCurrentData =
        result.dataFetcher === null ||
        result.dataFetcher === fetcher ||
        keepPreviousData

    return {
        data: hasCurrentData ? result.data : initialData,
        setData,
        loading,
        error: loading ? null : result.error,
        reload,
    }
}
