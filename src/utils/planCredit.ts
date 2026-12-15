// Plan rows count credits, except requirements such as training that the
// curriculum counts in hours. The API marks those with credit_unit "hours".

import type { CreditUnit } from '../types/CurriculumDetail'

interface PlanCreditRow {
    credit: number | null
    credit_unit?: CreditUnit
    enrollment_type?: string
}

export function isHourRequirement(row: Pick<PlanCreditRow, 'credit_unit'>) {
    return row.credit_unit === 'hours'
}

/** Credits of the rows, leaving out requirements counted in hours. */
export function sumPlanCredits(rows: PlanCreditRow[]) {
    return rows.reduce(
        (total, row) =>
            isHourRequirement(row) ? total : total + (row.credit ?? 0),
        0,
    )
}

/** The credit cell: credits as a number, hours with their unit. */
export function formatPlanCredit(row: PlanCreditRow) {
    if (row.credit === null) return '-'

    return isHourRequirement(row) ? `${row.credit} ชั่วโมง` : String(row.credit)
}

/** A grade, marked when the course was registered as audit (no credit). */
export function formatPlanGrade(
    gradeLetter: string | null,
    enrollmentType?: string,
) {
    if (!gradeLetter) return '-'

    return enrollmentType === 'audit' ? `${gradeLetter} (Audit)` : gradeLetter
}
