import { message } from 'antd'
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
import { getApiErrorReason } from '../../../utils/apiError'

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

    const openAddModal = () => {
        if (!canManage) {
            message.warning('เฉพาะผู้ดูแลระบบเท่านั้นที่เพิ่มข้อมูลนิสิตได้')
            return
        }

        setEditingStudent(null)
        setModalOpen(true)
    }

    const openEditModal = async (id: number) => {
        if (!canManage) {
            message.warning('เฉพาะผู้ดูแลระบบเท่านั้นที่แก้ไขข้อมูลนิสิตได้')
            return
        }

        try {
            setBusy(true)
            const detail = await getStudentDetail(id)
            setEditingStudent(detail)
            setModalOpen(true)
        } catch (error) {
            console.error(error)
            message.error('โหลดข้อมูลนิสิตสำหรับแก้ไขไม่สำเร็จ')
        } finally {
            setBusy(false)
        }
    }

    const closeModal = () => {
        setModalOpen(false)
        setEditingStudent(null)
    }

    const persistStudent = async (values: StudentFormValues) => {
        try {
            setBusy(true)

            if (editingStudent) {
                await updateStudent(editingStudent.id, values)
            } else {
                await createStudent(values)
            }

            message.success(
                editingStudent
                    ? 'แก้ไขข้อมูลนิสิตสำเร็จ'
                    : 'เพิ่มข้อมูลนิสิตสำเร็จ',
            )
            closeModal()
            await onSaved()
        } catch (error) {
            console.error(error)
            const fallbackMessage = editingStudent
                ? 'แก้ไขข้อมูลนิสิตไม่สำเร็จ'
                : 'เพิ่มข้อมูลนิสิตไม่สำเร็จ'
            const reason = getApiErrorReason(error)

            message.error(reason ? `${fallbackMessage}: ${reason}` : fallbackMessage)
        } finally {
            setBusy(false)
        }
    }

    const saveStudent = async (values: StudentFormValues) => {
        if (!canManage) {
            message.warning('เฉพาะผู้ดูแลระบบเท่านั้นที่บันทึกข้อมูลนิสิตได้')
            return
        }

        if (!editingStudent) {
            await persistStudent(values)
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
                    await persistStudent(values)
                } finally {
                    finishConfirmation()
                }
            },
            onCancel: finishConfirmation,
        })
    }

    const removeStudent = async (id: number) => {
        if (!canManage) {
            message.warning('เฉพาะผู้ดูแลระบบเท่านั้นที่ลบข้อมูลนิสิตได้')
            return
        }

        try {
            setBusy(true)
            await deleteStudent(id)
            onDeleted(id)
            message.success('ลบข้อมูลนิสิตสำเร็จ')
        } catch (error) {
            console.error(error)
            message.error('ลบข้อมูลนิสิตไม่สำเร็จ')
        } finally {
            setBusy(false)
        }
    }

    return {
        modalOpen,
        editingStudent,
        modalLoading: busy || editConfirmOpen,
        openAddModal,
        openEditModal,
        closeModal,
        saveStudent,
        removeStudent,
    }
}
