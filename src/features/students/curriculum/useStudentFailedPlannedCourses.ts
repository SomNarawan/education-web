import { toastApiError } from '../../../config/toast'
import { useCallback } from 'react'
import { useAsyncData } from '../../../hooks/useAsyncData'
import {
    getStudentEnrollmentStatuses,
    isStudentGradeDataMissingError,
} from '../../../services/studentJsonDataService'
import type {
    CurriculumEnrollmentRecord,
    FailedPlannedCourseRow,
} from '../../../types/CurriculumDetail'
import { logError } from '../../../utils/logger'

interface FailedPlannedCourses {
    failedRows: FailedPlannedCourseRow[]
    clearedBacklogRows: FailedPlannedCourseRow[]
    overCurriculumRows: FailedPlannedCourseRow[]
}

const noCourses: FailedPlannedCourses = {
    failedRows: [],
    clearedBacklogRows: [],
    overCurriculumRows: [],
}

function buildRows(
    rows: CurriculumEnrollmentRecord[],
    keyPrefix: string,
): FailedPlannedCourseRow[] {
    return rows.map((row, index) => ({
        ...row,
        key: `${keyPrefix}-${row.course_code || 'course'}-${index}`,
    }))
}

function handleLoadError(error: unknown) {
    logError('Unable to load student enrollment statuses', error)
    toastApiError(error, 'โหลดข้อมูลผลการเรียนไม่สำเร็จ')
}

export function useStudentFailedPlannedCourses(studentId: number | null) {
    const fetchCourses = useCallback(async () => {
        if (!studentId) return noCourses

        try {
            const data = await getStudentEnrollmentStatuses(studentId)

            return {
                failedRows: buildRows(data.enrollment_not_pass, 'not-pass'),
                clearedBacklogRows: buildRows(data.enrollment_pass, 'pass'),
                overCurriculumRows: buildRows(data.enrollment_over, 'over'),
            }
        } catch (error) {
            // A student without imported grades simply has no rows yet.
            if (isStudentGradeDataMissingError(error)) return noCourses
            throw error
        }
    }, [studentId])
    const { data, loading } = useAsyncData(fetchCourses, {
        initialData: noCourses,
        enabled: Boolean(studentId),
        onError: handleLoadError,
    })

    return { ...data, loading }
}
