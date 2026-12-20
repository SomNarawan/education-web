import dayjs, { type Dayjs } from 'dayjs'
import type { ListOfValue } from '../../../types/ListOfValue'
import type { StudentDetailResponse } from '../../../types/StudentDetailResponse'
import type { StudentFormValues } from '../../../types/StudentFormValues'
import { toChristianYear } from '../../../utils/academicYear'

/** The form's own values: the entry year is picked as a Buddhist-era date. */
export interface StudentFormFieldValues
    extends Omit<StudentFormValues, 'entry_year' | 'is_international'> {
    entry_year: Dayjs
}

export const phoneRules = [
    {
        pattern: /^0[0-9]{9}$/,
        transform: (value: string | null | undefined) => value?.trim(),
        message: 'กรุณากรอกเบอร์โทรเป็นตัวเลข 10 หลัก ขึ้นต้นด้วย 0',
    },
]

// Students may save a 9-digit landline on their own profile page, so editing
// must accept one too.
export const editPhoneRules = [
    {
        ...phoneRules[0],
        pattern: /^0[0-9]{8,9}$/,
        message: 'กรุณากรอกเบอร์โทรเป็นตัวเลข 9-10 หลัก ขึ้นต้นด้วย 0',
    },
]

export function toStudentFormFields(
    student: StudentDetailResponse,
): Partial<StudentFormFieldValues> {
    return {
        student_code: student.student_code ?? undefined,
        student_id_card: student.student_id_card ?? undefined,
        title_id: student.title_id,
        first_name_th: student.first_name_th,
        last_name_th: student.last_name_th,
        first_name_en: student.first_name_en,
        last_name_en: student.last_name_en,
        phone: student.phone,
        email: student.email,
        system_department_id: student.system_department_id ?? undefined,
        curriculum_id: student.curriculum_id,
        study_plan_id: student.study_plan_id,
        entry_year: dayjs().year(student.entry_year_be),
        teacher_id: student.teacher_id,
        admission_channel_id: student.admission_channel_id,
        high_school_id: student.high_school_id,
        guardian_title_id: student.guardian_title_id,
        guardian_first_name_th: student.guardian_first_name_th,
        guardian_last_name_th: student.guardian_last_name_th,
        guardian_relationship_id: student.guardian_relationship_id,
        guardian_phone: student.guardian_phone,
        student_status_id: student.student_status_id,
        student_sub_status_id: student.student_sub_status_id,
    }
}

interface SelectedNames {
    curriculum: { name_th: string; is_international: boolean }
    studyPlan: { name_th: string }
    teachers: ListOfValue<string>[]
}

/** Trims the text fields and adds the names the API stores alongside ids. */
export function toStudentPayload(
    values: StudentFormFieldValues,
    { curriculum, studyPlan, teachers }: SelectedNames,
): StudentFormValues {
    return {
        ...values,
        student_code: values.student_code.trim(),
        first_name_en: values.first_name_en?.trim() || null,
        last_name_en: values.last_name_en?.trim() || null,
        phone: values.phone?.trim() || null,
        email: values.email?.trim() || null,
        high_school_id: values.high_school_id ?? null,
        guardian_title_id: values.guardian_title_id ?? null,
        guardian_first_name_th: values.guardian_first_name_th?.trim() || null,
        guardian_last_name_th: values.guardian_last_name_th?.trim() || null,
        guardian_relationship_id: values.guardian_relationship_id ?? null,
        guardian_phone: values.guardian_phone?.trim() || null,
        // The field only exists when the status has sub statuses.
        student_sub_status_id: values.student_sub_status_id ?? null,
        curriculum_code: curriculum.name_th,
        is_international: curriculum.is_international,
        system_department_id: values.system_department_id,
        study_plan_name_th: studyPlan.name_th,
        entry_year: toChristianYear(values.entry_year.year()),
        teacher_id: values.teacher_id ?? null,
        teacher_full_name:
            teachers.find((teacher) => teacher.id === values.teacher_id)
                ?.name_th ?? null,
    }
}
