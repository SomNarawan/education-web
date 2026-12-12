import { toast, toastApiError } from '../../config/toast'
import { useCallback, useState } from 'react'
import { useAsyncData } from '../../hooks/useAsyncData'
import {
    getHighSchools,
    updateHighSchoolStatus,
} from '../../services/masterDataService'
import type { HighSchoolListItem } from '../../types/MasterData'
import { logError } from '../../utils/logger'

function handleLoadError(error: unknown) {
    logError('Unable to load high schools', error)
    toastApiError(error, 'โหลดข้อมูลโรงเรียนไม่สำเร็จ')
}

/** The high school list, kept in step with edits made on the page. */
export function useHighSchools() {
    const {
        data: schools,
        setData: setSchools,
        loading,
        reload,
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
                toastApiError(error, 'เปลี่ยนสถานะโรงเรียนไม่สำเร็จ')
            } finally {
                setUpdatingStatusId(null)
            }
        },
        [replaceSchool],
    )

    return {
        schools,
        loading,
        reload,
        updatingStatusId,
        replaceSchool,
        addSchool,
        toggleStatus,
    }
}
