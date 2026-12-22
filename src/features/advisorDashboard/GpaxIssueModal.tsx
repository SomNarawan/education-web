import { Modal, Table } from 'antd'
import type { ColumnsType } from 'antd/es/table'
import { Link } from 'react-router-dom'
import type { AdvisorGpaxIssueStudent } from '../../types/AdvisorSummary'
import { useAdvisorStudentLink } from './useAdvisorStudentLink'

const statusLabels = { studying: 'กำลังศึกษา', graduated: 'จบการศึกษา' }

interface GpaxIssueModalProps {
    open: boolean
    students: AdvisorGpaxIssueStudent[]
    onClose: () => void
}

// The students behind the warning about GPAX 0.00 or missing.
export default function GpaxIssueModal({ open, students, onClose }: GpaxIssueModalProps) {
    const studentLink = useAdvisorStudentLink()
    const columns: ColumnsType<AdvisorGpaxIssueStudent> = [
        { title: 'รหัสนิสิต', dataIndex: 'student_code', width: 140, render: (code: string, row) => <Link {...studentLink(row.id)}>{code}</Link> },
        { title: 'ชื่อ–นามสกุล', key: 'name', render: (_, row) => <>
            <strong className="advisor-student-name">{row.full_name_th || '—'}</strong>
            {row.advisor_name !== undefined && <div className="advisor-course-meta">อาจารย์ที่ปรึกษา · {row.advisor_name ?? 'ยังไม่ได้กำหนด'}</div>}
        </> },
        { title: 'สถานะ', dataIndex: 'status', width: 130, render: (status: AdvisorGpaxIssueStudent['status']) => statusLabels[status] },
        { title: 'ชั้นปี', dataIndex: 'study_year', width: 80, align: 'center', render: (year: number | null) => year == null ? '—' : `ปี ${year}` },
        { title: 'GPAX', dataIndex: 'current_gpax', width: 110, align: 'right', render: (gpax: number | null) => gpax == null ? 'ไม่มีค่า' : gpax.toFixed(2) },
    ]

    return <Modal title="นิสิตที่ GPAX เป็น 0.00 หรือไม่มีค่า" open={open} onCancel={onClose} footer={null}
        width="min(900px, calc(100vw - 32px))" destroyOnHidden>
        <Table<AdvisorGpaxIssueStudent> className="advisor-cohort-table advisor-cohort-dimensions" rowKey="id" size="middle" columns={columns} dataSource={students} scroll={{ x: 700 }}
            pagination={{ pageSize: 10, hideOnSinglePage: true, showSizeChanger: false }} />
    </Modal>
}
