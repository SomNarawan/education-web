import type { DataNode } from 'antd/es/tree'
import type { CurriculumCourseRow } from '../../../types/CurriculumDetail'

export interface StudentCurriculumDetailSectionProps {
    studentId: number | null
    studyPlanId: number
}

export interface CourseTableProps {
    rows: CurriculumCourseRow[]
    loading: boolean
}

export interface CurriculumTreeData {
    nodes: DataNode[]
    rowKeysByNode: Map<number, Set<string>>
    pathByNode: Map<number, string[]>
    defaultNodeId?: number
}

export interface TreeSelection {
    studentId: number | null
    categoryId: number
}
