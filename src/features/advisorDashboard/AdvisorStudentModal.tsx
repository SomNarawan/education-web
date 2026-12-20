import { useAdvisorStudentLink } from './useAdvisorStudentLink'
import { useState } from 'react'
import { ArrowRightOutlined, SearchOutlined } from '@ant-design/icons'
import { Input, Modal, Select, Skeleton, Table, Tag } from 'antd'
import type { ColumnsType } from 'antd/es/table'
import { Link } from 'react-router-dom'
import type { AdvisorHistoryStudent } from '../../types/AdvisorSummary'

import OverDurationTag from './OverDurationTag'
import PendingStudentReview from './PendingStudentReview'
import { assessedTermLabel } from './planStatus'
import { registryStatusLabels } from './registryStatus'

const groupLabels: Record<string, string> = {
    on_plan: 'ตามแผน', off_plan: 'ไม่ตามแผน', retired: 'พ้นสภาพนิสิต', unknown: 'รอประเมิน',
    curriculum_unavailable: 'โหลดข้อมูลหลักสูตรไม่ได้',
    studying: 'กำลังศึกษา', graduated: 'จบการศึกษา', other: 'สถานะอื่น',
    range_3_25_4_00: '3.25 – 4.00', range_2_00_3_24: '2.00 – 3.24',
    range_1_75_1_99: '1.75 – 1.99', range_0_00_1_74: '0.00 – 1.74', no_gpax: 'ไม่มีค่า GPAX',
}
const number = (value: number) => value.toLocaleString('th-TH')
const grade = (value: number | null | undefined) => value == null ? '—' : value.toFixed(2)
const group = (student: AdvisorHistoryStudent) => student.plan_status ?? student.range ?? student.status ?? 'unknown'

interface AdvisorStudentModalProps {
    title: string
    students: AdvisorHistoryStudent[] | null
    onClose: () => void
    gradeContext?: 'current' | 'annual' | 'annual-history' | 'term'
    showPending?: boolean
    pendingTermLabel?: string
    // Wait for rows that are still loading.
    loading?: boolean
}

export default function AdvisorStudentModal({ title, students, loading = false, showPending, pendingTermLabel, onClose, ...roster }: AdvisorStudentModalProps) {
    return <Modal title={title} open={students !== null || loading} onCancel={onClose} footer={null}
        width="min(1240px, calc(100vw - 32px))" destroyOnHidden className="advisor-student-modal">
        {showPending ? (loading ? <div role="status" aria-label="กำลังโหลดรายชื่อ"><Skeleton active /></div>
            : <PendingStudentReview students={students ?? []} termLabel={pendingTermLabel} />)
            : <StudentRoster students={students} loading={loading} {...roster} />}
    </Modal>
}

