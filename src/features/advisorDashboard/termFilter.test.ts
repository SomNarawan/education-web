import { describe, expect, it } from 'vitest'
import { curriculumLabel, dataNote, historyUpTo, latestResultTerm, parseTermKey, timelineTerms } from './termFilter'

const term = (academic_year: number, semester_order: number) => ({ academic_year, semester_order })
const at = (academicYear: number, semester: number) => ({ academicYear, semester })

describe('term filter', () => {
    const history = [term(2024, 1), term(2024, 2), term(2024, 3), term(2025, 1)]

    it('reads a term from the address bar and rejects anything else', () => {
        expect(parseTermKey('2025-1')).toEqual(at(2025, 1))
        expect(parseTermKey('2025-9')).toBeNull()
        expect(parseTermKey('abc')).toBeNull()
        expect(parseTermKey(null)).toBeNull()
    })

    it('lists the regular terms with results and the current term, oldest first', () => {
        expect(timelineTerms(history, at(2025, 2))).toEqual([at(2024, 1), at(2024, 2), at(2025, 1), at(2025, 2)])
        expect(timelineTerms(history, at(2025, 1))).toEqual([at(2024, 1), at(2024, 2), at(2025, 1)])
        expect(timelineTerms([], null)).toEqual([])
    })

    it('keeps a current summer term on the timeline', () => {
        expect(timelineTerms(history, at(2025, 3)).at(-1)).toEqual(at(2025, 3))
    })

    it('takes the latest regular term with results', () => {
        expect(latestResultTerm([term(2025, 1), term(2024, 2), term(2025, 3)])).toEqual(at(2025, 1))
        expect(latestResultTerm([])).toBeNull()
    })

    it('says how far the results go when the current term has none yet', () => {
        expect(dataNote(at(2026, 2), at(2026, 2), at(2026, 1)))
            .toBe('เลือกภาคปลาย 2569 · แสดงผลการเรียนถึงภาคต้น 2569')
        expect(dataNote(at(2026, 2), at(2026, 2), at(2026, 2))).toBeNull()
        expect(dataNote(at(2025, 1), at(2026, 2), at(2026, 1))).toBeNull()
    })

    it('cuts the history at the chosen term and keeps three years of trends', () => {
        const cohort = (entry_year: number) => ({ entry_year, ranges: {}, students: [] })
        const cut = historyUpTo({
            academic_terms: [term(2022, 1), term(2025, 1), term(2025, 2)],
            advisor_trends: [term(2022, 1), term(2023, 1), term(2025, 1), term(2025, 2)],
            gpa_by_study_year: [{ study_year: 2, cohorts: [cohort(2023), cohort(2025)] }],
        }, at(2025, 1))

        expect(cut.academic_terms).toEqual([term(2022, 1), term(2025, 1)])
        expect(cut.advisor_trends).toEqual([term(2023, 1), term(2025, 1)])
        // Study year 2 of the 2025 cohort is academic year 2026: after the chosen term.
        expect(cut.gpa_by_study_year[0].cohorts.map((item) => item.entry_year)).toEqual([2023])
    })

    it('names a curriculum with its Buddhist year revision', () => {
        expect(curriculumLabel({ name: 'วิศวกรรมคอมพิวเตอร์', revision_year: 2022 })).toBe('วิศวกรรมคอมพิวเตอร์ · ฉบับ 2565')
        expect(curriculumLabel({ name: 'CUR-4', revision_year: null })).toBe('CUR-4')
    })
})
