import { useCallback, useState } from 'react'
import { toastApiError } from '../../config/toast'
import { useAsyncData } from '../../hooks/useAsyncData'
import { getCurriculums } from '../../services/listOfValueService'
import { getStudyPlans } from '../../services/masterDataService'
import type { Curriculum, StudyPlan } from '../../types/MasterData'
import { logError } from '../../utils/logger'

const noCurriculums: Curriculum[] = []
const noStudyPlans: StudyPlan[] = []

function handleCurriculumsError(error: unknown) {
    logError('Unable to load curriculums for study plan sync', error)
    toastApiError(error, 'โหลดข้อมูลหลักสูตรไม่สำเร็จ')
}

function handleStudyPlansError(error: unknown) {
    logError('Unable to load study plans for study plan sync', error)
    toastApiError(error, 'โหลดข้อมูลแผนการเรียนไม่สำเร็จ')
}

/**
 * The curriculum and study plan picked for a study plan sync. The plans load
 * whenever the curriculum changes.
 */
export function useStudyPlanSyncSelection() {
    const [curriculumId, setCurriculumId] = useState<number | null>(null)
    const [studyPlanId, setStudyPlanId] = useState<number | null>(null)
    const [showErrors, setShowErrors] = useState(false)

    const curriculums = useAsyncData(getCurriculums, {
        initialData: noCurriculums,
        onError: handleCurriculumsError,
    })
    const fetchStudyPlans = useCallback(
        () => getStudyPlans(curriculumId ?? 0),
        [curriculumId],
    )
    const studyPlans = useAsyncData(fetchStudyPlans, {
        initialData: noStudyPlans,
        enabled: curriculumId !== null,
        onError: handleStudyPlansError,
    })

    const changeCurriculum = (id: number | null) => {
        setCurriculumId(id ?? null)
        setStudyPlanId(null)
    }

    /** Returns the picked ids, or null after flagging what is missing. */
    const validate = (): { curriculumId: number; studyPlanId: number } | null => {
        if (curriculumId === null || studyPlanId === null) {
            setShowErrors(true)
            return null
        }

        setShowErrors(false)
        return { curriculumId, studyPlanId }
    }

    return {
        curriculumId,
        studyPlanId,
        curriculums: curriculums.data,
        curriculumsLoading: curriculums.loading,
        studyPlans: studyPlans.data,
        studyPlansLoading: studyPlans.loading,
        curriculumError: showErrors && curriculumId === null,
        studyPlanError: showErrors && studyPlanId === null,
        changeCurriculum,
        changeStudyPlan: (id: number | null) => setStudyPlanId(id ?? null),
        validate,
    }
}
