import { Form } from 'antd'
import { toast, toastApiError } from '../../config/toast'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { flushSync } from 'react-dom'
import { appMode } from '../../config/appMode'
import { useAsyncData } from '../../hooks/useAsyncData'
import { useCurrentStudent } from '../../hooks/useCurrentStudent'
import {
    createGradeCalculation,
    getLatestGradeCalculation,
} from '../../services/gradeCalculationService'
import {
    getStudentAcademicOverview,
    getStudentUnattemptedCourses,
} from '../../services/studentAcademicOverviewService'
import {
    getStudentGraphs,
    isStudentGradeDataMissingError,
} from '../../services/studentJsonDataService'
import {
    getStudentDetail,
    getStudyingStudents,
} from '../../services/studentService'
import type { StudentAcademicOverview } from '../../types/StudentAcademicOverview'
import type { StudentGraphData } from '../../types/StudentJsonData'
import type {
    GradeCalculationFormValues,
    GradeCalculationResult,
    PredictionCourse,
    StudentOption,
} from './gradeCalculator.types'
import {
    buildGradeCalculationRequest,
    buildPredictionCourses,
    calculateGradePrediction,
    formatTerm,
    getDefaultCourseIds,
    getSelectedCourses,
    restoreGradePrediction,
    updateOtherCourseSelection,
} from './gradeCalculatorUtils'
import { logError } from '../../utils/logger'

interface GradeCalculatorData {
    overview: StudentAcademicOverview
    courses: PredictionCourse[]
    missingSections: string[]
}

/** What the user chose and calculated from one loaded set of courses. */
interface PredictionState {
    data: GradeCalculatorData | null
    courseIds: string[]
    result: GradeCalculationResult | null
    saved: boolean
}

const noStudents: StudentOption[] = []

async function loadStudentOptions(
    isStudent: boolean,
    studentId: number | null,
    studentCode: string,
): Promise<StudentOption[]> {
    const student =
        isStudent && studentId ? await getStudentDetail(studentId) : null
    const students = isStudent ? (student ? [student] : []) : await getStudyingStudents()

    return students.map((item) => ({
        id: item.id,
        studentCode: item.student_code ?? (isStudent ? studentCode : '-'),
        fullName: item.full_name_th,
    }))
}

async function loadCourseGroupPerformance(
    studentId: number,
): Promise<StudentGraphData['by_group']> {
    try {
        const data = await getStudentGraphs(studentId)
        return data.by_group
    } catch (error) {
        if (isStudentGradeDataMissingError(error)) return {}
        throw error
    }
}

async function loadCalculatorData(
    studentId: number,
): Promise<GradeCalculatorData> {
    const [overview, unattempted, performanceByGroup] = await Promise.all([
        getStudentAcademicOverview(studentId),
        getStudentUnattemptedCourses(studentId),
        loadCourseGroupPerformance(studentId),
    ])

    return {
        overview,
        courses: buildPredictionCourses(overview, unattempted, performanceByGroup),
        missingSections: [
            ...overview.missing_sections,
            ...unattempted.missing_sections,
        ],
    }
}

