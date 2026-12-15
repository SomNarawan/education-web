import type { CreditUnit } from './CurriculumDetail'

type GpaxRangeKey =
    | 'range_3_25_4_00'
    | 'range_2_00_3_24'
    | 'range_1_75_1_99'
    | 'range_0_00_1_74'
    | 'no_gpax'

export type GpaxRanges = Record<GpaxRangeKey, number>

export type AcademicCalendarKey = 'thai' | 'international'

export interface DashboardTerm {
    // CE year, as the API sends it.
    academicYear: number
    semester: number
}

export interface DepartmentDashboardScope {
    teacherId?: string
    calendar?: AcademicCalendarKey
    curriculumId?: number
    // A past term to look back at; without it the latest data is shown.
    term?: DashboardTerm
}

export interface DepartmentCurriculum {
    id: number
    name: string
    revision_year: number | null
    calendar: AcademicCalendarKey
}

// A term of an academic calendar with its dates (YYYY-MM-DD). The year is CE.
export interface CalendarTerm {
    academic_year: number
    semester_order: number
    start_date: string
    end_date: string
}

export interface DepartmentDashboardOptions {
    // The date the calendars were read at, in the time zone of the app.
    today: string
    calendars: { key: AcademicCalendarKey; current_term: { academic_year: number; semester_order: number } | null; terms: CalendarTerm[] }[]
    curricula: DepartmentCurriculum[]
}

export interface DepartmentAdvisorSummary {
    teacher_id: string | null
    teacher_full_name: string | null
    studying: number
    // Studying, off plan students that have a reason to be contacted first.
    follow_up: number
    plan: PlanStatusCounts
}

export type AdvisorFollowUpReason = 'low_gpax' | 'over_duration'

export interface AdvisorHistoryStudent {
    id: number
    student_code: string
    full_name_th: string
    advisor_name?: string | null
    study_year: number | null
    current_gpax: number | null
    term_study_year?: number | null
    gpa?: number
    gpax?: number | null
    range?: GpaxRangeKey
    plan_status?: 'on_plan' | 'off_plan' | 'retired' | 'unknown' | 'curriculum_unavailable'
    status?: 'studying' | 'graduated' | 'retired' | 'other'
    status_source?: string
    pending_count?: number | null
    pending_credits?: number | null
    pending_courses?: AdvisorPendingCourse[] | null
    unassessed_courses?: AdvisorPendingCourse[]
    // Current lists: the latest term with grades of this student.
    latest_grade_term?: AdvisorLatestGradeTerm | null
    // Studying students only: past the last study year of their study plan.
    over_duration?: boolean
    // Off plan lists only: why this student should be contacted before the others.
    follow_up_reasons?: AdvisorFollowUpReason[]
    // Department rosters only.
    admission_channel?: string | null
}

export interface AdvisorLatestGradeTerm {
    academic_year: number
    semester_order: number
    term_label: string
}

export type AdvisorSourceStatus = 'checking' | 'ready' | 'not_configured' | 'unavailable' | 'check_failed'

export interface AdvisorPrerequisiteGroup {
    group_no: number
    conditions: {
        course_code: string
        course_name: string
        concurrent_allowed: boolean
        note?: string | null
    }[]
}

export interface AdvisorPrerequisiteSubject {
    subject_id: number
    subject_version: number
    course_code: string
    prerequisites: AdvisorPrerequisiteGroup[]
}

export interface AdvisorPendingCourse {
    subject_id?: number
    subject_version?: number | null
    course_code: string | null
    course_name: string | null
    course_group?: string | null
    course_sub_category?: string | null
    course_category?: string | null
    study_period: string | null
    semester_year_be: number | null
    grade_letter: string | null
    enrollment_type: string | null
    credit: number | null
    credit_unit?: CreditUnit
    // Past terms only: whether the course has been passed since, from the latest grades.
    resolved?: boolean | null
    resolved_term_label?: string | null
}

interface AdvisorAnnualCohort {
    entry_year: number
    ranges: GpaxRanges
    students: AdvisorHistoryStudent[]
}

export interface AdvisorAcademicTerm {
    academic_year: number
    semester_order: number
    semester_name: string
    term_label: string
    on_plan: number
    off_plan: number
    retired: number
    unknown: number
    incomplete_curriculum?: boolean
    curriculum_unavailable?: number
    // Students studying now with no result in this term; null outside the first and second semester.
    no_result_count?: number | null
}

interface AdvisorSummaryTotals {
    all: number
    studying: number
    graduated: number
    retired: number
    other: number
}

// Studying students compared with their study plan: on plan = every course of
// the plan that is due has been passed, off plan = at least one is not passed
// or not taken, unknown = no grade import for the student yet.
interface PlanStatusCounts {
    curriculum_unavailable?: number
    on_plan: number
    off_plan: number
    unknown: number
}

export interface AdvisorSummaryEntryYear {
    entry_year: number
    total: number
    studying: number
    graduated: number
    retired: number
    other: number
    // GPAX ranges of the students of this entry year who are studying / have graduated.
    gpax: GpaxRanges
    graduated_gpax: GpaxRanges
    plan: PlanStatusCounts
    students: (AdvisorHistoryStudent & { teacher_id?: string | null })[]
}

interface AdvisorSummaryStudyYear {
    study_year: number
    count: number
}

type AdvisorSummaryBlockKey = 'plan_status'

export interface AdvisorSummaryBlock {
    available: boolean
    reason: string | null
}

interface AdvisorSummaryDataQuality {
    // Studying or graduated students whose GPAX is exactly 0.00 / missing:
    // usually grades were never imported.
    gpax_zero: number
    gpax_missing: number
    students: AdvisorGpaxIssueStudent[]
}

export interface AdvisorGpaxIssueStudent {
    id: number
    student_code: string
    full_name_th: string
    study_year: number | null
    current_gpax: number | null
    status: 'studying' | 'graduated'
    // Department dashboard only.
    advisor_name?: string | null
}

// GPA by study year and plan status counts per term. The students of a term are loaded when it is opened.
export interface AdvisorHistory {
    gpa_by_study_year: { study_year: number; cohorts: AdvisorAnnualCohort[] }[]
    academic_terms: AdvisorAcademicTerm[]
    history_coverage: { with_grades: number; without_grades: number }
    advisor_trends?: DepartmentAdvisorTrendTerm[]
}

export interface DepartmentAdvisorTrendTerm {
    academic_year: number
    semester_order: number
    semester_name: string
    advisors: (PlanStatusCounts & { teacher_id: string })[]
}

export interface AdvisorSummary {
    advisors?: { teacher_id: string; teacher_full_name: string | null }[]
    advisor_breakdown?: DepartmentAdvisorSummary[]
    teacher_id: string | null
    teacher_full_name: string | null
    totals: AdvisorSummaryTotals
    studying_gpax: GpaxRanges
    graduated_gpax: GpaxRanges
    studying_by_study_year: AdvisorSummaryStudyYear[]
    plan_status: PlanStatusCounts
    off_plan_students: AdvisorHistoryStudent[]
    over_duration_count: number
    unit_review_students?: AdvisorHistoryStudent[]
    by_entry_year: AdvisorSummaryEntryYear[]
    data_quality: AdvisorSummaryDataQuality
    blocks: Record<AdvisorSummaryBlockKey, AdvisorSummaryBlock>
}