function StudentRoster({ students, gradeContext = 'current', loading }: Pick<AdvisorStudentModalProps, 'students' | 'gradeContext' | 'loading'>) {
    const studentLink = useAdvisorStudentLink()
    const [filter, setFilter] = useState('all')
    const [search, setSearch] = useState('')
    const [page, setPage] = useState(1)
    const query = search.trim().toLocaleLowerCase('th-TH')
    const isTerm = gradeContext === 'term'
    const hasRegistry = (students ?? []).some(student => student.registry_status !== undefined)
    const rosterGroup = (student: AdvisorHistoryStudent) => isTerm && hasRegistry ? student.plan_status ?? 'not_applicable' : group(student)
    const groupLabel = (value: string) => value === 'not_applicable' ? 'ไม่อยู่ในกลุ่มประเมินแผน' : groupLabels[value] ?? value
    const rows = (students ?? []).filter((student) => (filter === 'all' || rosterGroup(student) === filter)
        && (!query || `${student.student_code} ${student.full_name_th}`.toLocaleLowerCase('th-TH').includes(query)))
    const groups = [...new Set((students ?? []).map(rosterGroup))]
    const isAnnualHistory = gradeContext === 'annual-history'
    const isAnnual = gradeContext === 'annual' || isAnnualHistory
    const gradeField = isTerm ? 'gpax' : 'current_gpax'
    const columns: ColumnsType<AdvisorHistoryStudent> = [
        { title: 'รหัสนิสิต', dataIndex: 'student_code', width: 145, render: (code: string, row) => <Link {...studentLink(row.id)}>{code}</Link> },
        { title: 'ชื่อ–นามสกุล', dataIndex: 'full_name_th', width: 230, render: (name: string, row) => <>
            <strong className="advisor-student-name">{name || '—'}</strong>
            {row.over_duration && <div><OverDurationTag /></div>}
        </> },
    ]
    if (!isAnnualHistory) columns.push(
        { title: isTerm ? 'ชั้นปีในภาคนั้น' : 'ชั้นปี', key: 'study_year', width: isTerm ? 125 : 85, align: 'center', render: (_, student) => {
            const year = isTerm && student.term_study_year !== undefined ? student.term_study_year : student.study_year
            return year == null ? '—' : `ปี ${year}`
        } },
        { title: isTerm ? 'GPAX ณ สิ้นภาค' : 'GPAX', dataIndex: gradeField, width: isTerm ? 140 : 90, align: 'right', render: grade, sorter: (a, b) => (a[gradeField] ?? -1) - (b[gradeField] ?? -1) },
    )
    if (isAnnual) columns.push({ title: 'GPA ปีที่เลือก', dataIndex: 'gpa', width: 125, align: 'right', render: grade })
    if (isTerm && hasRegistry) columns.push({ title: 'สภาพนิสิตในภาคนั้น', dataIndex: 'registry_status', width: 150,
        render: (status: AdvisorHistoryStudent['registry_status']) => status == null ? 'ไม่มีข้อมูลสถานภาพ' : <Tag>{registryStatusLabels[status]}</Tag> })
    // The newest term in the list; an assessment that stops earlier is highlighted.
    const termRank = (student: AdvisorHistoryStudent) => student.latest_grade_term ? student.latest_grade_term.academic_year * 10 + student.latest_grade_term.semester_order : 0
    const newest = Math.max(0, ...(students ?? []).map(termRank))
    columns.push({ title: isTerm && hasRegistry ? 'สถานะตามแผน' : isTerm ? 'สถานะในภาคนั้น' : isAnnual ? 'กลุ่ม' : 'สถานะ', key: 'group', width: 230, render: (_, student) => <>
        {isTerm && hasRegistry && student.plan_status == null ? '—' : <Tag>{groupLabel(rosterGroup(student))}</Tag>}
        {student.latest_grade_term !== undefined && <div className={termRank(student) < newest ? 'advisor-assessed-older' : 'advisor-course-meta'}>{assessedTermLabel(student.latest_grade_term)}</div>}
        {!!student.unassessed_courses?.length && <div className="advisor-course-meta">ยังประเมินไม่ได้ · {student.unassessed_courses.map(course => course.course_name || course.course_code || 'ไม่ระบุชื่อวิชา').join(', ')}</div>}
    </> })
    columns.push({ title: '', key: 'detail', width: 160, render: (_, row) => <Link {...studentLink(row.id)}>ดูรายละเอียด <ArrowRightOutlined /></Link> })

    return <>
        <div className="advisor-student-toolbar">
            <Input aria-label="ค้นหานิสิตในตาราง" placeholder="ค้นหารหัสนิสิต หรือชื่อ–นามสกุล" prefix={<SearchOutlined />} allowClear value={search} onChange={(event) => { setSearch(event.target.value); setPage(1) }} />
            {groups.length > 1 && <Select aria-label="กรองกลุ่มนิสิต" value={filter} onChange={(value) => { setFilter(value); setPage(1) }} options={[{ label: 'ทุกกลุ่ม', value: 'all' }, ...groups.map((value) => ({ value, label: groupLabel(value) }))]} />}
            <span>{loading ? 'กำลังโหลดรายชื่อ…' : `แสดง ${number(rows.length)} / ${number(students?.length ?? 0)} คน`}</span>
        </div>
        <Table<AdvisorHistoryStudent> className="advisor-student-table" rowKey="id" dataSource={rows} columns={columns} size="middle" loading={loading}
            locale={{ emptyText: search ? 'ไม่พบนิสิตที่ตรงกับคำค้นหา' : 'ไม่มีนิสิตในกลุ่มนี้' }}
            pagination={{ current: page, onChange: setPage, pageSize: 8, showSizeChanger: false }} scroll={{ x: 1000 }}
        />
        <p className="advisor-footnote">{isTerm ? 'GPAX คือเกรดเฉลี่ยสะสมจนถึงสิ้นภาคเรียนที่เลือก' : isAnnualHistory ? 'GPA คิดจากผลการเรียนของชั้นปีที่เลือกจนถึงภาคเรียนที่กรองไว้' : isAnnual ? 'ชั้นปีและ GPAX เป็นข้อมูลปัจจุบัน ส่วน GPA คิดเฉพาะปีที่เลือก' : 'ชั้นปีและ GPAX เป็นข้อมูลปัจจุบันของนิสิต'}</p>
    </>
}
