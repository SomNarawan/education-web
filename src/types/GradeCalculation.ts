import type { CoursePrerequisites } from './CoursePrerequisite'

export type GradeCalculationCourseSource =
    | 'backlog'
    | 'next-semester'
    | 'other'

interface GradeCalculationStudent {
    id: number
    student_code: string
    full_name_th: string
}

export interface GradeCalculationCourse {
    code: string
    name: string
    credits: number
    source: GradeCalculationCourseSource
    course_group?: string | null
    course_group_gpa?: number | null
    /** Absent in calculations saved before it was kept. */
    prerequisites?: CoursePrerequisites
    grade: string
    grade_points: number
}

export interface GradeCalculation {
    id: number
    student: GradeCalculationStudent
    study_year: number
    semester: string
    semester_order: number | null
    current_gpa: number | null
    current_gpax: number
    current_credits: number
    term_gpa: number
    term_credits: number
    cumulative_gpa: number
    cumulative_credits: number
    courses: GradeCalculationCourse[]
    created_at: string
}

interface GradeCalculationPagination {
    current_page: number
    last_page: number
    per_page: number
    total: number
}

export interface GradeCalculationListData {
    items: GradeCalculation[]
    pagination: GradeCalculationPagination
}

export interface ListGradeCalculationsRequest {
    student_id?: number
    page?: number
    per_page?: number
}

export interface LatestGradeCalculationRequest {
    student_id?: number
}

export interface CreateGradeCalculationRequest {
    study_year: number
    semester: string
    semester_order: number | null
    courses: Array<{
        code: string
        name: string
        credits: number
        source: GradeCalculationCourseSource
        course_group: string | null
        course_group_gpa: number | null
        prerequisites: CoursePrerequisites
        grade: string
    }>
}
