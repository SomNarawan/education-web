import type { AdvisorAcademicTerm, CalendarTerm, DashboardTerm } from '../../types/AdvisorSummary'

// The department dashboard filters by academic term. Years are CE, as stored.
interface TermRow { academic_year: number; semester_order: number }

const names: Record<number, string> = { 1: 'ภาคต้น', 2: 'ภาคปลาย', 3: 'ภาคฤดูร้อน' }
const isDashboardSemester = (semester: number) => semester in names
const toTerm = (row: TermRow): DashboardTerm => ({ academicYear: row.academic_year, semester: row.semester_order })

export const termKey = (term: DashboardTerm) => `${term.academicYear}-${term.semester}`
export const semesterName = (semester: number) => names[semester]
export const termText = (term: DashboardTerm) => `${semesterName(term.semester)} ${term.academicYear + 543}`
export const compareTerms = (a: DashboardTerm, b: DashboardTerm) => a.academicYear - b.academicYear || a.semester - b.semester

export function parseTermKey(key: string | null): DashboardTerm | null {
    const match = /^(\d{4})-([123])$/.exec(key ?? '')
    return match ? { academicYear: Number(match[1]), semester: Number(match[2]) } : null
}

export function latestResultTerm(rows: TermRow[]): DashboardTerm | null {
    return rows.filter((row) => isDashboardSemester(row.semester_order)).map(toTerm).sort(compareTerms).at(-1) ?? null
}

/** Coverage among students enrolled in the term, rather than results of all registry statuses. */
export function termResultCoverage(term: Pick<AdvisorAcademicTerm, 'registry_counts' | 'no_result_count'>) {
    const registry = term.registry_counts
    const missing = term.no_result_count
    if (!registry || Object.values(registry).every(count => count === 0) || missing == null) return null
    const enrolled = registry.enrolled
    if (!Number.isInteger(enrolled) || !Number.isInteger(missing) || enrolled < 0 || missing < 0 || missing > enrolled) return null
    return { enrolled, withResult: enrolled - missing, missing }
}

/** Terms supported by the dashboard with results, plus the current term even before it has any. */
export function timelineTerms(rows: TermRow[], current: DashboardTerm | null): DashboardTerm[] {
    const terms = new Map(rows.filter((row) => isDashboardSemester(row.semester_order)).map(toTerm).map((term) => [termKey(term), term]))
    if (current) terms.set(termKey(current), current)
    return [...terms.values()].sort(compareTerms)
}

export interface TimelineStep {
    term: DashboardTerm
    // 'break': the current term has ended and the next one has not opened.
    status: 'done' | 'running' | 'upcoming' | 'break'
    current: boolean
    selectable: boolean
    dates: string | null
    caption: string | null
    // How much of a running term has passed, from 0 to 1.
    progress: number | null
}

/** Years and default terms come from the available calendar and result periods. */
export function selectableYears(steps: TimelineStep[]): number[] {
    return [...new Set(steps.filter(step => step.selectable).map(step => step.term.academicYear))].sort((a, b) => b - a)
}

export function defaultTermForYear(steps: TimelineStep[], year: number): DashboardTerm | null {
    const available = steps.filter(step => step.selectable && step.term.academicYear === year)
    return available.find(step => step.current)?.term ?? available.map(step => step.term).sort(compareTerms).at(-1) ?? null
}

const months = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.']

/** 2026-12-16 -> 16 ธ.ค. 69 */
export function shortDate(date: string): string {
    const [year, month, day] = date.split('-').map(Number)
    return `${day} ${months[month - 1]} ${String(year + 543).slice(-2)}`
}

const dayNumber = (date: string) => {
    const [year, month, day] = date.split('-').map(Number)
    return Math.round(Date.UTC(year, month - 1, day) / 86_400_000)
}

/**
 * The terms of the timeline with where today stands in each: the terms with
 * results, every term of the calendar (summer and coming ones too), and the
 * current term. A coming term cannot be chosen, it has no results yet.
 */
export function timelineSteps(rows: TermRow[], current: DashboardTerm | null, calendar: CalendarTerm[], today: string | null, requested?: DashboardTerm | null): TimelineStep[] {
    const withResults = new Set(rows.map(toTerm).map(termKey))
    const dated = new Map(calendar.map((row) => [termKey(toTerm(row)), row]))
    const terms = new Map(timelineTerms(rows, current).map((term) => [termKey(term), term]))
    for (const row of calendar) terms.set(termKey(toTerm(row)), toTerm(row))
    // Keep the chosen past term while comparing curricula, even if this scope has no results in it.
    if (requested && (!current || compareTerms(requested, current) <= 0)) terms.set(termKey(requested), requested)

    return [...terms.values()].sort(compareTerms).map((term): TimelineStep => {
        const isCurrent = !!current && compareTerms(term, current) === 0
        const row = dated.get(termKey(term))
        const dates = row ? `${shortDate(row.start_date)} – ${shortDate(row.end_date)}` : null
        let status: TimelineStep['status'] = isCurrent ? 'running' : current && compareTerms(term, current) > 0 ? 'upcoming' : 'done'
        let caption: string | null = null
        let progress: number | null = null

        if (row && today) {
            if (today < row.start_date) status = 'upcoming'
            else if (today > row.end_date) status = isCurrent ? 'break' : 'done'
            else status = 'running'

            if (status === 'running') {
                const length = dayNumber(row.end_date) - dayNumber(row.start_date) + 1
                const passed = dayNumber(today) - dayNumber(row.start_date)
                progress = (passed + 1) / length
                caption = `วันนี้ ${shortDate(today)} · สัปดาห์ที่ ${Math.floor(passed / 7) + 1} จาก ${Math.ceil(length / 7)}`
            } else if (status === 'break') {
                const next = [...calendar].sort((a, b) => a.start_date.localeCompare(b.start_date)).find((item) => item.start_date > today)
                caption = next ? `ปิดภาค · เปิด${names[next.semester_order]} ${shortDate(next.start_date)}` : 'ปิดภาค'
            }
        }

        return { term, status, current: isCurrent, selectable: status !== 'upcoming' || withResults.has(termKey(term)), dates, caption, progress }
    })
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

/** The history as it stood at the end of the term, including all earlier trend years. */
export function historyUpTo<T extends TermHistory>(history: T, term: DashboardTerm): T {
    const notLater = (row: TermRow) => compareTerms(toTerm(row), term) <= 0

    return {
        ...history,
        academic_terms: history.academic_terms.filter(notLater),
        advisor_trends: history.advisor_trends?.filter(notLater),
        gpa_by_study_year: history.gpa_by_study_year.map((group) => ({
            ...group,
            cohorts: group.cohorts.filter((cohort) => cohort.entry_year + group.study_year - 1 <= term.academicYear),
        })),
    }
}

export function curriculumLabel({ name, revision_year }: { name: string; revision_year: number | null }) {
    return revision_year === null ? name : `${name} · ฉบับ ${revision_year + 543}`
}
