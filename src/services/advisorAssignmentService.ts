import api from '../config/axios'
import type {
    AdvisorAssignmentStudent,
    AdvisorUpdateResult,
} from '../types/AdvisorAssignment'
import type { ApiResponse } from '../types/ApiResponse'
import type { StudentListResponse } from '../types/StudentListResponse'

export async function getStudyingStudentsWithoutAdvisor(
    studyPlanId: number,
    studentStatusId: number,
): Promise<AdvisorAssignmentStudent[]> {
    const response = await api.get<ApiResponse<AdvisorAssignmentStudent[]>>(
        '/students/studying/without-advisor',
        {
            params: {
                study_plan_id: studyPlanId,
                student_status_id: studentStatusId,
            },
        },
    )

    return response.data.data
}

export async function getStudyingStudentsBySystemTeacher(
    teacherId: string,
    studyPlanId: number,
    studentStatusId: number,
): Promise<StudentListResponse[]> {
    const response = await api.get<ApiResponse<StudentListResponse[]>>(
        '/students/studying',
        {
            params: {
                teacher_id: teacherId,
                study_plan_id: studyPlanId,
                student_status_id: studentStatusId,
            },
        },
    )

    return response.data.data
}

export async function updateStudentAdvisors(
    studyPlanId: number,
    teacherId: string,
    teacherFullName: string,
    assignStudentIds: number[],
    removeStudentIds: number[],
): Promise<AdvisorUpdateResult> {
    const response = await api.patch<ApiResponse<AdvisorUpdateResult>>(
        '/students/advisor',
        {
            study_plan_id: studyPlanId,
            teacher_id: teacherId,
            teacher_full_name: teacherFullName,
            assign_student_ids: assignStudentIds,
            remove_student_ids: removeStudentIds,
        },
    )

    return response.data.data
}
