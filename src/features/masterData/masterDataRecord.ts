import type { ManagedMasterDataRecord } from '../../types/MasterData'

export type MasterDataFormValues = Record<string, string>

/** The record's display name, or `fallback` when it has none. */
export function getRecordLabel(
    record: ManagedMasterDataRecord,
    displayField: string,
    fallback: string,
) {
    const value = record[displayField]
    return typeof value === 'string' && value.trim() ? value : fallback
}
