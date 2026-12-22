import type { ListOfValue } from './ListOfValue'
import type { Curriculum } from './MasterData'

export interface StudentSubStatusOption extends ListOfValue {
    /** The main status it belongs to. */
    student_status_id: number
}

export interface StudentCreateFormOptions {
    titles: ListOfValue[]
    curriculums: Curriculum[]
    system_departments: ListOfValue[]
    student_statuses: ListOfValue[]
    student_sub_statuses: StudentSubStatusOption[]
    admission_channels: ListOfValue[]
    high_schools: ListOfValue[]
    guardian_relationships: ListOfValue[]
}
