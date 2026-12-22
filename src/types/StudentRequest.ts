export interface CreateStudentRequest {
    student_code: string
    student_id_card?: string | null
    title_id: number
    first_name_th: string
    last_name_th: string
    first_name_en?: string | null
    last_name_en?: string | null
    phone?: string | null
    email?: string | null

    teacher_id?: string | null
    teacher_full_name?: string | null
    student_status_id: number
    student_sub_status_id?: number | null
    admission_channel_id: number
    high_school_id?: number | null
    curriculum_id: number
    curriculum_code: string
    study_plan_id: number
    study_plan_name_th: string
    is_international: boolean
    system_department_id?: number
    entry_year: number

    guardian_title_id?: number | null
    guardian_first_name_th?: string | null
    guardian_last_name_th?: string | null
    guardian_relationship_id?: number | null
    guardian_phone?: string | null
}

export type UpdateStudentRequest = Partial<CreateStudentRequest>

export interface ListStudentsRequest {
    teacher_id?: string
    department_id?: number
    faculty_id?: number
    student_status_id?: number
    search_text?: string
    search_note_type_id?: number
    search_note?: string
}

export type ResetStudentGradesRequest =
    | { scope: 'all' }
    | {
          scope: 'semester'
          study_year: number
          semester: number
      }
    | {
          scope: 'course'
          course_code: string
          /** C.E. */
          academic_year: number
          semester: number
      }

export interface ResetStudentGradesResponse {
    student_code: string
    scope: 'all' | 'semester' | 'course'
    study_year: number | null
    semester: number | null
    course_code: string | null
    academic_year: number | null
    reset_count: number
}
