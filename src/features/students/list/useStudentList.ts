import { message } from 'antd'
import { useCallback, useEffect, useState } from 'react'
import { useLatestRequest } from '../../../hooks/useLatestRequest'
import { getStudents } from '../../../services/studentService'
import type { StudentListResponse } from '../../../types/StudentListResponse'
import type { StudentGroup } from '../../../types/StudentRoute'
import { DEFAULT_STUDENT_STATUS } from './studentList.constants'

export interface StudentListQuery {
    noteTypeId?: number
    noteText?: string
    searchText?: string
    studentStatusId?: number | null
    departmentId?: number
}

interface UseStudentListOptions {
    studentGroup: StudentGroup
    isTeacher: boolean
    teacherId?: string
    departmentId?: number
    facultyId?: number
    /** Load the default list on mount; pages that require a search first skip it. */
    loadOnMount: boolean
}

export function useStudentList({
    studentGroup,
    isTeacher,
    teacherId,
    departmentId: authDepartmentId,
    facultyId: authFacultyId,
    loadOnMount,
}: UseStudentListOptions) {
    const [students, setStudents] = useState<StudentListResponse[]>([])
    const [loading, setLoading] = useState(false)
    const startRequest = useLatestRequest()

    const loadStudents = useCallback(
        async ({
            noteTypeId,
            noteText,
            searchText,
            studentStatusId,
            departmentId: selectedDepartmentId,
        }: StudentListQuery = {}) => {
            const isLatest = startRequest()

            try {
                setLoading(true)

                // The list scope comes from the route group and the signed-in
                // user, never from user input (except an admin's department).
                const teacherIdForSearch =
                    studentGroup === 'advisor' ? teacherId : undefined
                const departmentId =
                    studentGroup === 'department'
                        ? isTeacher
                            ? authDepartmentId
                            : selectedDepartmentId
                        : undefined
                const facultyId =
                    studentGroup === 'faculty' ? authFacultyId : undefined

                if (
                    (studentGroup === 'advisor' && !teacherIdForSearch) ||
                    (studentGroup === 'department' &&
                        isTeacher &&
                        !departmentId) ||
                    (studentGroup === 'faculty' && !facultyId)
                ) {
                    setStudents([])

                    if (studentGroup === 'advisor') {
                        message.warning(
                            'ไม่พบรหัสอาจารย์จากข้อมูลผู้ใช้ จึงไม่สามารถค้นหารายชื่อนิสิตที่ปรึกษาได้',
                        )
                    }

                    return
                }

                const data = await getStudents({
                    teacher_id: teacherIdForSearch,
                    department_id: departmentId,
                    faculty_id: facultyId,
                    search_note_type_id: noteTypeId,
                    search_note: noteText,
                    search_text: searchText,
                    student_status_id: studentStatusId ?? undefined,
                })

                if (isLatest()) setStudents(data)
            } catch (error) {
                if (!isLatest()) return

                console.error(error)
                message.error('โหลดข้อมูลนิสิตไม่สำเร็จ')
            } finally {
                if (isLatest()) setLoading(false)
            }
        },
        [
            startRequest,
            studentGroup,
            teacherId,
            authDepartmentId,
            authFacultyId,
            isTeacher,
        ],
    )

    useEffect(() => {
        if (!loadOnMount) return

        // Initial API synchronization is intentionally triggered by route/auth inputs.
        // eslint-disable-next-line react-hooks/set-state-in-effect
        void loadStudents({ studentStatusId: DEFAULT_STUDENT_STATUS })
    }, [loadOnMount, loadStudents])

    const removeStudent = useCallback((id: number) => {
        setStudents((current) => current.filter((item) => item.id !== id))
    }, [])

    const clearStudents = useCallback(() => setStudents([]), [])

    return { students, loading, loadStudents, removeStudent, clearStudents }
}
