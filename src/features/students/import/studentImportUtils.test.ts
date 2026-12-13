import { describe, expect, it } from 'vitest'
import {
    isStudentImportRunning,
    parseStudentImportSummary,
    studentImportSummaryMessage,
} from './studentImportUtils'

describe('parseStudentImportSummary', () => {
    const headers = {
        'x-import-id': '7',
        'x-import-total': '3',
        'x-import-success': '2',
        'x-import-failed': '1',
    }

    it('reads the moved count', () => {
        expect(
            parseStudentImportSummary({ ...headers, 'x-import-moved': '1' }),
        ).toEqual({ importId: 7, total: 3, success: 2, failed: 1, moved: 1 })
    })

    it('counts no moves when the header is missing', () => {
        expect(parseStudentImportSummary(headers)?.moved).toBe(0)
    })
})

describe('studentImportSummaryMessage', () => {
    const summary = { importId: 7, total: 3, success: 2, failed: 1, moved: 0 }

    it('gives the counts', () => {
        expect(studentImportSummaryMessage(summary)).toBe(
            'นำเข้าทั้งหมด 3 รายการ สำเร็จ 2 รายการ และไม่สำเร็จ 1 รายการ',
        )
    })

    it('says how many existing students were moved', () => {
        expect(studentImportSummaryMessage({ ...summary, moved: 2 })).toBe(
            'นำเข้าทั้งหมด 3 รายการ สำเร็จ 2 รายการ และไม่สำเร็จ 1 รายการ (ย้ายภาควิชา หลักสูตร หรือแผนการเรียนของนิสิตเดิม 2 รายการ ดูรายละเอียดในไฟล์ผลลัพธ์)',
        )
    })
})

describe('isStudentImportRunning', () => {
    const now = Date.parse('2026-12-13T12:00:00Z')

    it('follows an import that started recently and is still processing', () => {
        expect(
            isStudentImportRunning({ status: 'processing', started_at: '2026-12-13T11:00:00.000000Z' }, now),
        ).toBe(true)
    })

    it('stops following one that has been processing for over 6 hours', () => {
        expect(
            isStudentImportRunning({ status: 'processing', started_at: '2026-12-13T05:00:00.000000Z' }, now),
        ).toBe(false)
    })

    it('ignores finished imports', () => {
        expect(
            isStudentImportRunning({ status: 'failed', started_at: '2026-12-13T11:59:00.000000Z' }, now),
        ).toBe(false)
    })
})
