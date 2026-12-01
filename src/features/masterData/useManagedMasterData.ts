import { toast } from '../../config/toast'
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
import { getApiErrorBody } from '../../utils/apiError'
import { logError } from '../../utils/logger'
import { masterDataDefinitions } from './masterDataConfig'

// A 401 is handled by the Axios interceptor, which ends the session.
export function showRequestError(error: unknown, fallbackMessage: string) {
    toast.error(getApiErrorBody(error)?.message ?? fallbackMessage)
}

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
            showRequestError(
                error,
                `ไม่สามารถโหลดรายการ${definition.itemLabel}ได้`,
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
                    `${nextStatus === 'active' ? 'เปิด' : 'ปิด'}ใช้งาน${definition.itemLabel}เรียบร้อยแล้ว`,
                )
            } catch (error) {
                logError(`Unable to update ${resource} status`, error)
                showRequestError(
                    error,
                    `ไม่สามารถเปลี่ยนสถานะ${definition.itemLabel}ได้`,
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
        updatingStatusId,
        replaceRecord,
        applySavedRecord,
        toggleStatus,
    }
}
