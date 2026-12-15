import { describe, expect, it } from 'vitest'
import type {
    StudentAcademicPeriodPreviewGroup,
    StudentAcademicPeriodSyncHistory,
} from '../../types/StudentAcademicPeriodSync'
import { groupPhase, groupTermDates, latestSyncOf } from './academicPeriodSync.utils'

function group(
    overrides: Partial<StudentAcademicPeriodPreviewGroup> = {},
): StudentAcademicPeriodPreviewGroup {
    return {
        is_international: false,
        calendar_key: 'thai',
        calendar_status: 'ready',
        calendar_message: '',
        academic_year: 2026,
        academic_year_be: 2569,
        term_code: 'first',
        term_name_th: 'ภาคต้น',
        study_semester: 1,
        calendar_curricula: [
            { curriculum: 'international', curriculum_name_th: '', term_code: 'first', term_name_th: 'ภาคต้น', start_date: '2026-08-03', end_date: '2026-12-14', status: 'ready' },
            { curriculum: 'thai', curriculum_name_th: '', term_code: 'first', term_name_th: 'ภาคต้น', start_date: '2026-06-22', end_date: '2026-11-02', status: 'ready' },
        ],
        total_students: 1,
        ready_students: 1,
        update_students: 0,
        unchanged_students: 1,
        missing_calendar_students: 0,
        invalid_students: 0,
        summaries: [],
        ...overrides,
    }
}

function history(id: number, isInternational: boolean): StudentAcademicPeriodSyncHistory {
    return {
        id,
        reference_date: '2026-12-14',
        is_international: isInternational,
        academic_year: 2026,
        term_code: 'second',
        term_name_th: 'ภาคปลาย',
        total_students: 1,
        updated_count: 0,
        skipped_count: 1,
        failed_count: 0,
        status: 'success',
        error_message: null,
        created_at: '2026-12-14T08:00:00Z',
        created_by: 'admin',
    }
}

describe('groupTermDates', () => {
    it('uses the dates of the group’s own calendar', () => {
        expect(groupTermDates(group())).toEqual({ start: '2026-06-22', end: '2026-11-02' })
        expect(groupTermDates(group({ is_international: true, calendar_key: 'international' })))
            .toEqual({ start: '2026-08-03', end: '2026-12-14' })
    })
})

describe('groupPhase', () => {
    it('tells a term from the break after it', () => {
        expect(groupPhase(group(), '2026-11-02')).toBe('in_term')
        expect(groupPhase(group(), '2026-11-10')).toBe('break')
    })

    it('passes on why a group cannot sync', () => {
        expect(groupPhase(group({ calendar_status: 'missing_calendar' }), '2026-11-10')).toBe('missing_calendar')
        expect(groupPhase(group({ calendar_status: 'not_required' }), '2026-11-10')).toBe('no_students')
    })
})

describe('latestSyncOf', () => {
    it('takes the newest row of the same calendar', () => {
        const rows = [history(3, true), history(2, false), history(1, false)]

        expect(latestSyncOf(rows, false)?.id).toBe(2)
        expect(latestSyncOf(rows, true)?.id).toBe(3)
        expect(latestSyncOf([], false)).toBeNull()
    })
})
