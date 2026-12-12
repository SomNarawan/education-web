import { describe, expect, it } from 'vitest'
import {
    buildFileName,
    canDownloadImportResult,
    getDownloadFileName,
    validateXlsxImportFile,
} from './importUtils'

describe('buildFileName', () => {
    it('joins the parts with " - " and adds the extension', () => {
        expect(
            buildFileName(
                ['Import Student Template', 'วิศวกรรมคอมพิวเตอร์', 'แผน ก'],
                'xlsx',
            ),
        ).toBe('Import Student Template - วิศวกรรมคอมพิวเตอร์ - แผน ก.xlsx')
    })

    it('replaces characters a file name cannot hold and tidies spaces', () => {
        expect(buildFileName(['a/b:c', '  d   e  ', ''], 'xlsx')).toBe(
            'a-b-c - d e.xlsx',
        )
    })
})

describe('validateXlsxImportFile', () => {
    it('asks for a file when none is chosen', () => {
        expect(validateXlsxImportFile(null, 'choose a file')).toBe(
            'choose a file',
        )
    })

    it('accepts only .xlsx, in any letter case', () => {
        expect(
            validateXlsxImportFile({ name: 'grades.XLSX', size: 10 }, ''),
        ).toBeNull()
        expect(
            validateXlsxImportFile({ name: 'grades.xls', size: 10 }, ''),
        ).toBe('รองรับเฉพาะไฟล์นามสกุล .xlsx เท่านั้น')
    })

    it('rejects files over 20 MB', () => {
        const limit = 20 * 1024 * 1024

        expect(
            validateXlsxImportFile({ name: 'a.xlsx', size: limit }, ''),
        ).toBeNull()
        expect(
            validateXlsxImportFile({ name: 'a.xlsx', size: limit + 1 }, ''),
        ).toBe('ไฟล์ต้องมีขนาดไม่เกิน 20 MB')
    })
})

describe('getDownloadFileName', () => {
    it('prefers the UTF-8 encoded file name', () => {
        const headers = {
            'content-disposition':
                "attachment; filename=\"fallback.xlsx\"; filename*=UTF-8''%E0%B8%9C%E0%B8%A5.xlsx",
        }

        expect(getDownloadFileName(headers, 'default.xlsx')).toBe('ผล.xlsx')
    })

    it('reads a quoted or bare file name', () => {
        expect(
            getDownloadFileName(
                { 'content-disposition': 'attachment; filename="result.xlsx"' },
                'default.xlsx',
            ),
        ).toBe('result.xlsx')
        expect(
            getDownloadFileName(
                { 'content-disposition': 'attachment; filename=result.xlsx' },
                'default.xlsx',
            ),
        ).toBe('result.xlsx')
    })

    it('reads headers through a get() accessor (AxiosHeaders)', () => {
        const headers = {
            get: (name: string) =>
                name === 'content-disposition'
                    ? 'attachment; filename="via-get.xlsx"'
                    : undefined,
        }

        expect(getDownloadFileName(headers, 'default.xlsx')).toBe(
            'via-get.xlsx',
        )
    })

    it('strips any directory from the name', () => {
        expect(
            getDownloadFileName(
                {
                    'content-disposition':
                        'attachment; filename="../../etc/passwd"',
                },
                'default.xlsx',
            ),
        ).toBe('passwd')
    })

    it('falls back when there is no usable name', () => {
        expect(getDownloadFileName(undefined, 'default.xlsx')).toBe(
            'default.xlsx',
        )
        expect(
            getDownloadFileName(
                { 'content-disposition': "attachment; filename*=UTF-8''%E0%" },
                'default.xlsx',
            ),
        ).toBe('default.xlsx')
    })
})

describe('import result downloads', () => {
    it('is possible only for finished imports that read rows', () => {
        expect(
            canDownloadImportResult({ status: 'completed', total_count: 5 }),
        ).toBe(true)
        expect(
            canDownloadImportResult({ status: 'failed', total_count: 5 }),
        ).toBe(true)
        expect(
            canDownloadImportResult({ status: 'processing', total_count: 5 }),
        ).toBe(false)
        expect(
            canDownloadImportResult({ status: 'completed', total_count: 0 }),
        ).toBe(false)
    })
})
