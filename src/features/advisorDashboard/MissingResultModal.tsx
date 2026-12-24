import { Modal, Table } from 'antd'
import type { ColumnsType } from 'antd/es/table'
import { Link } from 'react-router-dom'
import type { AdvisorHistoryStudent } from '../../types/AdvisorSummary'
import OverDurationTag from './OverDurationTag'
import { termName } from './planStatus'
import { useAdvisorStudentLink } from './useAdvisorStudentLink'

const statusLabels: Record<string, string> = {
    on_plan: 'ตามแผน', off_plan: 'ยังไม่ตามแผน', unknown: 'รอประเมิน', curriculum_unavailable: 'โหลดข้อมูลหลักสูตรไม่ได้',
}

function PendingCourses({ student }: { student: AdvisorHistoryStudent }) {
    const courses = student.pending_courses
    if (!courses) return <>รอข้อมูล</>
    if (!courses.length) return <>{student.unassessed_courses?.length ? 'ยังประเมินไม่ได้' : 'ไม่มี'}</>
    return <ul className="advisor-missing-courses">{courses.map((course, index) =>
        <li key={`${course.course_code}-${index}`}>{[course.course_code, course.course_name].filter((value) => value && value !== '-').join(' ') || 'ไม่ระบุชื่อวิชา'}</li>)}</ul>
}

interface MissingResultModalProps {
    termLabel: string | null
    students: AdvisorHistoryStudent[] | null
    registryAtTerm?: boolean
    onClose: () => void
}

export default function MissingResultModal({ termLabel, students, registryAtTerm = false, onClose }: MissingResultModalProps) {
    const studentLink = useAdvisorStudentLink()
    const columns: ColumnsType<AdvisorHistoryStudent> = [
        { title: 'รหัสนิสิต', dataIndex: 'student_code', width: 140, render: (code: string, row) => <Link {...studentLink(row.id)}>{code}</Link> },
        { title: 'ชื่อ–นามสกุล', key: 'name', width: 260, render: (_, row) => <>
            <strong className="advisor-student-name">{row.full_name_th || '—'}</strong>
            {row.over_duration && <div><OverDurationTag /></div>}
            {row.advisor_name !== undefined && <div className="advisor-course-meta">อาจารย์ที่ปรึกษา · {row.advisor_name ?? 'ยังไม่ได้กำหนด'}</div>}
        </> },
        { title: registryAtTerm ? 'ชั้นปีในภาคนั้น' : 'ชั้นปี', dataIndex: 'study_year', width: 100, align: 'center', render: (year: number | null) => year == null ? '—' : `ปี ${year}` },
        { title: registryAtTerm ? 'ภาคล่าสุดที่มีผลถึงภาคที่เลือก' : 'ภาคล่าสุดที่มีผล', key: 'latest', width: 160, render: (_, row) => row.latest_grade_term ? termName(row.latest_grade_term) : 'ยังไม่เคยมีผลการเรียน' },
        { title: 'สถานะตามแผน', key: 'status', width: 130, render: (_, row) => statusLabels[row.plan_status ?? 'unknown'] ?? row.plan_status },
        { title: registryAtTerm ? 'วิชาค้าง ณ ภาคที่เลือก' : 'วิชาค้างจากการประเมินครั้งล่าสุด', key: 'courses', width: 320, render: (_, row) => <PendingCourses student={row} /> },
    ]

    return <Modal title={termLabel ? `นิสิตที่ยังไม่มีผลการเรียนใหม่ · ปีการศึกษา ${termLabel}` : ''} open={termLabel !== null} onCancel={onClose} footer={null}
        width="min(1240px, calc(100vw - 32px))" destroyOnHidden>
        <Table<AdvisorHistoryStudent> className="advisor-cohort-table advisor-cohort-dimensions" rowKey="id" size="middle" columns={columns} dataSource={students ?? []} loading={students === null}
            locale={{ emptyText: 'ไม่มีนิสิตในกลุ่มนี้' }} scroll={{ x: 1090 }}
            pagination={{ pageSize: 8, hideOnSinglePage: true, showSizeChanger: false }} />
        <p className="advisor-footnote">รายชื่อนี้ยังไม่มีผลการเรียนใหม่ในภาคที่เลือก และอาจมีผลการเรียนสะสมจากภาคก่อนหน้า</p>
    </Modal>
}
