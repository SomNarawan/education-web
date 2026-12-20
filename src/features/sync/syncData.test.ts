import { describe, expect, it } from 'vitest'
import type {
    LatestSyncRecord,
    SyncResult,
    SyncRunResult,
} from '../../types/SyncData'
import {
    getStudyPlanSyncTarget,
    mapLatestSyncsToRecords,
    mapSyncHistoryRow,
} from './syncData'
import {
    createFailedResult,
    getSyncNotice,
    syncStatusDisplay,
} from './syncStatus'

const upToDate = 'ไม่ได้ update เนื่องจากข้อมูลเป็นปัจจุบันแล้ว'

function runResult(overrides: Partial<SyncRunResult>): SyncRunResult {
    return {
        outcome: 'updated',
        updated: [],
        not_updated: [],
        failed: [],
        notes: [],
        ...overrides,
    }
}

function sync(overrides: Partial<SyncResult>): SyncResult {
    return {
        id: 7,
        sync_type: 1,
        sync_type_name: 'คณะ',
        inserted_count: 0,
        updated_count: 0,
        inactivated_count: 0,
        skipped_count: 0,
        status: 'success',
        error_message: null,
        result: runResult({}),
        created_at: '2026-12-12T08:00:00Z',
        created_by: 'admin',
        updated_at: '2026-12-12T08:00:00Z',
        updated_by: 'admin',
        ...overrides,
    }
}

describe('mapLatestSyncsToRecords', () => {
    it('tells an updated sync from one that updated nothing', () => {
        // Both have the API status "success".
        const [faculty, department] = mapLatestSyncsToRecords([
            sync({ result: runResult({ updated: ['เพิ่ม 2 รายการ'] }) }),
            sync({
                sync_type: 2,
                skipped_count: 11,
                result: runResult({
                    outcome: 'up_to_date',
                    not_updated: [`11 รายการ: ${upToDate}`],
                }),
            }),
        ])

        expect(syncStatusDisplay[faculty.status].label).toBe('อัปเดตแล้ว')
        expect(syncStatusDisplay[department.status].label).toBe('ไม่ได้ update')
        expect(syncStatusDisplay[department.status].description).toBe(upToDate)
    })

    it('leaves out the counts a study plan sync does not use', () => {
        const studyPlan = mapLatestSyncsToRecords([
            sync({ sync_type: 4, updated_count: 120, skipped_count: 2 }),
        ])[3]

        expect(studyPlan).toMatchObject({
            inserted: null,
            updated: 120,
            inactivated: null,
            skipped: 2,
        })
    })

    it('shows a type that was never synced as waiting', () => {
        const neverSynced: LatestSyncRecord = {
            id: null,
            sync_type: 1,
            sync_type_name: 'คณะ',
        }
        const records = mapLatestSyncsToRecords([neverSynced])

        expect(records).toHaveLength(4)
        expect(records[0]).toMatchObject({ status: 'waiting', result: null })
    })
})

describe('mapSyncHistoryRow', () => {
    it('keeps when, by whom and what for one run', () => {
        const result = createFailedResult('timeout')

        expect(mapSyncHistoryRow(sync({ result }))).toMatchObject({
            key: 7,
            label: 'คณะ',
            status: 'failed',
            syncedAt: '12/12/2569 15:00 น.',
            syncedBy: 'admin',
            result,
        })
    })
})

describe('getStudyPlanSyncTarget', () => {
    it('reads the curriculum and plan a sync was for', () => {
        expect(
            getStudyPlanSyncTarget(runResult({
                notes: ['หลักสูตร: CUR-2565', 'แผนการเรียน: แผนสหกิจศึกษา'],
            })),
        ).toEqual({ curriculum: 'CUR-2565', studyPlan: 'แผนสหกิจศึกษา' })
    })

    it('has no curriculum for a sync from before it was recorded', () => {
        expect(
            getStudyPlanSyncTarget(runResult({
                notes: ['แผนการเรียน: แผนปกติ'],
            })),
        ).toEqual({ curriculum: null, studyPlan: 'แผนปกติ' })
    })
})

describe('getSyncNotice', () => {
    it('lists what was updated', () => {
        expect(
            getSyncNotice('คณะ', runResult({ updated: ['เพิ่ม 2 รายการ'] })),
        ).toEqual({
            type: 'success',
            title: 'คณะ: อัปเดตข้อมูลแล้ว',
            description: 'อัปเดตแล้ว: เพิ่ม 2 รายการ',
        })
    })

    it('says the data was already current when nothing was updated', () => {
        expect(
            getSyncNotice('คณะ', runResult({
                outcome: 'up_to_date',
                not_updated: [`6 รายการ: ${upToDate}`],
            })),
        ).toEqual({
            type: 'info',
            title: `คณะ: ${upToDate}`,
            description: undefined,
        })
    })

    it('gives the real reason when nothing was updated for another one', () => {
        const reason = '1 รายการ: ไม่ได้ update เนื่องจากพบรหัสซ้ำจากระบบต้นทาง'
        const notice = getSyncNotice('คณะ', runResult({
            outcome: 'not_updated',
            not_updated: [reason],
        }))

        expect(notice.type).toBe('warning')
        expect(notice.title).not.toContain('เป็นปัจจุบัน')
        expect(notice.description).toBe(reason)
    })

    it('separates what failed in a partial update', () => {
        const notice = getSyncNotice('แผนการเรียน', runResult({
            outcome: 'partial',
            updated: ['ข้อมูลนิสิต 10 คน'],
            failed: ['ข้อมูลนิสิต 2 คน'],
        }))

        expect(notice.type).toBe('warning')
        expect(notice.description).toBe(
            'อัปเดตแล้ว: ข้อมูลนิสิต 10 คน · ไม่สำเร็จ: ข้อมูลนิสิต 2 คน',
        )
    })
})
