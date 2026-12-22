/** One stored grade: a course in one term. */
export interface StudentGrade {
    course_code: string
    course_name: string | null
    grade_letter: string | null
    /** C.E. */
    academic_year: number
    academic_year_be: number
    semester: number
    semester_name: string | null
}
