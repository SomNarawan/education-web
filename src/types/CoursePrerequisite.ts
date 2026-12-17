export interface CoursePrerequisite {
    course_code: string
    course_name_th: string | null
    /** May be taken in the same term instead of before. */
    concurrent_allowed: boolean
}

/** Any one group is enough; a group needs all of its courses. */
export type CoursePrerequisites = CoursePrerequisite[][]
