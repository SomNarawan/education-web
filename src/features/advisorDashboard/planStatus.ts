import type { AdvisorFollowUpReason, AdvisorLatestGradeTerm } from '../../types/AdvisorSummary'

const share = new Intl.NumberFormat('th-TH', { style: 'percent', maximumFractionDigits: 1 })

// The one rule for every off plan percentage: off / (on + off). Students that
// could not be assessed are never in the denominator.
export function formatOffPlanShare(onPlan: number, offPlan: number): string {
    return onPlan + offPlan > 0 ? share.format(offPlan / (onPlan + offPlan)) : '-'
}

// "2568 ภาคปลาย" from the API reads "ภาคปลาย 2568" next to a status.
export function termName(term: AdvisorLatestGradeTerm): string {
    const [year, ...semester] = term.term_label.split(' ')
    return [...semester, year].join(' ')
}

export function gpaxFreshness(latest?: AdvisorLatestGradeTerm | null, reference?: AdvisorLatestGradeTerm | null) {
    const source = latest ? `อ้างอิงผลการเรียนล่าสุดถึง${termName(latest)}` : 'ยังไม่พบภาคเรียนที่มีข้อมูลผลการเรียน'
    const notice = reference && (!latest || latest.academic_year < reference.academic_year
        || (latest.academic_year === reference.academic_year && latest.semester_order < reference.semester_order))
        ? `${termName(reference)} ยังไม่มีผลการเรียนใหม่` : null
    return { source, notice }
}

export function assessedTermLabel(term: AdvisorLatestGradeTerm | null | undefined): string {
    return term ? `ประเมินถึง${termName(term)}` : 'ยังไม่มีผลการเรียน'
}

interface FollowUp {
    current_gpax: number | null
    follow_up_reasons?: AdvisorFollowUpReason[]
}

// "GPAX 1.78 · เกินระยะเวลาหลักสูตร"; empty when there is no reason to hurry.
export function followUpReasonText({ current_gpax, follow_up_reasons = [] }: FollowUp): string {
    return follow_up_reasons
        .map((reason) => reason === 'at_risk' ? 'กลุ่มเสี่ยงตามข้อมูลทะเบียน' : reason === 'low_gpax' ? `GPAX ${current_gpax?.toFixed(2) ?? 'ต่ำกว่า 2.00'}` : 'เกินระยะเวลาหลักสูตร')
        .join(' · ')
}

export interface StackSeries { key: string; label: string; color: string }
export interface StackRow { category: string; counts: Record<string, number | null | undefined> }
export interface StackDatum { category: string; series: string; count: number | null; percent: number; total: number }

interface StackOptions {
    mode: 'count' | 'percent'
    percentBase?: 'category' | 'all'
    // The series that make up 100% in percent mode; the others are left out of it.
    percentKeys?: string[]
}

export function buildStackData(rows: StackRow[], series: StackSeries[], { mode, percentBase = 'category', percentKeys }: StackOptions) {
    const shown = mode === 'percent' && percentKeys ? series.filter((item) => percentKeys.includes(item.key)) : series
    const sum = (row: StackRow) => shown.reduce((total, item) => total + (row.counts[item.key] ?? 0), 0)
    const allCount = rows.reduce((total, row) => total + sum(row), 0)
    const data: StackDatum[] = rows.flatMap((row) => {
        const total = percentBase === 'all' ? allCount : sum(row)
        return shown.map((item) => ({
            category: row.category,
            series: item.label,
            count: row.counts[item.key] ?? null,
            total,
            percent: total > 0 ? (row.counts[item.key] ?? 0) / total * 100 : 0,
        }))
    })
    // Categories that have nothing to divide by show "-" instead of 0%.
    const unassessable = mode === 'percent' && percentKeys ? rows.filter((row) => sum(row) === 0).map((row) => row.category) : []

    // A count axis must not step in fractions of a person.
    const countTicks = Math.min(5, Math.max(1, ...rows.map(sum)))

    return { series: shown, data, unassessable, countTicks }
}
