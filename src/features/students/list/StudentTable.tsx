import { Button, Space, Tag } from 'antd'
import type { ColumnsType } from 'antd/es/table'
import {
    DeleteOutlined,
    EditOutlined,
    EyeOutlined,
    FileTextOutlined,
} from '@ant-design/icons'
import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { appColors } from '../../../config/appColors'
import type { StudentListResponse } from '../../../types/StudentListResponse'
import type { StudentGroup } from '../../../types/StudentRoute'
import NoteHistoryModal from '../notes/NoteHistoryModal'
import CustomTable from '../../../components/custom/CustomTable'
import { showConfirmModal } from '../../../components/custom/confirmModalHelpers'
import { useStudentNotes } from '../notes/useStudentNotes'

interface StudentTableProps {
    students: StudentListResponse[]
    loading?: boolean
    onEdit: (id: number) => void
    onDelete: (id: number) => void | Promise<void>
    studentGroup: StudentGroup
    canManage?: boolean
    /** The student whose edit form is loading before it opens. */
    openingEditId?: number | null
}

export default function StudentTable({
    students,
    loading = false,
    onEdit,
    onDelete,
    studentGroup,
    canManage = false,
    openingEditId = null,
}: StudentTableProps) {
    const navigate = useNavigate()
    const location = useLocation()

    const [noteModalOpen, setNoteModalOpen] = useState(false)
    const [openingNotesId, setOpeningNotesId] = useState<number | null>(null)
    const {
        notes,
        loading: loadingNotes,
        loadNotes,
    } = useStudentNotes()

    const isAdvisorPage = studentGroup === 'advisor'

    // Open with the notes already loaded.
    const handleOpenNotes = async (studentId: number) => {
        setOpeningNotesId(studentId)
        const loaded = await loadNotes(studentId)
        setOpeningNotesId(null)

        if (loaded) setNoteModalOpen(true)
    }

    const showDeleteConfirm = (student: StudentListResponse) => {
        const studentLabel = [student.student_code, student.full_name_th]
            .filter(Boolean)
            .join(' ')

        showConfirmModal({
            title: 'ยืนยันการลบข้อมูลนิสิต',
            content: studentLabel
                ? `ต้องการลบข้อมูล ${studentLabel} ใช่หรือไม่`
                : 'ต้องการลบข้อมูลนิสิตรายการนี้ใช่หรือไม่',
            okText: 'ลบข้อมูลนิสิต',
            okButtonProps: { danger: true },
            onOk: () => onDelete(student.id),
        })
    }

    const advisorColumn: ColumnsType<StudentListResponse>[number] = {
        title: 'อาจารย์ที่ปรึกษา',
        dataIndex: 'teacher_full_name',
        width: 180,
        render: (value) => value || '-',
    }

    const columns: ColumnsType<StudentListResponse> = [
        {
            title: 'Note',
            align: 'center',
            width: 80,
            render: (_, record) => (
                <Button
                    icon={<FileTextOutlined />}
                    style={{
                        borderColor: '#353535',
                        color: '#353535',
                    }}
                    loading={openingNotesId === record.id}
                    disabled={openingNotesId !== null && openingNotesId !== record.id}
                    onClick={() => void handleOpenNotes(record.id)}
                />
            ),
        },
        {
            title: 'รหัสนิสิต',
            dataIndex: 'student_code',
            align: 'center',
            width: 130,
            render: (value) => value || '-',
        },
        {
            title: 'ชื่อ-นามสกุล',
            dataIndex: 'full_name_th',
            width: 180,
            render: (value) => value || '-',
        },

        ...(!isAdvisorPage ? [advisorColumn] : []),

        {
            title: 'หลักสูตร',
            width: 260,
            render: (_, record) => {
                const degree = record.curriculum_code || '-'
                const planName = record.study_plan_name_th || '-'

                return (
                    <div>
                        <div>{degree}</div>
                        <Tag color="blue">{planName}</Tag>
                    </div>
                )
            },
        },
        {
            title: 'หน่วยกิตที่ลงทะเบียน (ทั้งหมด/ผ่าน/ไม่ผ่าน/เกิน)',
            align: 'center',
            width: 260,
            render: (_, record) => {
                const registeredCredits = record.registered_credits ?? '-'
                const passedCredits = record.passed_credits ?? '-'
                const notPassedCredits = record.not_passed_credits ?? '-'
                const overedCredits = record.overed_credits ?? '-'

                return (
                    <Space>
                        <Tag color="default">{registeredCredits}</Tag>
                        <Tag color="green">{passedCredits}</Tag>
                        <Tag color="red">{notPassedCredits}</Tag>
                        <Tag color="orange">{overedCredits}</Tag>
                    </Space>
                )
            },
        },
        {
            title: 'GPAX',
            dataIndex: 'gpax',
            align: 'center',
            width: 100,
            render: (gpax) => gpax ?? '-',
        },
        {
            title: 'รายละเอียด',
            align: 'center',
            width: 180,
            render: (_, record) => (
                <Space>
                    <Button
                        icon={<EyeOutlined />}
                        style={{
                            borderColor: appColors.info,
                            color: appColors.info,
                        }}
                        onClick={() =>
                            navigate(`/students/${studentGroup}/detail/${record.id}`, {
                                state: {
                                    from: location.pathname,
                                },
                            })
                        }
                    />

                    {canManage && (
                        <>
                            <Button
                                icon={<EditOutlined />}
                                style={{
                                    borderColor: appColors.warning,
                                    color: appColors.warning,
                                }}
                                loading={openingEditId === record.id}
                                disabled={openingEditId !== null && openingEditId !== record.id}
                                onClick={() => onEdit(record.id)}
                            />

                            <Button
                                danger
                                icon={<DeleteOutlined />}
                                onClick={() => showDeleteConfirm(record)}
                            />
                        </>
                    )}
                </Space>
            ),
        },
    ]

    return (
        <>
            <CustomTable<StudentListResponse>
                rowKey="id"
                columns={columns}
                dataSource={students}
                loading={loading}
                showNo={false}
            />

            <NoteHistoryModal
                open={noteModalOpen}
                loading={loadingNotes}
                notes={notes}
                onClose={() => setNoteModalOpen(false)}
            />
        </>
    )
}
