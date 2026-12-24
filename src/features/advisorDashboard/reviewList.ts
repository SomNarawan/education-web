import type { AdvisorFollowUpReason, AdvisorHistoryStudent } from '../../types/AdvisorSummary'

// 'none' is off plan without additional registry or study-duration reasons.
export type ReasonFilter = AdvisorFollowUpReason | 'none'

type ReviewStudent = Pick<AdvisorHistoryStudent, 'student_code' | 'full_name_th' | 'study_year' | 'term_study_year' | 'pending_credits' | 'follow_up_reasons'>

export interface ReviewFilters {
    search?: string
    year?: number
    reasons?: ReasonFilter[]
}

const yearOf = (student: ReviewStudent, historical: boolean) => historical ? student.term_study_year : student.study_year

export function studyYears(students: ReviewStudent[], historical = false): number[] {
    const years = students.map((student) => yearOf(student, historical)).filter((year) => year != null)
    return [...new Set(years)].sort((a, b) => a - b)
}

export function reviewRows<T extends ReviewStudent>(students: T[], { search = '', year, reasons = [] }: ReviewFilters, historical = false): T[] {
    const query = search.trim().toLocaleLowerCase('th-TH')
    const hasReason = (student: ReviewStudent, reason: ReasonFilter) => reason === 'none'
        ? !student.follow_up_reasons?.length
        : !!student.follow_up_reasons?.includes(reason)

    return students
        .filter((student) => `${student.student_code} ${student.full_name_th}`.toLocaleLowerCase('th-TH').includes(query))
        .filter((student) => year === undefined || yearOf(student, historical) === year)
        .filter((student) => reasons.length === 0 || reasons.some(reason => hasReason(student, reason)))
        // Most outstanding credits first; unknown amounts go last.
        .sort((a, b) => (b.pending_credits ?? -1) - (a.pending_credits ?? -1))
}
