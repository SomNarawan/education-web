import { describe, expect, it } from 'vitest'
import { formatPrerequisites } from './coursePrerequisites'

function course(code: string, concurrent = false) {
    return {
        course_code: code,
        course_name_th: `วิชา ${code}`,
        concurrent_allowed: concurrent,
    }
}

describe('formatPrerequisites', () => {
    it('returns null without prerequisites, as in older history', () => {
        expect(formatPrerequisites(undefined)).toBeNull()
        expect(formatPrerequisites([])).toBeNull()
        expect(formatPrerequisites([[]])).toBeNull()
    })

    it('names one course, or every course that is needed', () => {
        expect(formatPrerequisites([[course('A1')]])).toBe('A1 วิชา A1')
        expect(formatPrerequisites([[course('A1'), course('B2', true)]])).toBe(
            'A1 วิชา A1 และ B2 วิชา B2 (เรียนพร้อมกันได้)',
        )
    })

    it('separates alternative groups', () => {
        expect(
            formatPrerequisites([[course('A1'), course('B2')], [course('C3')]]),
        ).toBe('(A1 วิชา A1 และ B2 วิชา B2) หรือ C3 วิชา C3')
    })
})
