import { describe, expect, it } from 'vitest'
import { assessedTermLabel, buildStackData, followUpReasonText, formatOffPlanShare, gpaxFreshness, termName } from './planStatus'

describe('off plan share', () => {
    it('counts only the students that could be assessed', () => {
        expect(formatOffPlanShare(97, 43)).toBe('30.7%')
        expect(formatOffPlanShare(4, 0)).toBe('0%')
    })

    it('shows a dash when nobody could be assessed', () => {
        expect(formatOffPlanShare(0, 0)).toBe('-')
    })
})

describe('the term a student was assessed up to', () => {
    const term = { academic_year: 2025, semester_order: 2, term_label: '2568 ภาคปลาย' }

    it('reads as semester then year', () => {
        expect(termName(term)).toBe('ภาคปลาย 2568')
        expect(assessedTermLabel(term)).toBe('ประเมินถึงภาคปลาย 2568')
    })

    it('says so when the student never had a result', () => {
        expect(assessedTermLabel(null)).toBe('ยังไม่มีผลการเรียน')
    })
})

describe('freshness of cumulative GPAX', () => {
    const first = { academic_year: 2026, semester_order: 1, term_label: '2569 ภาคต้น' }
    const second = { academic_year: 2026, semester_order: 2, term_label: '2569 ภาคปลาย' }

    it('shows an earlier result term when the selected term has no new results', () => {
        expect(gpaxFreshness(first, second)).toEqual({
            source: 'อ้างอิงผลการเรียนล่าสุดถึงภาคต้น 2569',
            notice: 'ภาคปลาย 2569 ยังไม่มีผลการเรียนใหม่',
        })
        expect(gpaxFreshness(second, second).notice).toBeNull()
        expect(gpaxFreshness(null, second)).toEqual({
            source: 'ยังไม่พบภาคเรียนที่มีข้อมูลผลการเรียน',
            notice: 'ภาคปลาย 2569 ยังไม่มีผลการเรียนใหม่',
        })
    })
})

describe('student characteristics', () => {
    const student = (id: number, follow_up_reasons: ('low_gpax' | 'over_duration')[], current_gpax: number | null = 1.78) =>
        ({ id, current_gpax, follow_up_reasons })

    it('names every reason of one student', () => {
        expect(followUpReasonText(student(1, ['low_gpax', 'over_duration']))).toBe('GPAX 1.78 · เกินระยะเวลาหลักสูตร')
        expect(followUpReasonText(student(2, []))).toBe('')
    })
})

describe('stacked chart data', () => {
    const series = [
        { key: 'on_plan', label: 'ตามแผน', color: 'green' },
        { key: 'off_plan', label: 'ไม่ตามแผน', color: 'red' },
        { key: 'unknown', label: 'รอประเมิน', color: 'grey' },
    ]
    const rows = [
        { category: '2566', counts: { on_plan: 3, off_plan: 1, unknown: 4 } },
        { category: '2567', counts: { on_plan: 0, off_plan: 0, unknown: 2 } },
    ]
    const percentKeys = ['on_plan', 'off_plan']

    it('keeps every series when counting people', () => {
        const chart = buildStackData(rows, series, { mode: 'count', percentKeys })

        expect(chart.series.map((item) => item.key)).toEqual(['on_plan', 'off_plan', 'unknown'])
        expect(chart.data).toHaveLength(6)
        expect(chart.data[2]).toMatchObject({ category: '2566', series: 'รอประเมิน', count: 4, total: 8 })
        expect(chart.unassessable).toEqual([])
    })

    it('makes the assessed series add up to 100% and leaves the rest out of percent mode', () => {
        const chart = buildStackData(rows, series, { mode: 'percent', percentKeys })

        expect(chart.series.map((item) => item.key)).toEqual(percentKeys)
        expect(chart.data.slice(0, 2).map((datum) => datum.percent)).toEqual([75, 25])
        expect(chart.data[0].total).toBe(4)
        expect(chart.unassessable).toEqual(['2567'])
    })

    it('never asks for more axis steps than there are people in the tallest bar', () => {
        const studying = [{ key: 'studying', label: 'กำลังศึกษา', color: 'blue' }]
        const ticks = (...counts: number[]) => buildStackData(
            counts.map((count, index) => ({ category: String(index), counts: { studying: count } })),
            studying,
            { mode: 'count' },
        ).countTicks

        expect(ticks(1)).toBe(1)
        expect(ticks(3, 2)).toBe(3)
        expect(ticks(127, 4)).toBe(5)
    })

    it('can use all categories as one percentage base', () => {
        const chart = buildStackData(
            [{ category: 'ปี 1', counts: { studying: 1 } }, { category: 'ปี 2', counts: { studying: 3 } }],
            [{ key: 'studying', label: 'กำลังศึกษา', color: 'blue' }],
            { mode: 'percent', percentBase: 'all' },
        )

        expect(chart.data.map((datum) => datum.percent)).toEqual([25, 75])
    })
})
