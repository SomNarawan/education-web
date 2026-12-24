import { describe, expect, it } from 'vitest'
import { admissionChannels, cohortStatusRows } from './cohortStatus'

const cohorts = [
    { entry_year: 2022, students: [
        { status: 'graduated' as const, admission_channel: 'Portfolio' },
        { status: 'studying' as const, admission_channel: 'Portfolio' },
        { status: 'retired' as const, admission_channel: 'โควตา' },
    ] },
    { entry_year: 2023, students: [
        { status: 'studying' as const, admission_channel: 'โควตา' },
        { status: 'other' as const, registry_status: 'leave' as const, admission_channel: null },
        { status: 'other' as const, registry_status: 'unknown' as const, admission_channel: null },
        { status: 'other' as const, admission_channel: null },
    ] },
]

describe('results by cohort', () => {
    it('counts each cohort by registration status', () => {
        expect(cohortStatusRows(cohorts)).toEqual([
            { category: '2565', counts: { studying: 1, graduated: 1, retired: 1, leave: 0, registry_unknown: 0 } },
            { category: '2566', counts: { studying: 1, graduated: 0, retired: 0, leave: 1, registry_unknown: 2 } },
        ])
    })

    it('counts one admission channel and drops cohorts without any student of it', () => {
        expect(cohortStatusRows(cohorts, 'Portfolio')).toEqual([
            { category: '2565', counts: { studying: 1, graduated: 1, retired: 0, leave: 0, registry_unknown: 0 } },
        ])
    })

    it('lists the channels that students actually have', () => {
        // Thai collation: Thai names before Latin ones.
        expect(admissionChannels(cohorts)).toEqual(['โควตา', 'Portfolio'])
    })
})
