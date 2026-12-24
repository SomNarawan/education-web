import { describe, expect, it } from 'vitest'
import { filterByPlan, overDurationStudents } from './rosterFilter'

describe('plan filter of an advisor roster', () => {
    const students = [
        { id: 1, plan_status: 'on_plan' as const },
        { id: 2, plan_status: 'off_plan' as const },
        { id: 3, plan_status: 'unknown' as const },
        { id: 4, plan_status: 'curriculum_unavailable' as const },
    ]

    it('keeps everyone for all', () => {
        expect(filterByPlan(students, 'all').map((student) => student.id)).toEqual([1, 2, 3, 4])
    })

    it('keeps only the chosen plan status', () => {
        expect(filterByPlan(students, 'on_plan').map((student) => student.id)).toEqual([1])
        expect(filterByPlan(students, 'off_plan').map((student) => student.id)).toEqual([2])
        expect(filterByPlan(students, 'unknown').map((student) => student.id)).toEqual([3])
        expect(filterByPlan(students, 'curriculum_unavailable').map((student) => student.id)).toEqual([4])
    })
})

describe('over duration students', () => {
    it('lists the studying students past the study years of their plan', () => {
        const cohorts = [
            { students: [{ id: 1, status: 'studying' as const, over_duration: true }, { id: 2, status: 'studying' as const, over_duration: false }] },
            { students: [{ id: 3, status: 'graduated' as const, over_duration: true }, { id: 4, status: 'studying' as const, over_duration: true }] },
        ]

        expect(overDurationStudents(cohorts).map((student) => student.id)).toEqual([1, 4])
    })
})
