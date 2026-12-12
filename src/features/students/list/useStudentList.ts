import { toast, toastApiError } from '../../../config/toast'
import { useCallback, useState } from 'react'
import { useAsyncData } from '../../../hooks/useAsyncData'
import { getStudents } from '../../../services/studentService'
import type { StudentListResponse } from '../../../types/StudentListResponse'
import type { StudentGroup } from '../../../types/StudentRoute'
import { DEFAULT_STUDENT_STATUS } from './studentList.constants'
import { logError } from '../../../utils/logger'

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

function handleLoadError(error: unknown) {
    logError('Unable to load students', error)
    toastApiError(error, 'โหลดข้อมูลนิสิตไม่สำเร็จ')
}

export function useStudentList({
    studentGroup,
    isTeacher,
    teacherId,
    departmentId: authDepartmentId,
    facultyId: authFacultyId,
    loadOnMount,
}: UseStudentListOptions) {
    // The last search; null until one is made (or after it is cleared).
    // A new object per search, so searching again with the same values reloads.
    const [query, setQuery] = useState<StudentListQuery | null>(() =>
        loadOnMount ? { studentStatusId: DEFAULT_STUDENT_STATUS } : null,
    )

    const fetchStudents = useCallback(async (): Promise<
        StudentListResponse[]
    > => {
        if (!query) return []

        // The list scope comes from the route group and the signed-in
        // user, never from user input (except an admin's department).
        const teacherIdForSearch =
            studentGroup === 'advisor' ? teacherId : undefined
        const departmentId =
            studentGroup === 'department'
                ? isTeacher
                    ? authDepartmentId
                    : query.departmentId
                : undefined
        const facultyId = studentGroup === 'faculty' ? authFacultyId : undefined

        if (
            (studentGroup === 'advisor' && !teacherIdForSearch) ||
            (studentGroup === 'department' && isTeacher && !departmentId) ||
            (studentGroup === 'faculty' && !facultyId)
        ) {
            if (studentGroup === 'advisor') {
                toast.warning(
                    'ไม่พบรหัสอาจารย์จากข้อมูลผู้ใช้ จึงไม่สามารถค้นหารายชื่อนิสิตที่ปรึกษาได้',
                )
            }

            return []
        }

        return getStudents({
            teacher_id: teacherIdForSearch,
            department_id: departmentId,
            faculty_id: facultyId,
            search_note_type_id: query.noteTypeId,
            search_note: query.noteText,
            search_text: query.searchText,
            student_status_id: query.studentStatusId ?? undefined,
        })
    }, [
        query,
        studentGroup,
        teacherId,
        authDepartmentId,
        authFacultyId,
        isTeacher,
    ])

    const {
        data: students,
        setData: setStudents,
        loading,
        reload,
    } = useAsyncData(fetchStudents, {
        initialData: [],
        enabled: query !== null,
        // Keep the current rows on screen while a new search runs.
        keepPreviousData: true,
        onError: handleLoadError,
    })

    const loadStudents = useCallback((nextQuery: StudentListQuery = {}) => {
        setQuery({ ...nextQuery })
    }, [])

    const removeStudent = useCallback(
        (id: number) => {
            setStudents((current) => current.filter((item) => item.id !== id))
        },
        [setStudents],
    )

    const clearStudents = useCallback(() => {
        setQuery(null)
        setStudents([])
    }, [setStudents])

    return {
        students,
        loading,
        /** Repeats the last search; there is nothing to reload before one. */
        reload: query ? reload : null,
        loadStudents,
        removeStudent,
        clearStudents,
    }
}
