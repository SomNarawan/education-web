import { EditOutlined } from '@ant-design/icons'
import { Alert, Button, Empty, Skeleton, Space } from 'antd'
import type { FormInstance } from 'antd'
import { toast, toastApiError } from '../../config/toast'
import { useCallback, useState } from 'react'
import RefreshButton from '../../components/custom/RefreshButton'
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
import { applyApiFieldErrors } from '../../utils/apiError'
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
            toastApiError(requestError, 'โหลดข้อมูลส่วนตัวไม่สำเร็จ')
        },
    })

    // A failed load is reported by toast; these are the states with no data.
    let error: string | null = null
    if (!studentId) {
        error = 'ไม่พบข้อมูลนิสิตของผู้ใช้ กรุณาออกจากระบบแล้วเข้าสู่ระบบใหม่'
    } else if (!loading && !student && !loadError) {
        error = `ไม่พบข้อมูลนิสิตรหัส ${studentCode}`
    }

    const saveContact = async (
        values: StudentContactValues,
        form: FormInstance,
    ) => {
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
            applyApiFieldErrors(form, saveError, {
                guardian_phone: 'guardianPhone',
            })
            toastApiError(saveError, 'แก้ไขข้อมูลส่วนตัวไม่สำเร็จ')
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
                <Space>
                    <RefreshButton
                        loading={loading}
                        disabled={!studentId}
                        onClick={loadStudent}
                    />
                    <Button
                        type="primary"
                        icon={<EditOutlined />}
                        disabled={!student || loading}
                        onClick={() => setEditing(true)}
                    >
                        แก้ไข
                    </Button>
                </Space>
            </div>

            {error ? (
                <Alert type="warning" showIcon title={error} />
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
