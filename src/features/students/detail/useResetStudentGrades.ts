import { useState } from 'react'
import { toast, toastApiError } from '../../../config/toast'
import {
    getStudentGrades,
    resetStudentGrades,
} from '../../../services/studentService'
import type { StudentGrade } from '../../../types/StudentGrade'
import { logError } from '../../../utils/logger'
import { toResetStudentGradesRequest } from './studentGradeUtils'
import type { ResetStudentGradesSelection } from './studentGradeUtils'

/**
 * State and requests of the grade reset modal. `onReset` runs after a reset
 * so the page can load the student's grades again.
 */
export function useResetStudentGrades(
    studentId: number | undefined,
    onReset: () => void,
) {
    const [open, setOpen] = useState(false)
    const [grades, setGrades] = useState<StudentGrade[]>([])
    const [loadingGrades, setLoadingGrades] = useState(false)
    const [resetting, setResetting] = useState(false)

    const openModal = async () => {
        if (!studentId) {
            toast.error('ไม่พบข้อมูลนิสิต')
            return
        }

        try {
            setLoadingGrades(true)
            // Open with the courses to choose from already loaded.
            setGrades(await getStudentGrades(studentId))
            setOpen(true)
        } catch (error) {
            logError('Unable to load student grades', error)
            toastApiError(error, 'โหลดรายการเกรดไม่สำเร็จ')
        } finally {
            setLoadingGrades(false)
        }
    }

    const closeModal = () => setOpen(false)

    /** Resolves to whether the request succeeded. */
    const resetGrades = async (
        selection: ResetStudentGradesSelection,
    ): Promise<boolean> => {
        if (!studentId) {
            toast.error('ไม่พบข้อมูลนิสิต')
            return false
        }

        try {
            setResetting(true)
            const result = await resetStudentGrades(
                studentId,
                toResetStudentGradesRequest(selection),
            )

            if (result.reset_count > 0) {
                toast.success(
                    `รีเซ็ตผลการเรียนสำเร็จ ${result.reset_count} รายการ`,
                )
            } else {
                toast.warning(
                    selection.scope === 'course'
                        ? 'ไม่พบเกรดของรายวิชาที่เลือก'
                        : 'ไม่พบผลการเรียนในปีและเทอมที่เลือก',
                )
            }

            closeModal()
            onReset()
            return true
        } catch (error) {
            logError('Unable to reset student grades', error)
            toastApiError(error, 'รีเซ็ตผลการเรียนไม่สำเร็จ')
            return false
        } finally {
            setResetting(false)
        }
    }

    return {
        open,
        grades,
        loadingGrades,
        resetting,
        openModal,
        closeModal,
        resetGrades,
    }
}
