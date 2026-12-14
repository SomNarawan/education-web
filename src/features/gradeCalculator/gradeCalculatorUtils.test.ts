import { describe, expect, it } from 'vitest'
import type { GradeCalculationCourse } from '../../types/GradeCalculation'
import type { PredictionCourse } from './gradeCalculator.types'
import {
    calculateGradePrediction,
    getDefaultCourseIds,
    getSelectedCourses,
    restoreGradePrediction,
    updateOtherCourseSelection,
} from './gradeCalculatorUtils'

function course(overrides: Partial<PredictionCourse>): PredictionCourse {
    return {
        id: 'c1',
        code: '01200101',
        name: 'Course',
        credits: 3,
        source: 'next-semester',
        reason: '',
        courseGroup: null,
        courseGroupGpa: null,
        ...overrides,
    }
}

function saved(
    overrides: Partial<GradeCalculationCourse>,
): GradeCalculationCourse {
    return {
        code: '01200101',
        name: 'Course',
        credits: 3,
        source: 'next-semester',
        grade: 'A',
        grade_points: 12,
        ...overrides,
    }
}

describe('calculateGradePrediction', () => {
    it('computes the term GPA and the new cumulative GPA', () => {
        const courses = [
            course({ id: 'a', credits: 3 }),
            course({ id: 'b', credits: 1 }),
        ]

        const result = calculateGradePrediction(
            courses,
            { a: 'A', b: 'C' },
            3,
            60,
        )

        // (4*3 + 2*1) / 4 = 3.5; (3*60 + 14) / 64 = 3.03125
        expect(result?.termGpa).toBe(3.5)
        expect(result?.cumulativeCredits).toBe(64)
        expect(result?.cumulativeGpa).toBeCloseTo(3.03125)
        expect(result?.courses.map((item) => item.gradePoints)).toEqual([12, 2])
    })

    it('counts a course with no grade chosen as zero points', () => {
        const result = calculateGradePrediction(
            [course({ id: 'a', credits: 3 })],
            {},
            0,
            0,
        )

        expect(result?.termGpa).toBe(0)
    })

    it('returns null when the selected courses carry no credits', () => {
        expect(calculateGradePrediction([], {}, 3, 60)).toBeNull()
        expect(
            calculateGradePrediction(
                [course({ credits: 0 })],
                { c1: 'A' },
                3,
                60,
            ),
        ).toBeNull()
    })
})

describe('restoreGradePrediction', () => {
    it('matches saved courses by source and code, ignoring case and spaces', () => {
        const current = [
            course({ id: 'backlog-1', code: 'ABC101', source: 'backlog' }),
            course({ id: 'next-1', code: 'ABC101', source: 'next-semester' }),
        ]

        const restored = restoreGradePrediction(
            [saved({ code: ' abc101 ', source: 'next-semester', grade: 'B+' })],
            current,
        )

        expect(restored).toEqual({
            courseIds: ['next-1'],
            grades: { 'next-1': 'B+' },
            unavailableCourseCount: 0,
        })
    })

    it('falls back to the code alone when the source changed', () => {
        const restored = restoreGradePrediction(
            [saved({ code: 'XYZ', source: 'other' })],
            [course({ id: 'x', code: 'XYZ', source: 'backlog' })],
        )

        expect(restored.courseIds).toEqual(['x'])
    })

    it('tells elective slots with the same code apart by name', () => {
        const restored = restoreGradePrediction(
            [
                saved({ code: '-', name: 'GE64 วิชาภาษาไทย', source: 'backlog', grade: 'B' }),
                saved({ code: '-', name: 'GE64 สุนทรียศาสตร์', source: 'backlog', grade: 'A' }),
            ],
            [
                course({ id: 'thai', code: '-', name: 'GE64 วิชาภาษาไทย', source: 'backlog' }),
                course({ id: 'art', code: '-', name: 'GE64 สุนทรียศาสตร์', source: 'backlog' }),
            ],
        )

        expect(restored.grades).toEqual({ thai: 'B', art: 'A' })
        expect(restored.unavailableCourseCount).toBe(0)
    })

    it('counts courses that are no longer offered or appear twice', () => {
        const restored = restoreGradePrediction(
            [
                saved({ code: 'XYZ' }),
                saved({ code: 'XYZ' }),
                saved({ code: 'GONE' }),
            ],
            [course({ id: 'x', code: 'XYZ' })],
        )

        expect(restored.courseIds).toEqual(['x'])
        expect(restored.unavailableCourseCount).toBe(2)
    })
})

describe('course selection', () => {
    const courses = [
        course({ id: 'b', source: 'backlog' }),
        course({ id: 'n', source: 'next-semester' }),
        course({ id: 'o', source: 'other' }),
    ]

    it('selects backlog and next-semester courses by default', () => {
        expect(getDefaultCourseIds(courses)).toEqual(['b', 'n'])
    })

    it('leaves open elective credits unticked', () => {
        expect(
            getDefaultCourseIds([
                ...courses,
                course({ id: 'slot', code: '-', source: 'backlog', isElectiveSlot: true }),
            ]),
        ).toEqual(['b', 'n'])
    })

    it('returns selected courses in selection order and skips unknown ids', () => {
        expect(
            getSelectedCourses(courses, ['o', 'missing', 'b']).map(
                ({ id }) => id,
            ),
        ).toEqual(['o', 'b'])
    })

    it('replaces only the "other" courses in the selection', () => {
        const available = new Set(['o1', 'o2', 'o3'])

        expect(
            updateOtherCourseSelection(
                ['b', 'o1', 'o2'],
                ['o2', 'o3'],
                available,
            ),
        ).toEqual(['b', 'o2', 'o3'])
    })
})
