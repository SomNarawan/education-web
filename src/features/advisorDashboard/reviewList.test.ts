import { describe, expect, it } from 'vitest'
import { reviewRows, studyYears } from './reviewList'

const students = [
    { id: 1, student_code: '001', full_name_th: 'สมชาย', study_year: 4, term_study_year: 3, pending_credits: 3, follow_up_reasons: ['low_gpax' as const] },
    { id: 2, student_code: '002', full_name_th: 'สมหญิง', study_year: 2, term_study_year: 1, pending_credits: 12, follow_up_reasons: [] },
    { id: 3, student_code: '003', full_name_th: 'มานี', study_year: 4, term_study_year: 3, pending_credits: null, follow_up_reasons: ['over_duration' as const] },
    { id: 4, student_code: '004', full_name_th: 'ปิติ', study_year: null, term_study_year: null, pending_credits: 9, follow_up_reasons: ['low_gpax' as const, 'over_duration' as const] },
]
const ids = (rows: { id: number }[]) => rows.map((row) => row.id)

describe('review list', () => {
    it('puts the most outstanding credits first and unknown amounts last', () => {
        expect(ids(reviewRows(students, {}))).toEqual([2, 4, 1, 3])
    })

    it('searches by code or name', () => {
        expect(ids(reviewRows(students, { search: ' สม ' }))).toEqual([2, 1])
        expect(ids(reviewRows(students, { search: '003' }))).toEqual([3])
    })

    it('filters by study year, using the year of the chosen term for a past term', () => {
        expect(ids(reviewRows(students, { year: 4 }))).toEqual([1, 3])
        expect(ids(reviewRows(students, { year: 3 }, true))).toEqual([1, 3])
    })

    it('filters by follow-up reason, including students with both reasons', () => {
        expect(ids(reviewRows(students, { reasons: ['low_gpax'] }))).toEqual([4, 1])
        expect(ids(reviewRows(students, { reasons: ['over_duration'] }))).toEqual([4, 3])
        expect(ids(reviewRows(students, { reasons: ['none'] }))).toEqual([2])
    })

    it('includes students matching any selected reason once', () => {
        expect(ids(reviewRows(students, { reasons: ['low_gpax', 'over_duration'] }))).toEqual([4, 1, 3])
        expect(ids(reviewRows(students, { reasons: ['none', 'over_duration'] }))).toEqual([2, 4, 3])
        expect(ids(reviewRows(students, { reasons: [] }))).toEqual([2, 4, 1, 3])
    })

    it('combines the filters', () => {
        expect(ids(reviewRows(students, { year: 4, reasons: ['low_gpax'] }))).toEqual([1])
    })

    it('offers only the study years that are in the list', () => {
        expect(studyYears(students)).toEqual([2, 4])
        expect(studyYears(students, true)).toEqual([1, 3])
    })
})
