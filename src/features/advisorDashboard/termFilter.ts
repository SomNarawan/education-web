import type { DashboardTerm } from '../../types/AdvisorSummary'

// The department dashboard filters by academic term. Years are CE, as stored.
interface TermRow { academic_year: number; semester_order: number }

const names: Record<number, string> = { 1: 'ภาคต้น', 2: 'ภาคปลาย', 3: 'ภาคฤดูร้อน' }
const isRegular = (semester: number) => semester === 1 || semester === 2
const toTerm = (row: TermRow): DashboardTerm => ({ academicYear: row.academic_year, semester: row.semester_order })

export const termKey = (term: DashboardTerm) => `${term.academicYear}-${term.semester}`
export const termText = (term: DashboardTerm) => `${names[term.semester]} ${term.academicYear + 543}`
export const compareTerms = (a: DashboardTerm, b: DashboardTerm) => a.academicYear - b.academicYear || a.semester - b.semester

export function parseTermKey(key: string | null): DashboardTerm | null {
    const match = /^(\d{4})-([123])$/.exec(key ?? '')
    return match ? { academicYear: Number(match[1]), semester: Number(match[2]) } : null
}

export function latestResultTerm(rows: TermRow[]): DashboardTerm | null {
    return rows.filter((row) => isRegular(row.semester_order)).map(toTerm).sort(compareTerms).at(-1) ?? null
}

/** First and second semesters with results, plus the current term even before it has any. */
export function timelineTerms(rows: TermRow[], current: DashboardTerm | null): DashboardTerm[] {
    const terms = new Map(rows.filter((row) => isRegular(row.semester_order)).map(toTerm).map((term) => [termKey(term), term]))
    if (current) terms.set(termKey(current), current)
    return [...terms.values()].sort(compareTerms)
}

export function dataNote(selected: DashboardTerm, current: DashboardTerm | null, latest: DashboardTerm | null): string | null {
    if (!current || !latest || compareTerms(selected, current) !== 0 || compareTerms(latest, selected) >= 0) return null
    return `เลือก${termText(selected)} · แสดงผลการเรียนถึง${termText(latest)}`
}

interface TermHistory {
    academic_terms: TermRow[]
    advisor_trends?: TermRow[]
    gpa_by_study_year: { study_year: number; cohorts: { entry_year: number }[] }[]
}

/** The history as it stood at the end of the term; trends keep the three years up to it. */
export function historyUpTo<T extends TermHistory>(history: T, term: DashboardTerm): T {
    const notLater = (row: TermRow) => compareTerms(toTerm(row), term) <= 0
    const trends = history.advisor_trends?.filter(notLater)
    const lastYear = trends?.at(-1)?.academic_year ?? term.academicYear

    return {
        ...history,
        academic_terms: history.academic_terms.filter(notLater),
        advisor_trends: trends?.filter((row) => row.academic_year >= lastYear - 2),
        gpa_by_study_year: history.gpa_by_study_year.map((group) => ({
            ...group,
            cohorts: group.cohorts.filter((cohort) => cohort.entry_year + group.study_year - 1 <= term.academicYear),
        })),
    }
}

export function curriculumLabel({ name, revision_year }: { name: string; revision_year: number | null }) {
    return revision_year === null ? name : `${name} · ฉบับ ${revision_year + 543}`
}
