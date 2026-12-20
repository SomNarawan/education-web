import type { StudentGrade } from '../../../types/StudentGrade'
import type { ResetStudentGradesRequest } from '../../../types/StudentRequest'

/** What the user chose to reset. */
export type ResetStudentGradesSelection =
    | { scope: 'all' }
    | { scope: 'semester'; studyYear: number; semester: number }
    | { scope: 'course'; grade: StudentGrade }

/** A course can be taken again, so its term is part of the key. */
export function getGradeKey(grade: StudentGrade): string {
    return [grade.course_code, grade.academic_year, grade.semester].join('|')
}

export function describeGrade(grade: StudentGrade): string {
    const course = [grade.course_code, grade.course_name]
        .filter(Boolean)
        .join(' ')
    const term = [grade.semester_name, grade.academic_year_be]
        .filter(Boolean)
        .join(' ')

    return `${course} (${term}) เกรด ${grade.grade_letter ?? '-'}`
}

export function toResetStudentGradesRequest(
    selection: ResetStudentGradesSelection,
): ResetStudentGradesRequest {
    switch (selection.scope) {
        case 'all':
            return { scope: 'all' }
        case 'semester':
            return {
                scope: 'semester',
                study_year: selection.studyYear,
                semester: selection.semester,
            }
        case 'course':
            return {
                scope: 'course',
                course_code: selection.grade.course_code,
                academic_year: selection.grade.academic_year,
                semester: selection.grade.semester,
            }
    }
}
