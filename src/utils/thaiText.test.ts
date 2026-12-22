import { describe, expect, it } from 'vitest'
import { thaiPhrase } from './thaiText'

describe('thaiPhrase', () => {
    it('runs Thai words together', () => {
        expect(thaiPhrase('บันทึก', 'คำนำหน้าชื่อ', 'ไม่สำเร็จ')).toBe(
            'บันทึกคำนำหน้าชื่อไม่สำเร็จ',
        )
    })

    it('adds a space next to a part in another script', () => {
        expect(thaiPhrase('บันทึก', 'ประเภท Note', 'ไม่สำเร็จ')).toBe(
            'บันทึกประเภท Note ไม่สำเร็จ',
        )
        expect(thaiPhrase('คำนำหน้าย่อ (ไทย)', 'ต้องไม่เกิน 10 ตัวอักษร')).toBe(
            'คำนำหน้าย่อ (ไทย) ต้องไม่เกิน 10 ตัวอักษร',
        )
    })

    it('ignores empty parts', () => {
        expect(thaiPhrase('', 'Note', '')).toBe('Note')
    })
})
