import { toastApiError } from '../../../config/toast'
import { useEffect, useState } from 'react'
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

/** Lookup data for the note/status/department search form. */
export function useStudentSearchOptions({
    enabled,
    includeDepartments,
}: UseStudentSearchOptionsParams) {
    const [noteTypes, setNoteTypes] = useState<ListOfValue[]>([])
    const [noteTypesLoading, setNoteTypesLoading] = useState(false)
    const [noteTypesError, setNoteTypesError] = useState<string | null>(null)
    const [studentStatusOptions, setStudentStatusOptions] = useState<
        SelectOption[]
    >([])
    const [departmentOptions, setDepartmentOptions] = useState<SelectOption[]>(
        [],
    )
    const [lookupLoading, setLookupLoading] = useState(false)
    const [lookupError, setLookupError] = useState<string | null>(null)

    useEffect(() => {
        if (!enabled) return

        let cancelled = false

        const loadNoteTypes = async () => {
            try {
                setNoteTypesLoading(true)
                setNoteTypesError(null)
                const data = await getNoteTypes()

                if (!cancelled) setNoteTypes(data)
            } catch (error) {
                if (cancelled) return

                logError('Unable to load note types', error)
                const errorMessage = 'โหลดประเภท Note ไม่สำเร็จ'
                setNoteTypesError(errorMessage)
                toastApiError(error, errorMessage)
            } finally {
                if (!cancelled) setNoteTypesLoading(false)
            }
        }

        void loadNoteTypes()

        return () => {
            cancelled = true
        }
    }, [enabled])

    useEffect(() => {
        if (!enabled) return

        let cancelled = false

        const loadLookups = async () => {
            try {
                setLookupLoading(true)
                setLookupError(null)

                const [studentStatuses, systemDepartments] = await Promise.all([
                    getStudentStatuses(),
                    includeDepartments
                        ? getSystemDepartments()
                        : Promise.resolve([]),
                ])

                if (cancelled) return

                setStudentStatusOptions(toListOfValueOptions(studentStatuses))

                if (includeDepartments) {
                    setDepartmentOptions(toListOfValueOptions(systemDepartments))
                }
            } catch (error) {
                if (cancelled) return

                logError('Unable to load search options', error)
                const errorMessage = 'โหลดข้อมูลตัวเลือกค้นหาไม่สำเร็จ'
                setLookupError(errorMessage)
                toastApiError(error, errorMessage)
            } finally {
                if (!cancelled) setLookupLoading(false)
            }
        }

        void loadLookups()

        return () => {
            cancelled = true
        }
    }, [enabled, includeDepartments])

    return {
        noteTypes,
        noteTypesLoading,
        noteTypesError,
        studentStatusOptions,
        departmentOptions,
        lookupLoading,
        lookupError,
    }
}
