import { describe, expect, it } from 'vitest'
import type { GradeImportHistory } from '../../types/GradeImport'
import { getProgress, getProgressStatus } from './gradeImportUtils'

function history(overrides: Partial<GradeImportHistory>): GradeImportHistory {
    return {
        id: 1,
        import_type_id: 2,
        type: 'grade',
        curriculum_id: 4,
        curriculum_code: 'CUR-4',
        curriculum_plan_id: null,
        curriculum_plan_name_th: null,
        file_name: 'grades.xlsx',
        started_at: '2026-12-14T00:00:00+07:00',
        completed_at: null,
        imported_by: 'admin',
        total_count: 0,
        success_count: 0,
        failed_count: 0,
        status: 'processing',
        error_message: null,
        ...overrides,
    }
}

describe('grade import progress', () => {
    it('shows a finished import as a full green bar, with or without failed rows', () => {
        for (const status of ['completed', 'completed_with_errors'] as const) {
            const record = history({ status, total_count: 3, success_count: 1, failed_count: 0 })

            expect(getProgress(record)).toBe(100)
            expect(getProgressStatus(status)).toBe('success')
        }
    })

    it('shows how far a running import has got', () => {
        const record = history({ total_count: 4, success_count: 1, failed_count: 1 })

        expect(getProgress(record)).toBe(50)
        expect(getProgressStatus('processing')).toBe('active')
    })

    it('keeps a failed import red', () => {
        expect(getProgressStatus('failed')).toBe('exception')
    })
})
