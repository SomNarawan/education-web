import { useEffect, useRef, useState } from 'react'
import { Alert, Button, Modal, Skeleton, Table } from 'antd'
import type { ColumnsType } from 'antd/es/table'
import { getDepartmentAdvisorReport } from '../../services/advisorSummaryService'
import type { AdvisorWarehouseBacklog } from '../../types/AdvisorSummary'

type CourseRow = AdvisorWarehouseBacklog['courses'][number]

const planLabels = [
    { key: 'on_plan', label: 'ตามแผน', color: '#64b396' },
    { key: 'off_plan', label: 'ไม่ตามแผน', color: '#f18484' },
    { key: 'unknown', label: 'รอประเมิน', color: '#94a3b8' },
] as const
const reasons = [['f', 'F'], ['w', 'W'], ['n', 'N'], ['unknown', 'ไม่ระบุ']] as const
const number = (count: number) => count.toLocaleString('th-TH')
const percent = new Intl.NumberFormat('th-TH', { style: 'percent', maximumFractionDigits: 1 })

function DepartmentReportContent({ report }: { report: AdvisorWarehouseBacklog }) {
    const columns: ColumnsType<CourseRow> = [
        { title: 'รายวิชา', key: 'subject', render: (_, row) => <>{row.subject_code} {row.subject_name}</> },
        { title: 'รุ่น', dataIndex: 'cohort_year', width: 80, render: (year: number) => String(year).slice(-2) },
        { title: 'รวม F / W / N', key: 'reasons', render: (_, row) =>
            reasons.filter(([key]) => row[key]).map(([key, label]) => `${label} ${number(row[key])}`).join(' + ') || '-' },
        { title: 'รวม (คน)', dataIndex: 'people', align: 'right', width: 100, render: number },
    ]

    return <div className="advisor-content">
        <section aria-labelledby="department-plan-heading">
            <h2 id="department-plan-heading">นิสิตตามแผนการเรียน</h2>
            <div className="advisor-current-total">กำลังศึกษา <strong>{number(report.enrolled)}</strong> คน</div>
            <div className="advisor-plan-bar" aria-hidden="true">
                {planLabels.map(({ key, color }) => <span key={key} style={{ flexGrow: report.students_by_plan_status[key], background: color }} />)}
            </div>
            <div className="advisor-plan-counts">
                {planLabels.map(({ key, label }) => {
                    const count = report.students_by_plan_status[key]
                    return <span key={key}>{label} <strong>{number(count)} คน</strong>{report.enrolled > 0 && <> ({percent.format(count / report.enrolled)})</>}</span>
                })}
            </div>
        </section>
        <section aria-labelledby="department-backlog-heading">
            <h2 id="department-backlog-heading">นิสิตตกค้างรายวิชา</h2>
            <p className="advisor-footnote">
                {report.academic_year ? `ข้อมูลถึงปีการศึกษา ${report.academic_year} · ` : ''}
                มีข้อมูลตรวจรายวิชาตามแผน {number(report.plan_coverage)} จาก {number(report.enrolled)} คน
            </p>
            {report.plan_coverage > 0 ? <Table<CourseRow>
                className="advisor-cohort-table"
                size="small"
                rowKey={row => `${row.subject_code}-${row.cohort_year}`}
                columns={columns}
                dataSource={report.courses}
                pagination={{ pageSize: 10, hideOnSinglePage: true }}
                scroll={{ x: 580 }}
                locale={{ emptyText: 'ไม่พบวิชาค้างในข้อมูลที่ตรวจได้' }}
            /> : <p>ยังไม่มีข้อมูลเพียงพอสำหรับแสดงวิชาค้างของภาควิชา</p>}
        </section>
    </div>
}

export default function DepartmentAdvisorReport({ ready }: { ready: boolean }) {
    const request = useRef<AbortController | null>(null)
    const [open, setOpen] = useState(false)
    const [loading, setLoading] = useState(false)
    const [report, setReport] = useState<AdvisorWarehouseBacklog | null>(null)
    const [failed, setFailed] = useState(false)

    useEffect(() => () => request.current?.abort(), [])

    const load = async () => {
        request.current?.abort()
        const controller = new AbortController()
        request.current = controller
        setLoading(true)
        setFailed(false)
        setReport(null)
        try {
            const data = await getDepartmentAdvisorReport(controller.signal)
            if (!controller.signal.aborted) setReport(data)
        } catch {
            if (!controller.signal.aborted) setFailed(true)
        } finally {
            if (!controller.signal.aborted) setLoading(false)
        }
    }

    return <>
        <Button disabled={!ready} onClick={() => { setOpen(true); void load() }}>ภาพรวมภาควิชา</Button>
        <Modal title="ภาพรวมภาควิชา" open={open} width={900} footer={null} destroyOnHidden
            onCancel={() => { request.current?.abort(); setOpen(false) }}>
            {loading && <Skeleton active />}
            {failed && <Alert type="error" showIcon title="โหลดรายงานภาควิชาไม่สำเร็จ"
                action={<Button size="small" onClick={() => void load()}>ลองใหม่</Button>} />}
            {report && <DepartmentReportContent report={report} />}
        </Modal>
    </>
}
