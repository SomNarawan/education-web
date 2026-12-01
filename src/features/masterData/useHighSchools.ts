import { toast } from '../../config/toast'
import { useCallback, useState } from 'react'
import { useAsyncData } from '../../hooks/useAsyncData'
import {
    getHighSchools,
    updateHighSchoolStatus,
} from '../../services/masterDataService'
import type { HighSchoolListItem } from '../../types/MasterData'
import { getApiErrorBody } from '../../utils/apiError'
import { logError } from '../../utils/logger'

function handleLoadError(error: unknown) {
    logError('Unable to load high schools', error)
    toast.error('ไม่สามารถโหลดข้อมูลโรงเรียนได้')
}

/** The high school list, kept in step with edits made on the page. */
export function useHighSchools() {
    const {
        data: schools,
        setData: setSchools,
        loading,
    } = useAsyncData<HighSchoolListItem[]>(getHighSchools, {
        initialData: [],
        onError: handleLoadError,
    })
    const [updatingStatusId, setUpdatingStatusId] = useState<number | null>(
        null,
    )

    const replaceSchool = useCallback(
        (updatedSchool: HighSchoolListItem) => {
            setSchools((current) =>
                current.map((school) =>
                    school.id === updatedSchool.id ? updatedSchool : school,
                ),
            )
        },
        [setSchools],
    )

    const addSchool = useCallback(
        (createdSchool: HighSchoolListItem) => {
            setSchools((current) => [...current, createdSchool])
        },
        [setSchools],
    )

    const toggleStatus = useCallback(
        async (school: HighSchoolListItem) => {
            const nextStatus =
                school.status === 'active' ? 'inactive' : 'active'
            setUpdatingStatusId(school.id)

            try {
                replaceSchool(
                    await updateHighSchoolStatus(school.id, nextStatus),
                )
                toast.success(
                    `${nextStatus === 'active' ? 'เปิด' : 'ปิด'}ใช้งานโรงเรียนเรียบร้อยแล้ว`,
                )
            } catch (error) {
                logError('Unable to update high school status', error)
                toast.error(
                    getApiErrorBody(error)?.message ??
                        'ไม่สามารถเปลี่ยนสถานะโรงเรียนได้',
                )
            } finally {
                setUpdatingStatusId(null)
            }
        },
        [replaceSchool],
    )

    return {
        schools,
        loading,
        updatingStatusId,
        replaceSchool,
        addSchool,
        toggleStatus,
    }
}
