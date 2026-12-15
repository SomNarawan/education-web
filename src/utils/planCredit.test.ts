import { describe, expect, it } from 'vitest'
import { formatPlanCredit, formatPlanGrade, sumPlanCredits } from './planCredit'

describe('sumPlanCredits', () => {
    it('leaves out requirements counted in hours', () => {
        expect(
            sumPlanCredits([
                { credit: 3, credit_unit: 'credits' },
                { credit: 2 },
                { credit: null },
                { credit: 240, credit_unit: 'hours' },
            ]),
        ).toBe(5)
    })
})

describe('formatPlanCredit', () => {
    it('shows hours with their unit and credits as a number', () => {
        expect(formatPlanCredit({ credit: 240, credit_unit: 'hours' })).toBe('240 ชั่วโมง')
        expect(formatPlanCredit({ credit: 3, credit_unit: 'credits' })).toBe('3')
        expect(formatPlanCredit({ credit: null })).toBe('-')
    })
})

describe('formatPlanGrade', () => {
    it('marks an audit registration', () => {
        expect(formatPlanGrade('S', 'audit')).toBe('S (Audit)')
        expect(formatPlanGrade('F', 'credit')).toBe('F')
        expect(formatPlanGrade(null, 'audit')).toBe('-')
    })
})
