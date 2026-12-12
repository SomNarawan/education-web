import { toastApiError } from '../../config/toast'
import { useCallback } from 'react'
import { useAsyncData } from '../../hooks/useAsyncData'
import {
    getStudyingStudentsBySystemTeacher,
    getStudyingStudentsWithoutAdvisor,
} from '../../services/advisorAssignmentService'
import {
    getCurriculumPersonnel,
    getCurriculums,
    getStudentStatuses,
} from '../../services/listOfValueService'
import { getStudyPlans } from '../../services/masterDataService'
import type { Curriculum, SelectOption, StudyPlan } from '../../types/MasterData'
import { toListOfValueOptions } from '../../utils/listOfValue'
import { logError } from '../../utils/logger'
import {
    emptyStudentLists,
    getValidStudentIds,
    sortStudents,
    type AdvisorStudentLists,
} from './advisorAssignmentUtils'

function reportError(errorMessage: string) {
    return (error: unknown) => {
        logError(errorMessage, error)
        toastApiError(error, errorMessage)
    }
}

const CURRICULUMS_ERROR = 'โหลดข้อมูลหลักสูตรไม่สำเร็จ'
const STUDY_PLANS_ERROR = 'โหลดข้อมูลแผนการเรียนไม่สำเร็จ'
const TEACHERS_ERROR = 'โหลดข้อมูลอาจารย์ไม่สำเร็จ'

const STUDENT_STATUSES_ERROR = 'โหลดข้อมูลสถานภาพนิสิตไม่สำเร็จ'

const handleCurriculumsError = reportError(CURRICULUMS_ERROR)
const handleStudentStatusesError = reportError(STUDENT_STATUSES_ERROR)
const handleStudyPlansError = reportError(STUDY_PLANS_ERROR)
const handleTeachersError = reportError(TEACHERS_ERROR)
const handleStudentsError = reportError('โหลดรายชื่อนิสิตไม่สำเร็จ')

/** Curriculums, and the study plans and advisors of the chosen curriculum. */
export function useAdvisorAssignmentOptions(curriculumId?: number) {
    const curriculums = useAsyncData<Curriculum[]>(getCurriculums, {
        initialData: [],
        onError: handleCurriculumsError,
    })
    const studentStatuses = useAsyncData(getStudentStatuses, {
        initialData: [],
        onError: handleStudentStatusesError,
    })

    const fetchStudyPlans = useCallback(
        async () => (curriculumId ? getStudyPlans(curriculumId) : []),
        [curriculumId],
    )
    const studyPlans = useAsyncData<StudyPlan[]>(fetchStudyPlans, {
        initialData: [],
        enabled: Boolean(curriculumId),
        onError: handleStudyPlansError,
    })

    const fetchTeachers = useCallback(
        async (): Promise<SelectOption<string>[]> =>
            curriculumId
                ? toListOfValueOptions(
                      await getCurriculumPersonnel(curriculumId),
                  )
                : [],
        [curriculumId],
    )
    const teachers = useAsyncData(fetchTeachers, {
        initialData: [],
        enabled: Boolean(curriculumId),
        onError: handleTeachersError,
    })

    return {
        curriculums: curriculums.data,
        loadingCurriculums: curriculums.loading,
        curriculumsError: curriculums.error ? CURRICULUMS_ERROR : null,
        studentStatuses: studentStatuses.data,
        loadingStudentStatuses: studentStatuses.loading,
        studentStatusesError: studentStatuses.error
            ? STUDENT_STATUSES_ERROR
            : null,
        studyPlans: studyPlans.data,
        loadingStudyPlans: studyPlans.loading,
        studyPlansError: studyPlans.error ? STUDY_PLANS_ERROR : null,
        teacherOptions: teachers.data,
        loadingTeachers: teachers.loading,
        teachersError: teachers.error ? TEACHERS_ERROR : null,
    }
}

/**
 * The students of a study plan with no advisor, and those advised by the
 * chosen teacher. The lists are edited locally until saved.
 */
export function useAdvisorStudentLists(
    studyPlanId?: number,
    teacherId?: string,
    studentStatusId?: number,
) {
    const fetchLists = useCallback(async (): Promise<AdvisorStudentLists> => {
        if (!studyPlanId || !teacherId || !studentStatusId) {
            return emptyStudentLists
        }

        const [unassigned, assigned] = await Promise.all([
            getStudyingStudentsWithoutAdvisor(studyPlanId, studentStatusId),
            getStudyingStudentsBySystemTeacher(
                teacherId,
                studyPlanId,
                studentStatusId,
            ),
        ])

        return {
            unassigned: sortStudents(unassigned),
            assigned: sortStudents(assigned),
            initialAssignedIds: getValidStudentIds(assigned),
        }
    }, [studyPlanId, teacherId, studentStatusId])

    const { data, setData, loading, reload } = useAsyncData(fetchLists, {
        initialData: emptyStudentLists,
        enabled: Boolean(studyPlanId && teacherId && studentStatusId),
        onError: handleStudentsError,
    })

    return { lists: data, setLists: setData, loading, reload }
}
