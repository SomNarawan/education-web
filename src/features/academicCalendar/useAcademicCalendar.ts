import dayjs, { type Dayjs } from 'dayjs'
import { useCallback, useMemo, useState } from 'react'
import { useAsyncData } from '../../hooks/useAsyncData'
import { getAcademicCalendar } from '../../services/academicCalendarService'
import type {
    AcademicCalendarData,
    AcademicCurriculumType,
    AcademicTermCode,
} from '../../types/AcademicCalendar'
import {
    createAcademicYearOptions,
    createAcademicYearRange,
} from '../../utils/academicYear'
import { ACADEMIC_TERM_ORDER } from './academicCalendar.constants'
import {
    getEventsForDate,
    getMonthsInRange,
    mapAcademicCalendarEvents,
} from './academicCalendar.utils'
import { logError } from '../../utils/logger'
import { toastApiError } from '../../config/toast'

const ACADEMIC_YEAR_OPTION_COUNT = 5
const CURRENT_ACADEMIC_YEAR = dayjs().year()

interface LoadedCalendar {
    year: number
    calendar: AcademicCalendarData | null
}

function handleLoadError(error: unknown) {
    logError('Unable to load academic calendar', error)
    toastApiError(error, 'โหลดข้อมูลปฏิทินการศึกษาไม่สำเร็จ')
}

export function useAcademicCalendar() {
    const [requestedYear, setRequestedYear] = useState(CURRENT_ACADEMIC_YEAR)
    const [curriculum, setCurriculum] =
        useState<AcademicCurriculumType>('thai')
    const [selectedTerm, setSelectedTerm] =
        useState<AcademicTermCode>('first')
    const [selectedDate, setSelectedDate] = useState<Dayjs | null>(null)

    const fetchCalendar = useCallback(
        async (): Promise<LoadedCalendar> => ({
            year: requestedYear,
            calendar: await getAcademicCalendar(requestedYear),
        }),
        [requestedYear],
    )
    const { data, loading, reload } = useAsyncData(fetchCalendar, {
        initialData: { year: CURRENT_ACADEMIC_YEAR, calendar: null },
        keepPreviousData: true,
        onError: handleLoadError,
    })
    // The year shown stays on the last calendar that loaded.
    const academicYear = data.year
    const calendarData = data.calendar

    const academicYearOptions = useMemo(
        () => createAcademicYearOptions(
            createAcademicYearRange(
                CURRENT_ACADEMIC_YEAR,
                ACADEMIC_YEAR_OPTION_COUNT - 1,
                1,
            ),
        ).sort((firstOption, secondOption) =>
            firstOption.value - secondOption.value,
        ),
        [],
    )

    const curriculumOptions = useMemo(() => {
        const options = new Map<AcademicCurriculumType, string>()

        calendarData?.terms.forEach((term) => {
            options.set(term.curriculum, term.curriculumNameTh)
        })

        return Array.from(options, ([value, label]) => ({ value, label }))
    }, [calendarData?.terms])

    const availableTerms = useMemo(
        () => (calendarData?.terms ?? [])
            .filter((term) => term.curriculum === curriculum)
            .sort(
                (firstTerm, secondTerm) =>
                    ACADEMIC_TERM_ORDER.indexOf(firstTerm.code) -
                    ACADEMIC_TERM_ORDER.indexOf(secondTerm.code),
            ),
        [calendarData?.terms, curriculum],
    )
    const activeTerm = availableTerms.find(
        (term) => term.code === selectedTerm,
    )
    const events = useMemo(
        () => mapAcademicCalendarEvents(activeTerm?.events ?? []),
        [activeTerm],
    )
    const calendarMonths = useMemo(
        () => activeTerm
            ? getMonthsInRange(activeTerm.startDate, activeTerm.endDate)
            : [],
        [activeTerm],
    )
    const selectedDateEvents = useMemo(
        () => selectedDate ? getEventsForDate(events, selectedDate) : [],
        [events, selectedDate],
    )

    const selectAcademicYear = useCallback((year: number) => {
        setSelectedDate(null)
        setRequestedYear(year)
    }, [])

    const selectCurriculum = useCallback((value: AcademicCurriculumType) => {
        setCurriculum(value)
        setSelectedDate(null)
    }, [])

    const selectTerm = useCallback((value: AcademicTermCode) => {
        setSelectedTerm(value)
        setSelectedDate(null)
    }, [])

    return {
        academicYear,
        academicYearOptions,
        curriculum,
        curriculumOptions,
        selectedTerm,
        availableTerms,
        activeTerm,
        events,
        calendarMonths,
        selectedDate,
        selectedDateEvents,
        loading,
        reload,
        selectAcademicYear,
        selectCurriculum,
        selectTerm,
        setSelectedDate,
    }
}
