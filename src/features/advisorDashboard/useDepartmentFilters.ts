import { useCallback } from 'react'
import { useSearchParams } from 'react-router-dom'
import { toastApiError } from '../../config/toast'
import { useAsyncData } from '../../hooks/useAsyncData'
import { getDepartmentDashboardOptions } from '../../services/advisorSummaryService'
import type { AcademicCalendarKey, DepartmentDashboardOptions } from '../../types/AdvisorSummary'
import { logError } from '../../utils/logger'
import { parseTermKey } from './termFilter'

function handleLoadError(error: unknown) {
    logError('Unable to load department filters', error)
    toastApiError(error, 'โหลดตัวกรองภาควิชาไม่สำเร็จ')
}

// The filters of the department dashboard live in the address bar.
export function useDepartmentFilters(enabled: boolean) {
    const [search, setSearch] = useSearchParams()
    const fetcher = useCallback(() => enabled ? getDepartmentDashboardOptions() : Promise.resolve(null), [enabled])
    const { data, loading, reload } = useAsyncData<DepartmentDashboardOptions | null>(fetcher, { initialData: null, onError: handleLoadError })

    const curricula = data?.curricula ?? []
    const requested = search.get('calendar')
    const allYears = enabled && search.get('year') === 'all'
    // Thai unless the department only follows the international calendar.
    const fallback: AcademicCalendarKey = curricula.some(item => item.calendar === 'thai') ? 'thai'
        : curricula.some(item => item.calendar === 'international') ? 'international' : curricula.length ? 'unknown' : 'thai'
    const calendar: AcademicCalendarKey | undefined = !enabled || !data ? undefined
        : requested === 'thai' || requested === 'international' || (requested === 'unknown' && curricula.some(item => item.calendar === 'unknown')) ? requested : fallback
    const inCalendar = curricula.filter((item) => item.calendar === calendar)
    const curriculumId = inCalendar.find((item) => String(item.id) === search.get('curriculum'))?.id
    const current = data?.calendars.find((item) => item.key === calendar)?.current_term
    const currentTerm = current ? { academicYear: current.academic_year, semester: current.semester_order } : null
    const calendarTerms = data?.calendars.find((item) => item.key === calendar)?.terms ?? []

    const setFilters = (changes: Record<string, string | null>) => {
        const next = new URLSearchParams(search)
        for (const [name, value] of Object.entries(changes)) {
            if (value === null) next.delete(name)
            else next.set(name, value)
        }
        setSearch(next)
    }

    return {
        // Also true when the options failed to load: the page then shows everything.
        ready: enabled && !loading,
        calendar,
        hasUnknownCalendar: curricula.some(item => item.calendar === 'unknown'),
        curricula: inCalendar,
        curriculumId,
        currentTerm,
        calendarTerms,
        today: data?.today ?? null,
        allYears,
        term: enabled && !allYears ? parseTermKey(search.get('term')) : null,
        setFilters,
        reload,
    }
}

export type DepartmentFilters = ReturnType<typeof useDepartmentFilters>
