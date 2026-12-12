import { toast, toastApiError } from '../../../config/toast'
import { useRef, useState } from 'react'
import { showConfirmModal } from '../../../components/custom/confirmModalHelpers'
import {
    createStudent,
    deleteStudent,
    getStudentDetail,
    updateStudent,
} from '../../../services/studentService'
import type { StudentDetailResponse } from '../../../types/StudentDetailResponse'
import type { StudentFormValues } from '../../../types/StudentFormValues'
import type { FormInstance } from 'antd'
import { applyApiFieldErrors } from '../../../utils/apiError'
import { logError } from '../../../utils/logger'
import {
    clearCurriculumOptionsCache,
    prefetchCurriculumOptions,
} from './curriculumOptionsCache'

interface UseStudentEditorParams {
    canManage: boolean
    /** Reload the list with the current search after a create or update. */
    onSaved: () => Promise<void>
    onDeleted: (id: number) => void
}

/** Add/edit modal state and create, update and delete actions for students. */
export function useStudentEditor({
    canManage,
    onSaved,
    onDeleted,
}: UseStudentEditorParams) {
    const [modalOpen, setModalOpen] = useState(false)
    const [editingStudent, setEditingStudent] =
        useState<StudentDetailResponse | null>(null)
    const [busy, setBusy] = useState(false)
    const [editConfirmOpen, setEditConfirmOpen] = useState(false)
    const editConfirmOpenRef = useRef(false)
    /** The student whose edit form is loading; its button shows `loading`. */
    const [openingEditId, setOpeningEditId] = useState<number | null>(null)
    const openingEditIdRef = useRef<number | null>(null)

    const openAddModal = () => {
        if (!canManage) {
            toast.warning('เฉพาะผู้ดูแลระบบเท่านั้นที่เพิ่มข้อมูลนิสิตได้')
            return
        }

        setEditingStudent(null)
        setModalOpen(true)
    }

    const openEditModal = async (id: number) => {
        if (!canManage) {
            toast.warning('เฉพาะผู้ดูแลระบบเท่านั้นที่แก้ไขข้อมูลนิสิตได้')
            return
        }

        // One student at a time: a second click would race the first.
        if (openingEditIdRef.current !== null) return

        openingEditIdRef.current = id
        setOpeningEditId(id)

        try {
            const detail = await getStudentDetail(id)
            // Fill the curriculum's study plans and advisors before the
            // modal shows, so the form is usable as soon as it opens.
            await prefetchCurriculumOptions(detail.curriculum_id)
            setEditingStudent(detail)
            setModalOpen(true)
        } catch (error) {
            logError(error)
            toastApiError(error, 'โหลดข้อมูลนิสิตสำหรับแก้ไขไม่สำเร็จ')
        } finally {
            openingEditIdRef.current = null
            setOpeningEditId(null)
        }
    }

    const closeModal = () => {
        setModalOpen(false)
        setEditingStudent(null)
        clearCurriculumOptionsCache()
    }

    const persistStudent = async (
        values: StudentFormValues,
        form: FormInstance,
    ) => {
        try {
            setBusy(true)

            if (editingStudent) {
                await updateStudent(editingStudent.id, values)
            } else {
                await createStudent(values)
            }

            toast.success(
                editingStudent
                    ? 'แก้ไขข้อมูลนิสิตสำเร็จ'
                    : 'เพิ่มข้อมูลนิสิตสำเร็จ',
            )
            closeModal()
            await onSaved()
        } catch (error) {
            logError('Unable to save student', error)
            applyApiFieldErrors(form, error)
            toastApiError(
                error,
                editingStudent
                    ? 'แก้ไขข้อมูลนิสิตไม่สำเร็จ'
                    : 'เพิ่มข้อมูลนิสิตไม่สำเร็จ',
            )
        } finally {
            setBusy(false)
        }
    }

    /** `form` receives the server's field errors if the save is refused. */
    const saveStudent = async (
        values: StudentFormValues,
        form: FormInstance,
    ) => {
        if (!canManage) {
            toast.warning('เฉพาะผู้ดูแลระบบเท่านั้นที่บันทึกข้อมูลนิสิตได้')
            return
        }

        if (!editingStudent) {
            await persistStudent(values, form)
            return
        }

        if (editConfirmOpenRef.current) return

        const finishConfirmation = () => {
            editConfirmOpenRef.current = false
            setEditConfirmOpen(false)
        }

        editConfirmOpenRef.current = true
        setEditConfirmOpen(true)
        showConfirmModal({
            title: 'ยืนยันการแก้ไขข้อมูลนิสิต',
            content: 'กรุณาตรวจสอบข้อมูลให้ถูกต้องก่อนยืนยันการแก้ไข',
            okText: 'ยืนยันการแก้ไข',
            onOk: async () => {
                try {
                    await persistStudent(values, form)
                } finally {
                    finishConfirmation()
                }
            },
            onCancel: finishConfirmation,
        })
    }

    const removeStudent = async (id: number) => {
        if (!canManage) {
            toast.warning('เฉพาะผู้ดูแลระบบเท่านั้นที่ลบข้อมูลนิสิตได้')
            return
        }

        try {
            setBusy(true)
            await deleteStudent(id)
            onDeleted(id)
            toast.success('ลบข้อมูลนิสิตสำเร็จ')
        } catch (error) {
            logError(error)
            toastApiError(error, 'ลบข้อมูลนิสิตไม่สำเร็จ')
        } finally {
            setBusy(false)
        }
    }

    return {
        modalOpen,
        editingStudent,
        modalLoading: busy || editConfirmOpen,
        openingEditId,
        openAddModal,
        openEditModal,
        closeModal,
        saveStudent,
        removeStudent,
    }
}
