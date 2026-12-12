import { toastApiError } from '../../../config/toast'
import { useCallback } from 'react'
import { useAsyncData } from '../../../hooks/useAsyncData'
import { getCurriculumCategories } from '../../../services/masterDataService'
import {
    getStudentEnrollment,
    isStudentGradeDataMissingError,
} from '../../../services/studentJsonDataService'
import type {
    CurriculumCategory,
    CurriculumCourse,
    CurriculumCourseRow,
    CurriculumEnrollmentRecord,
} from '../../../types/CurriculumDetail'
import { logError } from '../../../utils/logger'

function normalizeCurriculumCourse(
    course: CurriculumCourse,
): CurriculumEnrollmentRecord[] {
    const courseData = {
        course_name: course.course_name,
        course_category: course.course_category,
        course_sub_category: course.course_sub_category,
        curriculum_division: course.curriculum_division,
        course_group: course.course_group,
        course_requirement: course.course_requirement,
        enrollment_type: course.enrollment_type,
        credit: course.credit,
    }

    if (course.enrollments.length === 0) {
        return [
            {
                ...courseData,
                study_year: course.plan_study_year ?? 0,
                semester: course.plan_semester ?? '-',
                semester_order: course.plan_semester_order,
                study_period: course.plan_study_period,
                course_code: course.course_code,
                grade_letter: null,
                grade_point: null,
            },
        ]
    }

    return course.enrollments.map((enrollment) => ({
        ...courseData,
        study_year: enrollment.study_year,
        semester: enrollment.semester,
        semester_order: enrollment.semester_order,
        study_period: enrollment.actual_study_period,
        course_code: enrollment.actual_course_code ?? course.course_code,
        grade_letter: enrollment.grade_letter,
        grade_point: enrollment.grade_point,
    }))
}

function normalizeEnrollment(
    enrollment:
        | CurriculumEnrollmentRecord[]
        | { planned_courses: CurriculumCourse[]; unplanned_courses: CurriculumCourse[] },
): CurriculumEnrollmentRecord[] {
    if (Array.isArray(enrollment)) {
        return enrollment
    }

    return [
        ...enrollment.planned_courses,
        ...enrollment.unplanned_courses,
    ].flatMap(normalizeCurriculumCourse)
}

function handleCategoriesError(error: unknown) {
    logError('Unable to load curriculum categories', error)
    toastApiError(error, 'โหลดหมวดหมู่หลักสูตรไม่สำเร็จ')
}

function handleCoursesError(error: unknown) {
    logError('Unable to load student enrollment', error)
    toastApiError(error, 'โหลดข้อมูลผลการเรียนไม่สำเร็จ')
}

function buildRows(
    rows: CurriculumEnrollmentRecord[],
): CurriculumCourseRow[] {
    return rows.map((row, index) => ({
        ...row,
        key: `${row.course_code || 'course'}-${index}`,
    }))
}

export function useStudentCurriculumDetail(
    studentId: number | null,
    studyPlanId: number,
) {
    const fetchCategories = useCallback(
        () => getCurriculumCategories(studyPlanId),
        [studyPlanId],
    )
    const { data: categories, loading: loadingCategories } = useAsyncData<
        CurriculumCategory[]
    >(fetchCategories, {
        initialData: [],
        enabled: studyPlanId > 0,
        onError: handleCategoriesError,
    })

    const fetchCourses = useCallback(async () => {
        if (!studentId) return []

        try {
            const data = await getStudentEnrollment(studentId)
            return buildRows(normalizeEnrollment(data.enrollment))
        } catch (error) {
            // A student without imported grades simply has no rows yet.
            if (isStudentGradeDataMissingError(error)) return []
            throw error
        }
    }, [studentId])
    const { data: rows, loading: loadingCourses } = useAsyncData<
        CurriculumCourseRow[]
    >(fetchCourses, {
        initialData: [],
        enabled: Boolean(studentId),
        onError: handleCoursesError,
    })

    return {
        categories,
        rows,
        loadingCategories,
        loadingCourses,
    }
}
