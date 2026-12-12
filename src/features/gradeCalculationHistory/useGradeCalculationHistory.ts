import { useCallback, useRef, useState } from 'react'
import { appMode } from '../../config/appMode'
import { toastApiError } from '../../config/toast'
import { useAuth } from '../../hooks/useAuth'
import { getGradeCalculations } from '../../services/gradeCalculationService'
import type { GradeCalculation } from '../../types/GradeCalculation'
import { logError } from '../../utils/logger'

/**
 * One page of a student's saved grade calculations. The page calls `load`
 * before opening the history modal, so the modal opens with its rows.
 */
export function useGradeCalculationHistory(studentId: number | null) {
    const { currentRole } = useAuth()
    const isStudent = appMode === 'student' || currentRole === 'student'
    const [calculations, setCalculations] = useState<GradeCalculation[]>([])
    const [loading, setLoading] = useState(false)
    const [page, setPage] = useState(1)
    const [pageSize, setPageSize] = useState(20)
    const [total, setTotal] = useState(0)
    const requestRef = useRef(0)

    /** Resolves to whether the page loaded; a newer request wins. */
    const load = useCallback(
        async (nextPage: number, nextPageSize: number) => {
            if (!isStudent && !studentId) return false

            const request = ++requestRef.current
            setPage(nextPage)
            setPageSize(nextPageSize)
            setLoading(true)

            try {
                const data = await getGradeCalculations({
                    student_id: isStudent ? undefined : (studentId ?? undefined),
                    page: nextPage,
                    per_page: nextPageSize,
                })

                if (request !== requestRef.current) return false

                setCalculations(data.items)
                setTotal(data.pagination.total)
                return true
            } catch (error) {
                if (request !== requestRef.current) return false

                logError('Unable to load grade calculation history', error)
                setCalculations([])
                setTotal(0)
                toastApiError(error, 'โหลดประวัติการคำนวณผลการเรียนไม่สำเร็จ')
                return false
            } finally {
                if (request === requestRef.current) setLoading(false)
            }
        },
        [isStudent, studentId],
    )

    return { calculations, loading, page, pageSize, total, load }
}

export type GradeCalculationHistoryState = ReturnType<
    typeof useGradeCalculationHistory
>
