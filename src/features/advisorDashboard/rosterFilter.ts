import type { AdvisorHistoryStudent } from '../../types/AdvisorSummary'

export type RosterPlanFilter = 'all' | 'on_plan' | 'off_plan'

// Students who could not be assessed are only part of "all".
export function filterByPlan<T extends Pick<AdvisorHistoryStudent, 'plan_status'>>(students: T[], plan: RosterPlanFilter): T[] {
    return plan === 'all' ? students : students.filter((student) => student.plan_status === plan)
}

export function overDurationStudents<T extends Pick<AdvisorHistoryStudent, 'status' | 'over_duration'>>(cohorts: { students: T[] }[]): T[] {
    return cohorts.flatMap((cohort) => cohort.students).filter((student) => student.status === 'studying' && student.over_duration)
}
