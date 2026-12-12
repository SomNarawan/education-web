import { toastApiError } from '../../../config/toast'
import { useCallback } from 'react'
import { useAsyncData } from '../../../hooks/useAsyncData'
import {
    getStudentGraphs,
    isStudentGradeDataMissingError,
} from '../../../services/studentJsonDataService'
import type { CourseGroupDataset } from '../../../types/StudentCourseGroupPerformance'
import type {
    SemesterCreditStatus,
    SemesterCreditStatusRecord,
    StudentSemesterPerformance,
    StudentSemesterPerformanceRow,
} from '../../../types/StudentSemesterPerformance'
import { logError } from '../../../utils/logger'

const creditStatusLabels: Record<string, string> = {
    credit_study: 'หน่วยกิตที่เรียน',
    credit_over: 'หน่วยกิตที่เรียนเกิน',
}

const semesterOrder: Record<string, number> = {
    ภาคฤดูร้อน: 0,
    ภาคต้น: 1,
    ภาคปลาย: 2,
}

function buildSemesterRows(
    rows: StudentSemesterPerformance[],
): StudentSemesterPerformanceRow[] {
    return [...rows]
        .sort((first, second) => {
            if (first.semester_year_be !== second.semester_year_be) {
                return first.semester_year_be - second.semester_year_be
            }

            return (
                (semesterOrder[first.semester] ?? 99) -
                (semesterOrder[second.semester] ?? 99)
            )
        })
        .map((row, index) => ({
            ...row,
            key: `${row.semester_year_be}-${row.semester}-${index}`,
        }))
}

function buildCreditStatuses(
    rows: SemesterCreditStatusRecord[],
): SemesterCreditStatus[] {
    return rows.map((row) => ({
        label: creditStatusLabels[row.type] ?? row.type,
        value: row.credits_study,
        total: row.credits_all,
        gpa: row.gpa,
    }))
}

interface StudentPerformance {
    creditStatuses: SemesterCreditStatus[]
    semesterRows: StudentSemesterPerformanceRow[]
    courseGroupDatasets: CourseGroupDataset[]
}

const noPerformance: StudentPerformance = {
    creditStatuses: [],
    semesterRows: [],
    courseGroupDatasets: [],
}

function handleLoadError(error: unknown) {
    logError('Unable to load student performance', error)
    toastApiError(error, 'โหลดรายงานผลการเรียนไม่สำเร็จ')
}

export function useStudentPerformance(studentId: number | null) {
    const fetchPerformance = useCallback(async (): Promise<StudentPerformance> => {
        if (!studentId) return noPerformance

        try {
            const data = await getStudentGraphs(studentId)

            return {
                creditStatuses: buildCreditStatuses(data.by_credit),
                semesterRows: buildSemesterRows(data.by_semester),
                courseGroupDatasets: Object.entries(data.by_group)
                    .filter(([, records]) => records.length > 0)
                    .map(([group, records]) => ({
                        id: group,
                        rows: records.map((record, index) => ({
                            ...record,
                            key: `${group}-${index}`,
                        })),
                    })),
            }
        } catch (error) {
            // A student without imported grades simply has no report yet.
            if (isStudentGradeDataMissingError(error)) return noPerformance
            throw error
        }
    }, [studentId])
    const { data, loading, reload } = useAsyncData(fetchPerformance, {
        initialData: noPerformance,
        enabled: Boolean(studentId),
        onError: handleLoadError,
    })

    return { ...data, loading, reload }
}
