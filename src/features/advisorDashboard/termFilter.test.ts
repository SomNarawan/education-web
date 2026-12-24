import { describe, expect, it } from 'vitest'
import { curriculumLabel, dataNote, defaultTermForYear, historyUpTo, latestResultTerm, parseTermKey, selectableYears, shortDate, termResultCoverage, timelineSteps, timelineTerms } from './termFilter'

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

    it('lists terms with results, including summer when present, and the current term, oldest first', () => {
        expect(timelineTerms(history, at(2025, 2))).toEqual([at(2024, 1), at(2024, 2), at(2024, 3), at(2025, 1), at(2025, 2)])
        expect(timelineTerms(history, at(2025, 1))).toEqual([at(2024, 1), at(2024, 2), at(2024, 3), at(2025, 1)])
        expect(timelineTerms([], null)).toEqual([])
    })

    it('keeps a current summer term on the timeline', () => {
        expect(timelineTerms(history, at(2025, 3)).at(-1)).toEqual(at(2025, 3))
    })

    it('takes the latest supported term with results, including summer', () => {
        expect(latestResultTerm([term(2025, 1), term(2024, 2), term(2025, 3)])).toEqual(at(2025, 3))
        expect(latestResultTerm([])).toBeNull()
    })

    it('calculates new-result coverage using the enrolled students of the term', () => {
        const registry = { enrolled: 365, graduated: 0, terminated: 2, resigned: 0, leave: 0, unknown: 0 }
        expect(termResultCoverage({ registry_counts: registry, no_result_count: 129 }))
            .toEqual({ enrolled: 365, withResult: 236, missing: 129 })
        expect(termResultCoverage({ registry_counts: registry, no_result_count: 365 }))
            .toEqual({ enrolled: 365, withResult: 0, missing: 365 })
        expect(termResultCoverage({ registry_counts: registry, no_result_count: 0 }))
            .toEqual({ enrolled: 365, withResult: 365, missing: 0 })
        expect(termResultCoverage({ no_result_count: 129 })).toBeNull()
        expect(termResultCoverage({ registry_counts: registry, no_result_count: null })).toBeNull()
        expect(termResultCoverage({ registry_counts: registry, no_result_count: 366 })).toBeNull()
    })

    it('says how far the results go when the current term has none yet', () => {
        expect(dataNote(at(2026, 2), at(2026, 2), at(2026, 1)))
            .toBe('เลือกภาคปลาย 2569 · แสดงผลการเรียนถึงภาคต้น 2569')
        expect(dataNote(at(2026, 2), at(2026, 2), at(2026, 2))).toBeNull()
        expect(dataNote(at(2025, 1), at(2026, 2), at(2026, 1))).toBeNull()
    })

    it('cuts the history at the chosen term and keeps earlier years available for the trend filter', () => {
        const cohort = (entry_year: number) => ({ entry_year, ranges: {}, students: [] })
        const cut = historyUpTo({
            academic_terms: [term(2022, 1), term(2025, 1), term(2025, 2)],
            advisor_trends: [term(2022, 1), term(2023, 1), term(2025, 1), term(2025, 2)],
            gpa_by_study_year: [{ study_year: 2, cohorts: [cohort(2023), cohort(2025)] }],
        }, at(2025, 1))

        expect(cut.academic_terms).toEqual([term(2022, 1), term(2025, 1)])
        expect(cut.advisor_trends).toEqual([term(2022, 1), term(2023, 1), term(2025, 1)])
        // Study year 2 of the 2025 cohort is academic year 2026: after the chosen term.
        expect(cut.gpa_by_study_year[0].cohorts.map((item) => item.entry_year)).toEqual([2023])
    })

    it('names a curriculum with its Buddhist year revision', () => {
        expect(curriculumLabel({ name: 'วิศวกรรมคอมพิวเตอร์', revision_year: 2022 })).toBe('วิศวกรรมคอมพิวเตอร์ · ฉบับ 2565')
        expect(curriculumLabel({ name: 'CUR-4', revision_year: null })).toBe('CUR-4')
    })
})

describe('timeline steps with dates', () => {
    const calendar = [
        { academic_year: 2026, semester_order: 1, start_date: '2026-06-22', end_date: '2026-11-02' },
        { academic_year: 2026, semester_order: 2, start_date: '2026-11-23', end_date: '2027-03-29' },
        { academic_year: 2026, semester_order: 3, start_date: '2027-04-19', end_date: '2027-06-01' },
    ]
    const history = [term(2025, 1), term(2025, 2), term(2026, 1)]

    it('writes a date in short Thai form with the Buddhist year', () => {
        expect(shortDate('2026-12-16')).toBe('16 ธ.ค. 69')
        expect(shortDate('2027-01-04')).toBe('4 ม.ค. 70')
    })

    it('puts today on the running term and marks the terms before and after it', () => {
        const steps = timelineSteps(history, at(2026, 2), calendar, '2026-12-16')

        expect(steps.map((step) => [step.term, step.status, step.selectable])).toEqual([
            [at(2025, 1), 'done', true], [at(2025, 2), 'done', true], [at(2026, 1), 'done', true],
            [at(2026, 2), 'running', true], [at(2026, 3), 'upcoming', false],
        ])
        const running = steps[3]
        expect(running.current).toBe(true)
        expect(running.dates).toBe('23 พ.ย. 69 – 29 มี.ค. 70')
        expect(running.caption).toBe('วันนี้ 16 ธ.ค. 69 · สัปดาห์ที่ 4 จาก 19')
        expect(running.progress).toBeCloseTo(24 / 127)
        // The old terms the calendar does not cover keep only their names.
        expect(steps[0].dates).toBeNull()
        expect(steps[2].dates).toBe('22 มิ.ย. 69 – 2 พ.ย. 69')
    })

    it('uses years with selectable terms and defaults to the current or latest available term of the year', () => {
        const steps = timelineSteps([...history, term(2025, 3)], at(2026, 2), calendar, '2026-12-16')
        expect(selectableYears(steps)).toEqual([2026, 2025])
        expect(defaultTermForYear(steps, 2026)).toEqual(at(2026, 2))
        expect(defaultTermForYear(steps, 2025)).toEqual(at(2025, 3))
        expect(defaultTermForYear(steps, 2027)).toBeNull()
    })

    it('keeps a selected past term when the changed curriculum has no results for it', () => {
        const steps = timelineSteps(history, at(2026, 2), calendar, '2026-12-16', at(2024, 3))
        expect(steps[0]).toMatchObject({ term: at(2024, 3), selectable: true, current: false })
    })

    it('says the term is on a break when its end has passed and names when the next one opens', () => {
        const international = [
            { academic_year: 2026, semester_order: 1, start_date: '2026-08-03', end_date: '2026-12-14' },
            { academic_year: 2026, semester_order: 2, start_date: '2027-01-04', end_date: '2027-05-10' },
        ]
        const steps = timelineSteps(history, at(2026, 1), international, '2026-12-16')
        const last = steps.filter((step) => step.current)

        expect(last).toHaveLength(1)
        expect(last[0].status).toBe('break')
        expect(last[0].caption).toBe('ปิดภาค · เปิดภาคปลาย 4 ม.ค. 70')
        expect(steps.at(-1)?.status).toBe('upcoming')
    })

    it('still lists the terms with results when there is no calendar', () => {
        expect(timelineSteps(history, null, [], null).map((step) => step.status)).toEqual(['done', 'done', 'done'])
        expect(timelineSteps(history, null, [], null).every((step) => step.dates === null && step.caption === null)).toBe(true)
    })
})
