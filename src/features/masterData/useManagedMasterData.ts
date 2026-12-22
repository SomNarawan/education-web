import { toast, toastApiError } from '../../config/toast'
import { useCallback, useState } from 'react'
import { useAsyncData } from '../../hooks/useAsyncData'
import {
    getManagedMasterDataList,
    updateManagedMasterDataStatus,
} from '../../services/masterDataService'
import type {
    ManagedMasterDataRecord,
    ManagedMasterDataResource,
} from '../../types/MasterData'
import { logError } from '../../utils/logger'
import { thaiPhrase } from '../../utils/thaiText'
import { masterDataDefinitions } from './masterDataConfig'

/**
 * The records of one master data resource. Resources marked
 * `refreshAfterMutation` are reloaded after a change instead of patched,
 * because the server reorders or derives fields on save.
 */
export function useManagedMasterData(resource: ManagedMasterDataResource) {
    const definition = masterDataDefinitions[resource]
    const fetchRecords = useCallback(
        () => getManagedMasterDataList(resource),
        [resource],
    )
    const {
        data: records,
        setData: setRecords,
        loading,
        reload,
    } = useAsyncData<ManagedMasterDataRecord[]>(fetchRecords, {
        initialData: [],
        onError: (error) => {
            logError(`Unable to load ${resource}`, error)
            toastApiError(
                error,
                thaiPhrase('โหลดรายการ', definition.itemLabel, 'ไม่สำเร็จ'),
            )
        },
    })
    const [updatingStatusId, setUpdatingStatusId] = useState<number | null>(
        null,
    )

    const replaceRecord = useCallback(
        (updatedRecord: ManagedMasterDataRecord) => {
            setRecords((current) =>
                current.map((record) =>
                    record.id === updatedRecord.id ? updatedRecord : record,
                ),
            )
        },
        [setRecords],
    )

    /** Applies a saved record: patched in, or the list is reloaded. */
    const applySavedRecord = useCallback(
        (savedRecord: ManagedMasterDataRecord, created: boolean) => {
            if (definition.refreshAfterMutation) {
                reload()
            } else if (created) {
                setRecords((current) => [...current, savedRecord])
            } else {
                replaceRecord(savedRecord)
            }
        },
        [definition.refreshAfterMutation, reload, replaceRecord, setRecords],
    )

    const toggleStatus = useCallback(
        async (record: ManagedMasterDataRecord) => {
            const nextStatus =
                record.status === 'active' ? 'inactive' : 'active'
            setUpdatingStatusId(record.id)

            try {
                applySavedRecord(
                    await updateManagedMasterDataStatus(
                        resource,
                        record.id,
                        nextStatus,
                    ),
                    false,
                )
                toast.success(
                    thaiPhrase(
                        nextStatus === 'active' ? 'เปิดใช้งาน' : 'ปิดใช้งาน',
                        definition.itemLabel,
                        'เรียบร้อยแล้ว',
                    ),
                )
            } catch (error) {
                logError(`Unable to update ${resource} status`, error)
                toastApiError(
                    error,
                    thaiPhrase('เปลี่ยนสถานะ', definition.itemLabel, 'ไม่สำเร็จ'),
                )
            } finally {
                setUpdatingStatusId(null)
            }
        },
        [applySavedRecord, definition.itemLabel, resource],
    )

    return {
        records,
        loading,
        reload,
        updatingStatusId,
        replaceRecord,
        applySavedRecord,
        toggleStatus,
    }
}
