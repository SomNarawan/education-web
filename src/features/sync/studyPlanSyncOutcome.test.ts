import { describe, expect, it } from 'vitest'
import type { SyncResult } from '../../types/SyncData'
import { getStudyPlanSyncOutcome } from './studyPlanSyncOutcome'

function result(overrides: Partial<SyncResult>): SyncResult {
    return {
        id: 1,
        sync_type: 4,
        inserted_count: 0,
        updated_count: 0,
        inactivated_count: 0,
        skipped_count: 0,
        status: 'success',
        error_message: null,
        created_at: '2026-12-12T08:00:00Z',
        created_by: 'admin',
        updated_at: '2026-12-12T08:00:00Z',
        updated_by: 'admin',
        ...overrides,
    }
}

describe('getStudyPlanSyncOutcome', () => {
    it('reports the regenerated students', () => {
        const outcome = getStudyPlanSyncOutcome(result({ updated_count: 120 }))

        expect(outcome.notice).toEqual({
            type: 'success',
            message: 'Sync แผนการเรียนสำเร็จ · อัปเดตข้อมูลนิสิต 120 คน',
        })
        expect(outcome.record.status).toBe('success')
        expect(outcome.record.updated).toBe(120)
    })

    it('says the plan was already up to date when nobody was updated', () => {
        const outcome = getStudyPlanSyncOutcome(result({
            error_message: 'แผนการเรียน: แผนปกติ\nไม่ต้องอัปเดตข้อมูลนิสิต',
        }))

        expect(outcome.notice.type).toBe('success')
        expect(outcome.notice.message).toContain('เป็นปัจจุบันแล้ว')
        expect(outcome.record.resultMessage).toContain('แผนปกติ')
    })

    it('says the plan was updated when it changed but has no students', () => {
        const outcome = getStudyPlanSyncOutcome(result({ plan_changed: true }))

        expect(outcome.notice).toEqual({
            type: 'success',
            message: 'Sync แผนการเรียนสำเร็จ · อัปเดตแผนแล้ว ไม่มีนิสิตในแผนนี้',
        })
    })

    it('warns when some students failed', () => {
        const outcome = getStudyPlanSyncOutcome(result({
            status: 'partial_success',
            updated_count: 10,
            skipped_count: 2,
        }))

        expect(outcome.notice.type).toBe('warning')
        expect(outcome.notice.message).toContain('ไม่สำเร็จ 2 คน')
        expect(outcome.record.status).toBe('partial_success')
    })

    it('reports a failure when every student failed', () => {
        const outcome = getStudyPlanSyncOutcome(result({
            status: 'failed',
            skipped_count: 3,
        }))

        expect(outcome.notice.type).toBe('error')
        expect(outcome.record.status).toBe('failed')
    })
})
