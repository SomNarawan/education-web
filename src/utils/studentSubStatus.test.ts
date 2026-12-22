import { describe, expect, it } from 'vitest'
import { formatStudentStatus, getSubStatusOptions } from './studentSubStatus'

const resigned = {
    id: 2,
    name_th: 'ลาออก',
    name_en: null,
    student_status_id: 3,
}
const student = {
    student_status_id: 3,
    student_status_name: 'พ้นสภาพนิสิต',
    student_sub_status_id: 9,
    student_sub_status_name: 'คัดชื่อออก',
}

describe('getSubStatusOptions', () => {
    it('lists only the sub statuses of the chosen status', () => {
        expect(getSubStatusOptions([resigned], 3, null)).toEqual([resigned])
        expect(getSubStatusOptions([resigned], 1, null)).toEqual([])
        expect(getSubStatusOptions([resigned], undefined, null)).toEqual([])
        expect(getSubStatusOptions(undefined, 3, null)).toEqual([])
    })

    it("keeps the student's disabled sub status under their own status", () => {
        expect(
            getSubStatusOptions([resigned], 3, student).map(({ id }) => id),
        ).toEqual([9, 2])
        expect(getSubStatusOptions([resigned], 1, student)).toEqual([])
    })
})

describe('formatStudentStatus', () => {
    it('adds the sub status when there is one', () => {
        expect(formatStudentStatus(student)).toBe('พ้นสภาพนิสิต (คัดชื่อออก)')
        expect(
            formatStudentStatus({ ...student, student_sub_status_name: null }),
        ).toBe('พ้นสภาพนิสิต')
    })
})
