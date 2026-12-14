import { describe, expect, it } from 'vitest'
import type { StudentSemesterPerformance } from '../../../types/StudentSemesterPerformance'
import { buildSemesterRows } from './semesterPerformance.utils'

function term(semester: string, year: number): StudentSemesterPerformance {
    return {
        study_year: 1,
        semester,
        semester_year: year - 543,
        semester_year_be: year,
        credits: 3,
        gpa: 3,
        gpax: 3,
        diff_gpax: 0,
        enrollments: [],
    }
}

describe('buildSemesterRows', () => {
    it('puts the summer term after ภาคปลาย of the same year', () => {
        const rows = buildSemesterRows([
            term('ภาคฤดูร้อน', 2562),
            term('ภาคต้น', 2563),
            term('ภาคปลาย', 2562),
            term('ภาคต้น', 2562),
        ])

        expect(rows.map((row) => `${row.semester} ${row.semester_year_be}`)).toEqual([
            'ภาคต้น 2562',
            'ภาคปลาย 2562',
            'ภาคฤดูร้อน 2562',
            'ภาคต้น 2563',
        ])
    })
})
