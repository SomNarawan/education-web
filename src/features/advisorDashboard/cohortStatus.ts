import type { AdvisorHistoryStudent } from '../../types/AdvisorSummary'
import { registryStatusCounts } from './registryStatus'

interface CohortStudent extends Pick<AdvisorHistoryStudent, 'status' | 'registry_status'> {
    admission_channel?: string | null
}

interface Cohort {
    entry_year: number
    students: CohortStudent[]
}

export function admissionChannels(cohorts: Cohort[]): string[] {
    const names = cohorts.flatMap((cohort) => cohort.students.map((student) => student.admission_channel))
    return [...new Set(names.filter((name): name is string => !!name))].sort((a, b) => a.localeCompare(b, 'th'))
}

// One bar per entry year, split by registration status; optionally for one admission channel.
export function cohortStatusRows(cohorts: Cohort[], channel?: string) {
    return cohorts.flatMap((cohort) => {
        const students = channel ? cohort.students.filter((student) => student.admission_channel === channel) : cohort.students
        if (!students.length) return []
        return [{ category: String(cohort.entry_year + 543), counts: registryStatusCounts(students) }]
    })
}
