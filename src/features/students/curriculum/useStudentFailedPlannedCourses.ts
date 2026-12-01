import { toast } from '../../../config/toast'
import { useEffect, useState } from 'react'
import {
    getStudentEnrollmentStatuses,
    isStudentGradeDataMissingError,
} from '../../../services/studentJsonDataService'
import type {
    CurriculumEnrollmentRecord,
    FailedPlannedCourseRow,
} from '../../../types/CurriculumDetail'
import { logError } from '../../../utils/logger'

function buildRows(
    rows: CurriculumEnrollmentRecord[],
    keyPrefix: string,
): FailedPlannedCourseRow[] {
    return rows.map((row, index) => ({
        ...row,
        key: `${keyPrefix}-${row.course_code || 'course'}-${index}`,
    }))
}

export function useStudentFailedPlannedCourses(studentId: number | null) {
    const [failedRows, setFailedRows] = useState<FailedPlannedCourseRow[]>([])
    const [clearedBacklogRows, setClearedBacklogRows] = useState<
        FailedPlannedCourseRow[]
    >([])
    const [overCurriculumRows, setOverCurriculumRows] = useState<
        FailedPlannedCourseRow[]
    >([])
    const [loading, setLoading] = useState(false)

    useEffect(() => {
        if (!studentId) {
            return
        }

        const loadCourses = async () => {
            try {
                setLoading(true)
                const data = await getStudentEnrollmentStatuses(studentId)
                setFailedRows(buildRows(data.enrollment_not_pass, 'not-pass'))
                setClearedBacklogRows(
                    buildRows(data.enrollment_pass, 'pass'),
                )
                setOverCurriculumRows(
                    buildRows(data.enrollment_over, 'over'),
                )
            } catch (error) {
                if (!isStudentGradeDataMissingError(error)) {
                    logError(error)
                    toast.error('โหลดข้อมูลผลการเรียนไม่สำเร็จ')
                }
                setFailedRows([])
                setClearedBacklogRows([])
                setOverCurriculumRows([])
            } finally {
                setLoading(false)
            }
        }

        loadCourses()
    }, [studentId])

    return {
        failedRows,
        clearedBacklogRows,
        overCurriculumRows,
        loading,
    }
}
