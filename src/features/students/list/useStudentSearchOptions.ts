import { toastApiError } from '../../../config/toast'
import { useCallback } from 'react'
import { useAsyncData } from '../../../hooks/useAsyncData'
import {
    getNoteTypes,
    getStudentStatuses,
    getSystemDepartments,
} from '../../../services/listOfValueService'
import type { ListOfValue } from '../../../types/ListOfValue'
import type { SelectOption } from '../../../types/MasterData'
import { toListOfValueOptions } from '../../../utils/listOfValue'
import { logError } from '../../../utils/logger'

interface UseStudentSearchOptionsParams {
    enabled: boolean
    includeDepartments: boolean
}

interface SearchLookups {
    studentStatusOptions: SelectOption[]
    departmentOptions: SelectOption[]
}

const NOTE_TYPES_ERROR = 'โหลดประเภท Note ไม่สำเร็จ'
const LOOKUPS_ERROR = 'โหลดข้อมูลตัวเลือกค้นหาไม่สำเร็จ'
const noLookups: SearchLookups = {
    studentStatusOptions: [],
    departmentOptions: [],
}

function handleNoteTypesError(error: unknown) {
    logError('Unable to load note types', error)
    toastApiError(error, NOTE_TYPES_ERROR)
}

function handleLookupsError(error: unknown) {
    logError('Unable to load search options', error)
    toastApiError(error, LOOKUPS_ERROR)
}

/** Lookup data for the note/status/department search form. */
export function useStudentSearchOptions({
    enabled,
    includeDepartments,
}: UseStudentSearchOptionsParams) {
    const noteTypes = useAsyncData<ListOfValue[]>(getNoteTypes, {
        initialData: [],
        enabled,
        onError: handleNoteTypesError,
    })

    const fetchLookups = useCallback(async (): Promise<SearchLookups> => {
        const [studentStatuses, systemDepartments] = await Promise.all([
            getStudentStatuses(),
            includeDepartments ? getSystemDepartments() : Promise.resolve([]),
        ])

        return {
            studentStatusOptions: toListOfValueOptions(studentStatuses),
            departmentOptions: toListOfValueOptions(systemDepartments),
        }
    }, [includeDepartments])
    const lookups = useAsyncData(fetchLookups, {
        initialData: noLookups,
        enabled,
        onError: handleLookupsError,
    })

    return {
        noteTypes: noteTypes.data,
        noteTypesLoading: noteTypes.loading,
        noteTypesError: noteTypes.error ? NOTE_TYPES_ERROR : null,
        studentStatusOptions: lookups.data.studentStatusOptions,
        departmentOptions: lookups.data.departmentOptions,
        lookupLoading: lookups.loading,
        lookupError: lookups.error ? LOOKUPS_ERROR : null,
    }
}
