import type { StudentSubStatusOption } from '../types/StudentCreateFormOptions'
import type { StudentDetailResponse } from '../types/StudentDetailResponse'

type StudentStatusFields = Pick<
    StudentDetailResponse,
    | 'student_status_id'
    | 'student_status_name'
    | 'student_sub_status_id'
    | 'student_sub_status_name'
>

/**
 * The sub statuses to choose from under a main status; empty when it has none.
 * The student's own one stays in the list after an admin disables it.
 */
export function getSubStatusOptions(
    subStatuses: StudentSubStatusOption[] | undefined,
    statusId: number | undefined,
    student: StudentStatusFields | null,
): StudentSubStatusOption[] {
    const options = (subStatuses ?? []).filter(
        (item) => item.student_status_id === statusId,
    )

    if (
        !student?.student_sub_status_id ||
        !student.student_sub_status_name ||
        student.student_status_id !== statusId ||
        options.some((item) => item.id === student.student_sub_status_id)
    ) {
        return options
    }

    return [
        {
            id: student.student_sub_status_id,
            name_th: student.student_sub_status_name,
            name_en: null,
            student_status_id: student.student_status_id,
        },
        ...options,
    ]
}

/** e.g. "พ้นสภาพนิสิต (ลาออก)". */
export function formatStudentStatus(
    student: StudentStatusFields,
): string | null {
    if (!student.student_status_name || !student.student_sub_status_name) {
        return student.student_status_name
    }

    return `${student.student_status_name} (${student.student_sub_status_name})`
}
