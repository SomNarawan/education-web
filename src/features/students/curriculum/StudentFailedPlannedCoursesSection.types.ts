import type { FailedPlannedCourseRow } from '../../../types/CurriculumDetail'

export interface StudentFailedPlannedCoursesSectionProps {
    studentId: number | null
}

export interface CourseResultTableProps {
    title: string
    courseNameTitle: string
    rows: FailedPlannedCourseRow[]
    loading: boolean
}
