import { describe, expect, it } from 'vitest'
import type { StudentGrade } from '../../../types/StudentGrade'
import {
    describeGrade,
    getGradeKey,
    toResetStudentGradesRequest,
} from './studentGradeUtils'

const grade: StudentGrade = {
    course_code: '01417167',
    course_name: 'คณิตศาสตร์วิศวกรรม 1',
    grade_letter: 'F',
    academic_year: 2023,
    academic_year_be: 2566,
    semester: 1,
    semester_name: 'ภาคต้น',
}

describe('getGradeKey', () => {
    it('tells two terms of one course apart', () => {
        expect(getGradeKey(grade)).not.toBe(
            getGradeKey({ ...grade, academic_year: 2024 }),
        )
    })
})

describe('describeGrade', () => {
    it('shows the course, term and grade', () => {
        expect(describeGrade(grade)).toBe(
            '01417167 คณิตศาสตร์วิศวกรรม 1 (ภาคต้น 2566) เกรด F',
        )
    })

    it('leaves out a missing course name', () => {
        expect(describeGrade({ ...grade, course_name: null })).toBe(
            '01417167 (ภาคต้น 2566) เกรด F',
        )
    })
})

describe('toResetStudentGradesRequest', () => {
    it('names the course and its C.E. term', () => {
        expect(
            toResetStudentGradesRequest({ scope: 'course', grade }),
        ).toEqual({
            scope: 'course',
            course_code: '01417167',
            academic_year: 2023,
            semester: 1,
        })
    })

    it('sends the study year for a semester', () => {
        expect(
            toResetStudentGradesRequest({
                scope: 'semester',
                studyYear: 2,
                semester: 1,
            }),
        ).toEqual({ scope: 'semester', study_year: 2, semester: 1 })
    })
})
