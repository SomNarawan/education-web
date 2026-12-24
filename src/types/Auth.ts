export type AppRole = 'admin' | 'teacher' | 'student'

export type ProfileRole = AppRole | 'department_head'

// Roles that have their own tile in ENG Main.
export type PortalLoginRole = Extract<AppRole, 'admin' | 'teacher'>

export interface AuthUser {
    teacherId?: string | null
    studentCode?: string | null
    /** The student's own record id; null for staff and for tokens issued before it existed. */
    studentId?: number | null
    studyPlanId?: number | null
    name?: string
    roles: ProfileRole[]
    departmentId?: number | null
    facultyId?: number | null
}

export interface MeResponse {
    nontri_id: string | null
    name: string | null
    role: ProfileRole[]
    current_role: AppRole | null
    department_id: number | string | null
    faculty_id: number | string | null
    study_plan_id: number | string | null
    student_id: number | null
    iat: number | null
    exp: number | null
}

export interface PortalLoginResponse {
    token: string
    user: Omit<MeResponse, 'study_plan_id' | 'student_id' | 'iat' | 'exp'>
}
