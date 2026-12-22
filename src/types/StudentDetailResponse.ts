export interface GuardianPhoneHistory {
    id: number
    student_id: number
    old_phone: string | null
    new_phone: string | null
    updated_by: string
    updated_at: string
}

export interface StudentDetailResponse {
    id: number
    student_code: string | null
    student_id_card: string | null

    title_id: number
    full_name_th: string
    full_name_en: string

    first_name_th: string
    last_name_th: string
    first_name_en: string | null
    last_name_en: string | null

    phone: string | null
    email: string | null

    entry_year: number
    entry_year_be: number
    study_year: number
    study_semester: number
    study_period: string | null

    current_year: number
    current_semester: number

    teacher_id: string | null
    teacher_full_name: string | null

    student_status_id: number
    student_status_name: string | null
    student_sub_status_id: number | null
    student_sub_status_name: string | null

    admission_channel_id: number
    admission_channel_name: string | null

    guardian_title_id: number | null
    guardian_first_name_th: string | null
    guardian_last_name_th: string | null
    guardian_full_name: string
    guardian_relationship_id: number | null
    guardian_relationship_name: string | null
    guardian_phone: string | null
    guardian_phone_histories: GuardianPhoneHistory[]

    high_school_id: number | null
    high_school_name: string | null
    high_school_address: string

    curriculum_id: number
    curriculum_code: string
    is_international: boolean
    study_plan_id: number
    study_plan_name_th: string
    study_plan_name: string | null
    curriculum_plan_name: string | null
    system_department_id: number | null
    department_name: string | null
    faculty_id: number | null
    faculty_name: string | null

    required_credits: number | null
    registered_credits: number | null
    passed_credits: number | null
    not_passed_credits: number | null
    overed_credits: number | null

    gpa: number | null
    gpax: number | null
}
