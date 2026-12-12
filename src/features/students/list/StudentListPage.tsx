import { PlusOutlined } from '@ant-design/icons'
import { Button, Form, Space, Spin } from 'antd'
import { useState } from 'react'
import { useParams } from 'react-router-dom'
import RefreshButton from '../../../components/custom/RefreshButton'
import { useAuth } from '../../../hooks/useAuth'
import type { StudentGroup } from '../../../types/StudentRoute'
import { OTHER_NOTE_NAME } from '../notes/noteConstants'
import StudentFacultySearch from './StudentFacultySearch'
import type { FacultyStudentSearchFormValues } from './StudentFacultySearch'
import StudentFormModal from './StudentFormModal'
import StudentNoteSearch from './StudentNoteSearch'
import type { NoteSearchFormValues } from './StudentNoteSearch'
import StudentTable from './StudentTable'
import { DEFAULT_STUDENT_STATUS } from './studentList.constants'
import { useStudentCreateFormOptions } from './useStudentCreateFormOptions'
import { useStudentEditor } from './useStudentEditor'
import { useStudentList } from './useStudentList'
import type { StudentListQuery } from './useStudentList'
import { useStudentSearchOptions } from './useStudentSearchOptions'

const pageTitles: Record<StudentGroup, string> = {
    advisor: 'รายชื่อนิสิตในที่ปรึกษา',
    department: 'รายชื่อนิสิตภาควิชา',
    faculty: 'รายชื่อนิสิตในคณะ',
}

function getTrimmedText(value: unknown): string | undefined {
    return typeof value === 'string' ? value.trim() || undefined : undefined
}

export default function StudentListPage() {
    const { studentGroup } = useParams()

    // Remount per group so search state never leaks between list scopes.
    return <StudentList key={studentGroup} />
}

