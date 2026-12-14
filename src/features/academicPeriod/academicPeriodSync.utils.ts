import type {
    StudentAcademicPeriodPreviewGroup,
    StudentAcademicPeriodSyncHistory,
} from '../../types/StudentAcademicPeriodSync'

/** Where the reference date falls for a group's calendar. */
export type AcademicPeriodPhase =
    | 'in_term'
    | 'break'
    | 'missing_calendar'
    | 'calendar_conflict'
    | 'no_students'

export interface AcademicPeriodTermDates {
    start: string
    end: string
}

export function groupLabel(group: Pick<StudentAcademicPeriodPreviewGroup, 'is_international'>) {
    return group.is_international ? 'นิสิตหลักสูตรนานาชาติ' : 'นิสิตหลักสูตรไทย'
}

/** Start and end of the term the group syncs to, from its own calendar. */
export function groupTermDates(
    group: StudentAcademicPeriodPreviewGroup,
): AcademicPeriodTermDates | null {
    const curriculum = group.calendar_curricula.find(
        (item) => item.curriculum === group.calendar_key,
    )

    return curriculum?.start_date && curriculum.end_date
        ? { start: curriculum.start_date, end: curriculum.end_date }
        : null
}

/**
 * In a term, or in the break after it (the API then syncs to the term
 * before), or why the group cannot sync. Dates are compared as YYYY-MM-DD.
 */
export function groupPhase(
    group: StudentAcademicPeriodPreviewGroup,
    referenceDate: string,
): AcademicPeriodPhase {
    if (group.calendar_status === 'not_required') return 'no_students'
    if (group.calendar_status === 'missing_calendar') return 'missing_calendar'
    if (group.calendar_status === 'calendar_conflict') return 'calendar_conflict'

    const dates = groupTermDates(group)

    return dates && referenceDate > dates.end ? 'break' : 'in_term'
}

/** The latest history row of the group's calendar, if it was ever synced. */
export function latestSyncOf(
    history: StudentAcademicPeriodSyncHistory[],
    isInternational: boolean,
): StudentAcademicPeriodSyncHistory | null {
    return history.reduce<StudentAcademicPeriodSyncHistory | null>(
        (latest, row) =>
            row.is_international === isInternational &&
            (latest === null || row.id > latest.id)
                ? row
                : latest,
        null,
    )
}