export function useGradeCalculator() {
    const { currentRole, studentCode, studentId } = useCurrentStudent()
    const isStudent = appMode === 'student' || currentRole === 'student'
    const [chosenStudentId, setChosenStudentId] = useState<number | null>(null)
    const [prediction, setPrediction] = useState<PredictionState | null>(null)
    const [savingCalculation, setSavingCalculation] = useState(false)
    const [loadingLatestCalculation, setLoadingLatestCalculation] = useState(false)
    const [resultOpen, setResultOpen] = useState(false)
    const [gradeForm] = Form.useForm<GradeCalculationFormValues>()

    const fetchStudents = useCallback(
        () => loadStudentOptions(isStudent, studentId, studentCode),
        [isStudent, studentId, studentCode],
    )
    const {
        data: studentOptions,
        loading: loadingStudents,
        reload: reloadStudents,
    } = useAsyncData(fetchStudents, {
        initialData: noStudents,
        onError: (error) => {
            logError('Unable to load grade calculator students', error)
            toastApiError(error, 'โหลดรายชื่อนิสิตไม่สำเร็จ')
        },
    })
    // The first student until one is chosen, or when the chosen one is gone.
    const selectedStudent =
        studentOptions.find(({ id }) => id === chosenStudentId) ??
        studentOptions[0]
    const selectedStudentId = selectedStudent?.id ?? null

    const fetchCalculatorData = useCallback(
        async () =>
            selectedStudentId ? loadCalculatorData(selectedStudentId) : null,
        [selectedStudentId],
    )
    const {
        data,
        loading: loadingOverview,
        reload: reloadOverview,
    } = useAsyncData<GradeCalculatorData | null>(fetchCalculatorData, {
        initialData: null,
        enabled: selectedStudentId !== null,
        onError: (error) => {
            logError('Unable to load grade calculator data', error)
            toastApiError(error, 'โหลดข้อมูลผลการเรียนไม่สำเร็จ')
        },
    })

    // Newly loaded courses start from an empty grade form.
    useEffect(() => {
        if (data) gradeForm.resetFields()
    }, [data, gradeForm])

    const predictionCourses = data?.courses ?? []
    const defaultPrediction = useMemo<PredictionState>(
        () => ({
            data,
            courseIds: getDefaultCourseIds(data?.courses ?? []),
            result: null,
            saved: false,
        }),
        [data],
    )
    // A prediction made from other data (another student, before a refresh)
    // no longer applies.
    const currentPrediction =
        prediction?.data === data ? prediction : defaultPrediction
    const {
        courseIds: selectedCourseIds,
        result: calculationResult,
        saved: calculationSaved,
    } = currentPrediction
    const selectedCourses = useMemo(
        () => getSelectedCourses(data?.courses ?? [], selectedCourseIds),
        [data, selectedCourseIds],
    )
    const overview = data?.overview ?? null
    const currentGpax = overview?.gpax ?? 0
    const predictionTerm = overview?.next_term ?? null
    const predictedTermLabel = predictionTerm
        ? formatTerm(predictionTerm.year, predictionTerm.semester)
        : 'ภาคการศึกษาถัดไป'
    const otherCourseIds = selectedCourses
        .filter(({ source }) => source === 'other')
        .map(({ id }) => id)

    const clearCalculation = () => {
        setPrediction({ ...currentPrediction, result: null, saved: false })
    }

    // A result only holds for the courses it was calculated from.
    const selectCourses = (courseIds: string[]) => {
        setPrediction({ data, courseIds, result: null, saved: false })
    }

    const resetPrediction = () => {
        setPrediction(null)
        gradeForm.resetFields()
    }

    const toggleCourse = (courseId: string, checked: boolean) => {
        selectCourses(
            checked
                ? [...new Set([...selectedCourseIds, courseId])]
                : selectedCourseIds.filter((id) => id !== courseId),
        )
    }

    const changeOtherCourses = (courseIds: string[]) => {
        const availableOtherIds = new Set(
            predictionCourses
                .filter(({ source }) => source === 'other')
                .map(({ id }) => id),
        )
        selectCourses(
            updateOtherCourseSelection(
                selectedCourseIds,
                courseIds,
                availableOtherIds,
            ),
        )
    }

    const loadLatestCalculation = async () => {
        if (!selectedStudentId || predictionCourses.length === 0) return

        try {
            setLoadingLatestCalculation(true)
            const latest = await getLatestGradeCalculation({
                student_id: selectedStudentId,
            })

            if (!latest) {
                toast.warning('ยังไม่มีประวัติการคำนวณผลการเรียน')
                return
            }

            const restored = restoreGradePrediction(latest.courses, predictionCourses)

            if (restored.courseIds.length === 0) {
                toast.warning('ไม่พบรายวิชาจากการคำนวณล่าสุดในข้อมูลรายวิชาปัจจุบัน')
                return
            }

            gradeForm.resetFields()
            // Mount new Form.Item fields before assigning grades (preserve=false).
            flushSync(() => selectCourses(restored.courseIds))
            gradeForm.setFieldsValue({ grades: restored.grades })

            if (restored.unavailableCourseCount > 0) {
                toast.warning(
                    `ดึงข้อมูลล่าสุดแล้ว แต่ข้าม ${restored.unavailableCourseCount} วิชาที่ไม่มีในข้อมูลปัจจุบัน`,
                )
                return
            }

            toast.success('ดึงข้อมูลการคำนวณล่าสุดแล้ว สามารถแก้ไขและคำนวณใหม่ได้')
        } catch (error) {
            logError('Unable to load latest grade calculation', error)
            toastApiError(error, 'ดึงข้อมูลการคำนวณล่าสุดไม่สำเร็จ')
        } finally {
            setLoadingLatestCalculation(false)
        }
    }

    const calculate = async () => {
        if (selectedCourses.length === 0) {
            toast.warning('กรุณาเลือกอย่างน้อย 1 รายวิชา')
            return
        }

        let values: GradeCalculationFormValues
        try {
            values = await gradeForm.validateFields(
                selectedCourses.map(({ id }) => ['grades', id]),
            )
        } catch {
            return
        }

        const result = calculateGradePrediction(
            selectedCourses,
            values.grades ?? {},
            currentGpax,
            overview?.cumulative_credits ?? 0,
        )

        if (!result) {
            toast.warning('รายวิชาที่เลือกไม่มีหน่วยกิตสำหรับคำนวณ')
            return
        }

        setPrediction({ ...currentPrediction, result, saved: false })

        if (!isStudent || !predictionTerm) {
            setResultOpen(true)
            return
        }

        try {
            setSavingCalculation(true)
            const request = buildGradeCalculationRequest(
                result,
                predictionTerm,
            )
            await createGradeCalculation(request)
            setPrediction((current) =>
                current?.result === result ? { ...current, saved: true } : current,
            )
        } catch (error) {
            logError('Unable to save grade calculation', error)
            toastApiError(error, 'คำนวณสำเร็จ แต่บันทึกประวัติไม่สำเร็จ')
        } finally {
            setSavingCalculation(false)
            setResultOpen(true)
        }
    }

    const reload = () => {
        reloadStudents()
        reloadOverview()
    }

    return {
        isStudent,
        studentOptions,
        selectedStudentId,
        selectedStudent,
        overview,
        predictionCourses,
        selectedCourses,
        selectedCourseIds,
        otherCourseIds,
        predictionTerm,
        predictedTermLabel,
        currentGpax,
        hasMissingSections: (data?.missingSections.length ?? 0) > 0,
        loadingStudents,
        reload,
        loadingOverview,
        loadingLatestCalculation,
        savingCalculation,
        gradeForm,
        calculationResult,
        calculationSaved,
        resultOpen,
        canLoadLatest:
            Boolean(selectedStudentId) && !loadingOverview && predictionCourses.length > 0,
        selectStudent: setChosenStudentId,
        resetPrediction,
        toggleCourse,
        changeOtherCourses,
        loadLatestCalculation,
        calculate,
        clearCalculation,
        closeResult: () => setResultOpen(false),
    }
}