function StudentList() {
    const { studentGroup = 'department' } = useParams<{
        studentGroup?: StudentGroup
    }>()
    const { currentRole, user } = useAuth()
    const [facultySearchForm] = Form.useForm<FacultyStudentSearchFormValues>()
    const [noteSearchForm] = Form.useForm<NoteSearchFormValues>()

    const isAdmin = currentRole === 'admin'
    const isTeacher = currentRole === 'teacher'
    const isDepartmentListPage = studentGroup === 'department'
    const isFacultyListPage = studentGroup === 'faculty'
    const isAdminDepartmentPage = isAdmin && isDepartmentListPage

    const [noteTypeId, setNoteTypeId] = useState<number | undefined>()
    const [selectedDepartmentId, setSelectedDepartmentId] = useState<
        number | undefined
    >()
    const [selectedStudentStatusId, setSelectedStudentStatusId] = useState<
        number | undefined
    >(isFacultyListPage ? undefined : DEFAULT_STUDENT_STATUS)
    const [hasFacultySearched, setHasFacultySearched] = useState(false)

    const {
        students,
        loading,
        reload: reloadStudents,
        loadStudents,
        removeStudent,
        clearStudents,
    } = useStudentList({
            studentGroup,
            isTeacher,
            teacherId: user?.teacherId ?? undefined,
            departmentId: user?.departmentId ?? undefined,
            facultyId: user?.facultyId ?? undefined,
            // Faculty lists and the admin department list need a search first.
            loadOnMount: !isFacultyListPage && !isAdminDepartmentPage,
        })
    const searchOptions = useStudentSearchOptions({
        enabled: !isFacultyListPage,
        includeDepartments: isAdminDepartmentPage,
    })
    const createFormOptions = useStudentCreateFormOptions(
        isAdmin && (isDepartmentListPage || isFacultyListPage),
    )

    const selectedNoteType = searchOptions.noteTypes.find(
        ({ id }) => id === noteTypeId,
    )
    const isOtherNoteType = selectedNoteType?.name_th === OTHER_NOTE_NAME

    const getNoteSearchQuery = (): StudentListQuery => ({
        noteTypeId,
        noteText: !noteTypeId
            ? undefined
            : isOtherNoteType
              ? getTrimmedText(noteSearchForm.getFieldValue('noteText'))
              : selectedNoteType?.name_th,
        studentStatusId: selectedStudentStatusId,
        departmentId: selectedDepartmentId,
    })

    const reloadAfterSave = async () => {
        if (!isFacultyListPage) {
            await loadStudents(getNoteSearchQuery())
            return
        }

        // The faculty table is hidden until a search has been made.
        if (!hasFacultySearched) return

        await loadStudents({
            searchText: getTrimmedText(
                facultySearchForm.getFieldValue('searchText'),
            ),
        })
    }

    const editor = useStudentEditor({
        canManage: isAdmin,
        onSaved: reloadAfterSave,
        onDeleted: removeStudent,
    })

    const handleNoteTypeChange = (value?: number) => {
        setNoteTypeId(value)

        const isOther = searchOptions.noteTypes.some(
            (noteType) =>
                noteType.id === value && noteType.name_th === OTHER_NOTE_NAME,
        )

        if (!isOther) {
            noteSearchForm.setFieldValue('noteText', undefined)
        }
    }

    const handleSearchNote = async () => {
        try {
            await noteSearchForm.validateFields()
        } catch {
            return
        }

        await loadStudents(getNoteSearchQuery())
    }

    const handleClearNoteSearch = () => {
        setNoteTypeId(undefined)
        noteSearchForm.resetFields()
        setSelectedStudentStatusId(DEFAULT_STUDENT_STATUS)

        if (isAdminDepartmentPage) {
            setSelectedDepartmentId(undefined)
            clearStudents()
            return
        }

        void loadStudents({ studentStatusId: DEFAULT_STUDENT_STATUS })
    }

    const handleSearchStudent = async () => {
        let values: FacultyStudentSearchFormValues

        try {
            values = await facultySearchForm.validateFields()
        } catch {
            return
        }

        setHasFacultySearched(true)
        await loadStudents({ searchText: values.searchText.trim() })
    }

    const handleClearStudentSearch = () => {
        facultySearchForm.resetFields()
        setHasFacultySearched(false)
        clearStudents()
    }

    return (
        <div className="student-page">
            <Spin fullscreen spinning={searchOptions.lookupLoading} />
            <div className="page-title-section">
                <div>
                    <h1>{pageTitles[studentGroup]}</h1>
                    <p>จัดการข้อมูลนิสิต และดูรายละเอียด</p>
                </div>

                <Space>
                    <RefreshButton
                        loading={loading}
                        disabled={!reloadStudents}
                        onClick={() => reloadStudents?.()}
                    />
                    {isAdmin && (
                        <Button
                            type="primary"
                            icon={<PlusOutlined />}
                            // The form's options load with the page; open once they are in.
                            loading={createFormOptions.loading}
                            onClick={editor.openAddModal}
                        >
                            เพิ่มนิสิต
                        </Button>
                    )}
                </Space>
            </div>

            {isFacultyListPage ? (
                <StudentFacultySearch
                    form={facultySearchForm}
                    onSearch={handleSearchStudent}
                    onClear={handleClearStudentSearch}
                />
            ) : (
                <StudentNoteSearch
                    form={noteSearchForm}
                    showDepartment={isAdminDepartmentPage}
                    departmentOptions={searchOptions.departmentOptions}
                    studentStatusOptions={searchOptions.studentStatusOptions}
                    lookupLoading={searchOptions.lookupLoading}
                    lookupError={searchOptions.lookupError}
                    studentStatusId={selectedStudentStatusId}
                    noteTypes={searchOptions.noteTypes}
                    noteTypesLoading={searchOptions.noteTypesLoading}
                    noteTypesError={searchOptions.noteTypesError}
                    noteTypeId={noteTypeId}
                    showNoteText={isOtherNoteType}
                    onDepartmentChange={setSelectedDepartmentId}
                    onStudentStatusChange={setSelectedStudentStatusId}
                    onNoteTypeChange={handleNoteTypeChange}
                    onSearch={handleSearchNote}
                    onClear={handleClearNoteSearch}
                />
            )}

            {(!isFacultyListPage || hasFacultySearched) && (
                <div className="table-card">
                    <StudentTable
                        students={students}
                        loading={loading}
                        onEdit={editor.openEditModal}
                        openingEditId={editor.openingEditId}
                        onDelete={editor.removeStudent}
                        studentGroup={studentGroup}
                        canManage={isAdmin}
                    />
                </div>
            )}

            {isAdmin && (
                <StudentFormModal
                    open={editor.modalOpen}
                    loading={editor.modalLoading}
                    editingStudent={editor.editingStudent}
                    createFormOptions={createFormOptions}
                    onCancel={editor.closeModal}
                    onSave={editor.saveStudent}
                />
            )}
        </div>
    )
}
