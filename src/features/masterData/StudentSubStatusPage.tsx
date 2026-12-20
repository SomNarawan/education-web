import { useCallback } from 'react'
import { Navigate, useParams } from 'react-router-dom'
import { toastApiError } from '../../config/toast'
import { useAsyncData } from '../../hooks/useAsyncData'
import { getManagedMasterData } from '../../services/masterDataService'
import type { ManagedMasterDataRecord } from '../../types/MasterData'
import { logError } from '../../utils/logger'
import { MasterDataManagementContent } from './MasterDataManagementPage'

const STATUS_LIST_PATH = '/master-data/student-statuses'

function StudentSubStatusContent({ statusId }: { statusId: number }) {
    const fetchStatus = useCallback(
        () => getManagedMasterData('student-statuses', statusId),
        [statusId],
    )
    const { data: status, reload } =
        useAsyncData<ManagedMasterDataRecord | null>(fetchStatus, {
            initialData: null,
            onError: (error) => {
                logError('Unable to load the main student status', error)
                toastApiError(error, 'โหลดข้อมูลสถานภาพนิสิตไม่สำเร็จ')
            },
        })

    return (
        <MasterDataManagementContent
            resource="student-sub-statuses"
            parent={{
                key: 'student_status_id',
                id: statusId,
                name: status ? String(status.status_name) : null,
                listPath: STATUS_LIST_PATH,
                reload,
            }}
        />
    )
}

/** The sub statuses of one main student status. */
export default function StudentSubStatusPage() {
    const statusId = Number(useParams().statusId)

    if (!Number.isInteger(statusId) || statusId < 1) {
        return <Navigate to={STATUS_LIST_PATH} replace />
    }

    return <StudentSubStatusContent key={statusId} statusId={statusId} />
}
