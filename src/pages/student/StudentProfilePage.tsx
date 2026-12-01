import { EditOutlined } from '@ant-design/icons'
import { Alert, Button, Empty, Skeleton } from 'antd'
import { toast } from '../../config/toast'
import { useCallback, useState } from 'react'
import StudentContactModal from '../../features/students/profile/StudentContactModal'
import type { StudentContactValues } from '../../features/students/profile/StudentContactModal'
import StudentProfileDetails from '../../features/students/profile/StudentProfileDetails'
import { useAsyncData } from '../../hooks/useAsyncData'
import { useCurrentStudent } from '../../hooks/useCurrentStudent'
import {
    getStudentDetail,
    updateStudent,
} from '../../services/studentService'
import type { StudentDetailResponse } from '../../types/StudentDetailResponse'
import { logError } from '../../utils/logger'

export default function StudentProfilePage() {
    const { studentCode, studentId } = useCurrentStudent()
    const [editing, setEditing] = useState(false)
    const [saving, setSaving] = useState(false)

    const fetchStudent = useCallback(
        async () => (studentId ? getStudentDetail(studentId) : null),
        [studentId],
    )
    const {
        data: student,
        setData: setStudent,
        loading,
        error: loadError,
        reload: loadStudent,
    } = useAsyncData<StudentDetailResponse | null>(fetchStudent, {
        initialData: null,
        enabled: Boolean(studentId),
        onError: (requestError) => {
            logError('Unable to load student profile', requestError)
            toast.error('โหลดข้อมูลส่วนตัวไม่สำเร็จ')
        },
    })

    let error: string | null = null
    if (!studentId) {
        error = 'ไม่พบข้อมูลนิสิตของผู้ใช้ กรุณาออกจากระบบแล้วเข้าสู่ระบบใหม่'
    } else if (loadError) {
        error = 'โหลดข้อมูลส่วนตัวไม่สำเร็จ'
    } else if (!loading && !student) {
        error = `ไม่พบข้อมูลนิสิตรหัส ${studentCode}`
    }

    const saveContact = async (values: StudentContactValues) => {
        if (!student) return

        try {
            setSaving(true)
            const updatedStudent = await updateStudent(student.id, {
                phone: values.phone,
                guardian_phone: values.guardianPhone,
            })

            setStudent(updatedStudent)
            setEditing(false)
            toast.success('แก้ไขข้อมูลส่วนตัวเรียบร้อยแล้ว')
        } catch (saveError) {
            logError('Unable to update student contact', saveError)
            toast.error('แก้ไขข้อมูลส่วนตัวไม่สำเร็จ')
        } finally {
            setSaving(false)
        }
    }

    return (
        <div className="student-page student-profile-page">
            <div className="page-title-section">
                <div>
                    <h1>ข้อมูลส่วนตัว</h1>
                    <p>ตรวจสอบข้อมูลประจำตัว ข้อมูลการศึกษา และข้อมูลผู้ปกครอง</p>
                </div>
                <Button
                    type="primary"
                    icon={<EditOutlined />}
                    disabled={!student || loading}
                    onClick={() => setEditing(true)}
                >
                    แก้ไข
                </Button>
            </div>

            {error ? (
                <Alert
                    type="error"
                    showIcon
                    message={error}
                    action={
                        <Button size="small" onClick={loadStudent}>
                            ลองใหม่
                        </Button>
                    }
                />
            ) : null}

            <Skeleton loading={loading} active paragraph={{ rows: 14 }}>
                {student ? (
                    <StudentProfileDetails student={student} />
                ) : !error ? (
                    <Empty description="ไม่พบข้อมูลนิสิต" />
                ) : null}
            </Skeleton>

            {student ? (
                <StudentContactModal
                    open={editing}
                    saving={saving}
                    phone={student.phone}
                    guardianPhone={student.guardian_phone}
                    onCancel={() => setEditing(false)}
                    onSave={saveContact}
                />
            ) : null}
        </div>
    )
}
