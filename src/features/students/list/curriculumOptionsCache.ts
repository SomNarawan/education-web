import { getCurriculumPersonnel } from '../../../services/listOfValueService'
import { getStudyPlans } from '../../../services/masterDataService'
import type { ListOfValue } from '../../../types/ListOfValue'

type OptionId = string | number

interface CachedLoader<Id extends OptionId> {
    (curriculumId: number, includeIds?: Id[]): Promise<ListOfValue<Id>[]>
    /** The options already loaded for a curriculum, if any. */
    peek: (curriculumId: number) => ListOfValue<Id>[] | undefined
}

const loaders: Array<{ clear: () => void }> = []

/**
 * Shares one request per curriculum between the student form and the code
 * that opens it, so the form can be filled before the modal shows.
 */
function createCachedLoader<Id extends OptionId>(
    fetch: (curriculumId: number, includeIds?: Id[]) => Promise<ListOfValue<Id>[]>,
): CachedLoader<Id> {
    const requests = new Map<string, Promise<ListOfValue<Id>[]>>()
    const loaded = new Map<number, ListOfValue<Id>[]>()

    const load = ((curriculumId: number, includeIds?: Id[]) => {
        const key = `${curriculumId}:${includeIds?.join(',') ?? ''}`
        const cached = requests.get(key)
        if (cached) return cached

        const request = fetch(curriculumId, includeIds).then(
            (options) => {
                if (!includeIds?.length) loaded.set(curriculumId, options)
                return options
            },
            (error: unknown) => {
                requests.delete(key)
                throw error
            },
        )
        requests.set(key, request)
        return request
    }) as CachedLoader<Id>

    load.peek = (curriculumId) => loaded.get(curriculumId)
    loaders.push({
        clear: () => {
            requests.clear()
            loaded.clear()
        },
    })

    return load
}

export const loadStudyPlanOptions = createCachedLoader<number>(getStudyPlans)
export const loadCurriculumPersonnelOptions = createCachedLoader<string>(
    getCurriculumPersonnel,
)

/** Loads a curriculum's study plans and advisors; failures surface in the form. */
export async function prefetchCurriculumOptions(curriculumId: number) {
    await Promise.allSettled([
        loadStudyPlanOptions(curriculumId),
        loadCurriculumPersonnelOptions(curriculumId),
    ])
}

/** Drops cached options so the next form opening fetches fresh ones. */
export function clearCurriculumOptionsCache() {
    for (const loader of loaders) loader.clear()
}
