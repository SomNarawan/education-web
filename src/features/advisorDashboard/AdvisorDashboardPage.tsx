import { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react'
import type { CSSProperties, ReactNode } from 'react'
import { Link, Navigate, useSearchParams } from 'react-router-dom'
import { ArrowRightOutlined, CheckCircleOutlined, ClockCircleOutlined, ExpandOutlined, InfoCircleOutlined, RightOutlined, SearchOutlined, TeamOutlined } from '@ant-design/icons'
import { Alert, Button, message, Card, Col, Empty, Input, Modal, Progress, Row, Segmented, Select, Skeleton, Space, Table, Tag, Tooltip } from 'antd'
import type { ColumnsType } from 'antd/es/table'
import type { ColumnConfig } from '@ant-design/plots'
import { chartColors } from '../../config/appColors'
import { canViewDepartmentDashboard } from '../../config/appMode'
import type { AdvisorAcademicTerm, AdvisorHistoryStudent, AdvisorSummary, AdvisorSummaryBlock, AdvisorSummaryEntryYear, AdvisorSourceStatus, DashboardTerm, DepartmentAdvisorSummary, DepartmentDashboardScope, SummaryGpaxRanges, DashboardGpaxKey, AdvisorHistory } from '../../types/AdvisorSummary'
import GpaxIssueModal from './GpaxIssueModal'
import { useAdvisorHistory } from './useAdvisorHistory'
import RefreshButton from '../../components/custom/RefreshButton'
import { useAdvisorSummary } from './useAdvisorSummary'
import { useCmisStatus } from './useCmisStatus'
import { getAdvisorGpaxStudents, getAdvisorTermMissingStudents, getAdvisorTermStudents } from '../../services/advisorSummaryService'
import MissingResultModal from './MissingResultModal'
import OverDurationTag from './OverDurationTag'
import { admissionChannels, cohortStatusRows } from './cohortStatus'
import { assessedTermLabel, buildStackData, formatOffPlanShare, splitByFollowUp } from './planStatus'
import { latestResultTerm, termKey, termText, timelineSteps } from './termFilter'
import DepartmentFilterPanel from './DepartmentFilterPanel'
import { useDepartmentFilters } from './useDepartmentFilters'
import type { StackDatum, StackRow, StackSeries } from './planStatus'
import AdvisorStudentModal from './AdvisorStudentModal'
import { filterByPlan, overDurationStudents, type RosterPlanFilter } from './rosterFilter'
import CourseBacklog from './CourseBacklog'
import DepartmentAdvisorTrends from './DepartmentAdvisorTrends'
import { useAuth } from '../../hooks/useAuth'
import { registryStatusLabels } from './registryStatus'
import './advisorDashboard.css'

const Column = lazy(() => import('@ant-design/plots').then((module) => ({ default: module.Column })))
const gpaxRanges = [
    { key: 'range_3_25_4_00', label: '3.25 – 4.00', color: chartColors.gradeExcellent, text: '#17658d' },
    { key: 'range_2_00_3_24', label: '2.00 – 3.24', color: chartColors.gradeGood, text: '#337446' },
    { key: 'range_1_75_1_99', label: '1.75 – 1.99', color: chartColors.gradeBelowStandard, text: '#a94a13' },
    { key: 'range_0_00_1_74', label: '0.00 – 1.74', color: chartColors.gradeLow, text: '#ba3434' },
] as const
const noGpaxSeries = { key: 'no_gpax', label: 'ไม่มีค่า GPAX', color: '#94a3b8' }
const gradeTiers = [
    { key: 'honors', label: 'เกียรตินิยม', color: chartColors.gradeExcellent, text: '#17658d' },
    { key: 'normal', label: 'ปกติ', color: chartColors.gradeGood, text: '#337446' },
    { key: 'warning', label: 'เฝ้าระวัง', color: chartColors.gradeBelowStandard, text: '#a94a13' },
    { key: 'critical', label: 'วิกฤต', color: chartColors.gradeLow, text: '#ba3434' },
] as const
const unknownTier = { key: 'unknown' as const, label: 'ไม่ทราบระดับ', color: '#94a3b8' }
const statusSeries = [
    { key: 'studying', label: 'กำลังศึกษา', color: '#4f91db' },
    { key: 'graduated', label: 'จบการศึกษา', color: '#64b396' },
    { key: 'retired', label: 'พ้นสภาพ', color: '#de7a80' },
    { key: 'other', label: 'สถานะอื่น', color: '#94a3b8' },
]
const planSeries = [
    { key: 'on_plan', label: 'ตามแผน', color: '#64b396' },
    { key: 'off_plan', label: 'ไม่ตามแผน', color: '#f18484' },
    { key: 'retired', label: 'พ้นสภาพ', color: '#a65d68' },
    { key: 'unknown', label: 'รอประเมิน', color: '#94a3b8' },
] as const
const unavailableSeries = { key: 'curriculum_unavailable', label: 'โหลดข้อมูลหลักสูตรไม่ได้', color: '#cc9449' } as const
const curriculumMessage = 'ติดต่อ CMIS ไม่ได้ และยังไม่มีข้อมูลหลักสูตรที่บันทึกไว้ครบ ลองรีเฟรชอีกครั้งเมื่อเชื่อมต่อได้'
const PLAN_RULE = 'ตามแผน: ผ่านหรือกำลังเรียนวิชาที่ถึงกำหนดตามแผน • ไม่ตามแผน: มีวิชาที่ถึงกำหนดและยังไม่ผ่านหรือยังไม่ได้ลงทะเบียน อ้างอิงสถานะของภาคเรียนใน Data Warehouse'
const number = (value: number) => value.toLocaleString('th-TH')
const assessedKeys = ['on_plan', 'off_plan']
const cohortLabel = (year: number) => `เข้าศึกษาปี ${year + 543}`
const percent = (value: number, total: number) => total > 0 ? Math.round(value / total * 100) : 0
const planShare = new Intl.NumberFormat('th-TH', { style: 'percent', maximumFractionDigits: 1 })

function ChartModal({ title, open, onClose, children }: { title: string; open: boolean; onClose: () => void; children: ReactNode }) {
    return (
        <Modal
            title={title}
            open={open}
            onCancel={onClose}
            footer={null}
            width="min(1200px, calc(100vw - 32px))"
            centered
            destroyOnHidden
            className="advisor-chart-modal"
        >
            {children}
        </Modal>
    )
}

function ExpandChartButton({ title, onClick }: { title: string; onClick: () => void }) {
    return (
        <Tooltip title="ขยายกราฟ">
            <Button
                size="small"
                icon={<ExpandOutlined />}
                aria-label={`ขยายกราฟ ${title}`}
                onClick={onClick}
            >
                ขยาย
            </Button>
        </Tooltip>
    )
}

function SectionCard({ title, description, extra, expandable = false, children }: { title: string; description?: string; extra?: ReactNode; expandable?: boolean; children: ReactNode }) {
    const [expanded, setExpanded] = useState(false)
    return <Card className="advisor-section">
        <div className="advisor-section-heading"><div><h2>{title}</h2>{description && <p>{description}</p>}</div>
            <Space>{extra}{expandable && <ExpandChartButton title={title} onClick={() => setExpanded(true)} />}</Space>
        </div>
        {children}
        {expandable && <ChartModal title={title} open={expanded} onClose={() => setExpanded(false)}>
            {description && <p className="advisor-modal-description">{description}</p>}
            {children}
        </ChartModal>}
    </Card>
}

interface StackChartProps {
    title: string
    rows: StackRow[]
    series: StackSeries[]
    percentBase?: 'category' | 'all'
    percentKeys?: string[]
    defaultMode?: 'count' | 'percent'
    percentLabel?: string
    axisLabel?: (category: string) => string
    caption?: ReactNode
    note?: string
}

function ChartPlot({ config, expanded }: { config: ColumnConfig; expanded: boolean }) {
    const container = useRef<HTMLDivElement>(null)
    const [ready, setReady] = useState(() => expanded || typeof IntersectionObserver === 'undefined')

    useEffect(() => {
        if (ready || !container.current) return
        const observer = new IntersectionObserver(([entry]) => {
            if (entry.isIntersecting) {
                setReady(true)
                observer.disconnect()
            }
        }, { rootMargin: '300px' })
        observer.observe(container.current)
        return () => observer.disconnect()
    }, [ready])

    const height = expanded ? 460 : 270
    return <div ref={container} style={{ minHeight: height }}>
        {ready && <Suspense fallback={<Skeleton active paragraph={{ rows: 5 }} />}>
            <Column {...config} height={height} />
        </Suspense>}
    </div>
}

function StackChart({ title, rows, series, percentBase = 'category', percentKeys, defaultMode = 'count', percentLabel, axisLabel, caption, note }: StackChartProps) {
    const [mode, setMode] = useState<string>(defaultMode)
    const [expanded, setExpanded] = useState(false)
    if (!rows.some((row) => series.some((item) => (row.counts[item.key] ?? 0) > 0))) {
        return <div className="advisor-chart-empty"><Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="ไม่มีนิสิตกลุ่มนี้" /></div>
    }
    const chart = buildStackData(rows, series, { mode: mode === 'percent' ? 'percent' : 'count', percentBase, percentKeys })
    const excluded = series.filter((item) => !chart.series.includes(item))
        .map((item) => ({ label: item.label, count: rows.reduce((sum, row) => sum + (row.counts[item.key] ?? 0), 0) }))
        .filter((item) => item.count > 0)
    const categoryLabel = (category: string) => {
        const label = axisLabel?.(category) ?? category
        return chart.unassessable.includes(category) ? `${label} (-)` : label
    }
    const config: ColumnConfig = {
        data: chart.data, xField: 'category', yField: mode === 'percent' ? 'percent' : 'count', colorField: 'series', stack: true,
        height: 270, autoFit: true,
        scale: { color: { domain: chart.series.map((item) => item.label), range: chart.series.map((item) => item.color) }, ...(mode === 'percent' ? { y: { domain: [0, 100] } } : { y: { tickCount: chart.countTicks } }) },
        legend: false,
        axis: { x: { title: false, ...((axisLabel || chart.unassessable.length > 0) && { labelFormatter: categoryLabel, labelAutoRotate: false }) }, y: { title: mode === 'percent' ? 'ร้อยละ (%)' : 'จำนวน (คน)', labelFormatter: mode === 'percent' ? (value: string) => `${value}%` : undefined } },
        style: { maxWidth: 44 },
        tooltip: { items: [(datum: StackDatum) => ({ name: datum.series, value: datum.count == null ? 'ไม่มีข้อมูล' : `${number(datum.count)} จาก ${number(datum.total)} คน (${datum.percent.toFixed(1)}%)` })] },
    }
    const renderChart = (large: boolean) => (
        <div className="advisor-chart">
            {caption}
            <div className="advisor-chart-toolbar">
                <div className="advisor-legend">{chart.series.map((item) => <span key={item.key}><i style={{ background: item.color }} />{item.label}</span>)}</div>
                <Space size={8}>
                    <Segmented size="small" aria-label={`หน่วยแสดงกราฟ ${title}`} value={mode} onChange={setMode} options={[{ label: 'คน', value: 'count' }, { label: '%', value: 'percent' }]} />
                    {!large && <ExpandChartButton title={title} onClick={() => setExpanded(true)} />}
                </Space>
            </div>
            {mode === 'percent' && <p className="advisor-chart-unit">{percentLabel ?? (percentBase === 'all' ? 'ร้อยละของนิสิตทั้งหมดที่ระบุชั้นปี' : 'ร้อยละของนิสิตภายในแต่ละปีที่เข้าศึกษา')}</p>}
            <ChartPlot config={config} expanded={large} />
            {excluded.length > 0 && <p className="advisor-footnote">ไม่รวมในเปอร์เซ็นต์: {excluded.map((item) => `${item.label} ${number(item.count)} คน`).join(' · ')}</p>}
        </div>
    )
    return <>
        {renderChart(false)}
        <ChartModal title={title} open={expanded} onClose={() => setExpanded(false)}>
            {renderChart(true)}
            <p className="advisor-footnote">ชี้ที่แท่งกราฟเพื่อดูจำนวนคนและร้อยละ</p>
            {note && <p className="advisor-footnote"><InfoCircleOutlined /> {note}</p>}
        </ChartModal>
    </>
}

function GpaxChart<T extends { entry_year: number }>({ title, rows, pick, snapshotTiers = false }: { title: string; rows: T[]; pick: (row: T) => SummaryGpaxRanges; snapshotTiers?: boolean }) {
    const populated = rows.filter((row) => Object.values(pick(row)).some((count) => (count ?? 0) > 0))
    const categories = snapshotTiers ? gradeTiers : gpaxRanges
    const missing = snapshotTiers ? unknownTier : noGpaxSeries
    return <StackChart title={title} rows={populated.map((row) => ({ category: String(row.entry_year + 543), counts: pick(row) }))}
        note="GPAX 0.00 อาจเกิดจากยังไม่ได้นำเข้าเกรด ควรตรวจสอบข้อมูลก่อนตีความช่วงผลการเรียน"
        series={[...categories, ...(populated.some((row) => (pick(row)[snapshotTiers ? 'unknown' : 'no_gpax'] ?? 0) > 0) ? [missing] : [])]} />
}

function GraduatedGpaxCard({ rows, throughTerm, term, snapshotTiers }: { rows: AdvisorSummaryEntryYear[]; throughTerm?: AdvisorSummary['graduated_gpax_through_term']; term?: DashboardTerm; snapshotTiers?: boolean }) {
    const title = 'GPAX สะสมของนิสิตที่จบการศึกษา'
    const total = throughTerm?.total ?? rows.reduce((sum, row) => sum + row.graduated, 0)
    const description = term && throughTerm
        ? `นิสิตที่จบการศึกษาสะสมถึง${termText(term)} ${number(total)} คน · แยกตามปีที่เข้าศึกษา`
        : term ? `นิสิตที่จบการศึกษาใน${termText(term)} แยกตามปีที่เข้าศึกษา` : 'นิสิตที่จบการศึกษา แยกตามปีที่เข้าศึกษา'

    return <SectionCard title={title} description={description}>
        {total === 0 ? <Empty description={term ? 'ยังไม่มีนิสิตที่จบการศึกษาตามตัวกรองที่เลือก' : 'ยังไม่มีนิสิตที่จบการศึกษา'} />
            : <GpaxChart title={title} rows={throughTerm?.by_entry_year ?? rows} pick={(row) => row.graduated_gpax} snapshotTiers={snapshotTiers} />}
    </SectionCard>
}

function PendingPanel({ title, block, children }: { title: string; block: AdvisorSummaryBlock; children: ReactNode }) {
    return <div className="advisor-pending"><span className="advisor-pending-icon"><ClockCircleOutlined /></span>
        <div><h3>{title}</h3><Tag>{block.available ? 'รอแสดงผล' : 'ข้อมูลยังไม่พร้อม'}</Tag><p>{children}</p></div>
    </div>
}

interface AdvisorTermRow extends AdvisorAcademicTerm { total: number }

interface TermView {
    term: AdvisorAcademicTerm
    only: 'off_plan' | 'all' | 'missing'
    students: AdvisorHistoryStudent[] | null
}

function AnnualReport({ history, pastTerm }: { history: AdvisorHistory; pastTerm?: DashboardTerm }) {
    const [detailYear, setDetailYear] = useState<number | null>(null)
    const groups = history.gpa_by_study_year.toSorted((a, b) => a.study_year - b.study_year)
    const selected = groups.find((group) => group.study_year === detailYear)
    return <SectionCard title="ผลการเรียนตามชั้นปี" description={`GPA แต่ละชั้นปีคำนวณถ่วงน้ำหนักตามหน่วยกิต รวมภาคฤดูร้อน${pastTerm ? ` · ข้อมูลถึง${termText(pastTerm)}` : ''}`}>
        {groups.length === 0 ? <Empty description="ยังไม่มีผลการเรียนตามชั้นปี" /> : <div className="advisor-annual-years">
            {groups.map(({ study_year, cohorts }) => {
                const title = `GPA ชั้นปีที่ ${study_year}`
                return <section className="advisor-annual-year" key={study_year} aria-label={title}>
                    <h3>{title}</h3>
                    <StackChart title={title} series={[...gpaxRanges]} rows={cohorts.map((cohort) => ({ category: String(cohort.entry_year + 543), counts: cohort.ranges }))} />
                    <Button disabled={!cohorts.length} onClick={() => setDetailYear(study_year)}>ดูรายชื่อชั้นปีที่ {study_year}</Button>
                </section>
            })}
        </div>}
        {selected && <AdvisorStudentModal key={selected.study_year} title={`GPA ชั้นปีที่ ${selected.study_year}`}
            students={selected.cohorts.flatMap((cohort) => cohort.students)} gradeContext={pastTerm ? 'annual-history' : 'annual'} onClose={() => setDetailYear(null)} />}
    </SectionCard>
}

function TermReport({ history, scope, selectedTerm }: { history: AdvisorHistory; scope?: DepartmentDashboardScope; selectedTerm?: DashboardTerm }) {
    const [termView, setTermView] = useState<TermView | null>(null)
    const requestSequence = useRef(0)
    const [selectedYear, setSelectedYear] = useState<number | 'all'>()
    const allTerms = history.academic_terms.toSorted((a, b) => a.academic_year - b.academic_year || a.semester_order - b.semester_order)
    const years = [...new Set([...allTerms.map((term) => term.academic_year), ...(selectedTerm ? [selectedTerm.academicYear] : [])])].sort((a, b) => b - a)
    const advisorYear = selectedYear === 'all' || (selectedYear !== undefined && years.includes(selectedYear)) ? selectedYear : years[0]
    const year = scope ? selectedTerm?.academicYear ?? 'all' : advisorYear
    const terms = year === 'all' ? allTerms : allTerms.filter((term) => term.academic_year === year)
    const axisLabels = new Map(terms.map((term, index) => {
        const firstOfYear = term.academic_year !== terms[index - 1]?.academic_year
        const yearLabel = firstOfYear ? String(term.academic_year + 543) : ''
        return [term.term_label, year === 'all' ? yearLabel : term.semester_name]
    }))
    const closeTerm = () => {
        requestSequence.current++
        setTermView(null)
    }
    const openTerm = async (term: AdvisorAcademicTerm, only: TermView['only']) => {
        const request = ++requestSequence.current
        setTermView({ term, only, students: null })
        try {
            const load = only === 'missing' ? getAdvisorTermMissingStudents : getAdvisorTermStudents
            const students = await load(term.academic_year, term.semester_order, scope)
            if (request === requestSequence.current) setTermView({ term, only, students })
        } catch {
            if (request === requestSequence.current) {
                void message.error('โหลดรายชื่อนิสิตของภาคนี้ไม่สำเร็จ')
                setTermView(null)
            }
        }
    }
    const termRows = terms.map((term) => ({
        ...term,
        total: term.result_count ?? term.on_plan + term.off_plan + term.unknown + (term.curriculum_unavailable ?? 0),
    }))
    const hasRegistry = terms.some(term => term.registry_counts !== undefined)
    const hasUnavailable = terms.some(term => term.curriculum_unavailable)
    const columns: ColumnsType<AdvisorTermRow> = [
        { title: 'ภาคเรียน', key: 'term', render: (_, term) => `${term.semester_name} ${term.academic_year + 543}` },
        ...(hasRegistry ? [{ title: 'สภาพนิสิต', key: 'registry', width: 190, render: (_: unknown, term: AdvisorTermRow) => term.registry_counts ?
            <div className="advisor-registry-counts">
                <strong>ทั้งหมด {number(Object.values(term.registry_counts).reduce((sum, count) => sum + count, 0))} คน</strong>
                {Object.entries(registryStatusLabels).map(([status, label]) => {
                    const count = term.registry_counts?.[status as keyof typeof registryStatusLabels] ?? 0
                    return count > 0 ? <span key={status}>{label} <strong>{number(count)}</strong></span> : null
                })}
            </div> : '—' }] : []),
        { title: 'มีผลการเรียน (คน)', dataIndex: 'total', align: 'right', render: number },
        { title: 'ตามแผน', dataIndex: 'on_plan', align: 'right' },
        { title: 'ไม่ตามแผน', dataIndex: 'off_plan', align: 'right', render: (_, term) => term.off_plan === 0 ? (term.on_plan > 0 ? '0 (0%)' : '-') :
            <Button type="link" danger size="small" className="advisor-off-plan-count" aria-label={`ดูนิสิตไม่ตามแผน ${term.term_label} ${number(term.off_plan)} จาก ${number(term.on_plan + term.off_plan)} คนที่ประเมินได้`}
                onClick={() => void openTerm(term, 'off_plan')}>{number(term.off_plan)} ({formatOffPlanShare(term.on_plan, term.off_plan)})</Button> },
        { title: 'รอประเมิน', dataIndex: 'unknown', align: 'right' },
        ...(hasUnavailable ? [{ title: unavailableSeries.label, dataIndex: unavailableSeries.key, render: (count?: number) => number(count ?? 0) }] : []),
        { title: 'ไม่พบผลการเรียน', key: 'no_result', align: 'right', render: (_, term) => term.no_result_count == null ? '-' : term.no_result_count === 0 ? 0 :
            <Button type="link" size="small" className="advisor-off-plan-count" aria-label={`ดูนิสิตที่ไม่พบผลการเรียน ${term.term_label} ${number(term.no_result_count)} คน`}
                onClick={() => void openTerm(term, 'missing')}>{number(term.no_result_count)}</Button> },
        { title: 'รายชื่อ', key: 'detail', render: (_, term) => <Button type="link" size="small" aria-label={`ดูรายชื่อทั้งภาค ${term.term_label}`}
            onClick={() => void openTerm(term, 'all')}>ดูรายชื่อทั้งภาค</Button> },
    ]
    const students = termView?.students ?? null
    const termStudents = termView?.only === 'off_plan' ? students?.filter((student) => student.plan_status === 'off_plan') ?? null : students
    const title = 'สถานะตามแผนเมื่อสิ้นภาคเรียน'
    const countsByTerm = <ul className="advisor-term-counts">{termRows.map((term) =>
        <li key={term.term_label}>{term.semester_name}{year === 'all' ? ` ${term.academic_year + 543}` : ''} <strong>{number(term.total)} คน</strong></li>)}</ul>
    const countLabel = 'จำนวนนิสิตที่มีข้อมูลผลการเรียนในแต่ละภาค'
    const caption = year === 'all' ? <details className="advisor-term-caption"><summary>{countLabel}</summary>{countsByTerm}</details>
        : <div className="advisor-term-caption">{countLabel}{countsByTerm}</div>
    return <SectionCard title={title} description={hasRegistry ? 'สภาพนิสิตตามทะเบียนของแต่ละภาคเรียน และสถานะตามแผนของนิสิตที่กำลังศึกษาในภาคนั้น' : 'ดูว่านิสิตเรียนตามแผนหรือไม่ โดยใช้ผลการเรียนจนถึงสิ้นภาคนั้น'} extra={
        !scope && years.length > 0 && <Select aria-label="กรองปีการศึกษาย้อนหลัง" value={year} onChange={setSelectedYear} style={{ width: '12rem' }}
            options={[...years.map((value) => ({ label: `ปีการศึกษา ${value + 543}`, value })), { label: 'ทุกปีการศึกษา', value: 'all' as const }]} />
    }>
        {terms.length === 0 ? <Empty description="ยังไม่มีผลการเรียนรายภาค" /> : <>
            <div className="advisor-report-pair advisor-report-term">
                <Table<AdvisorTermRow> key={year} className="advisor-cohort-table" rowKey={(term) => `${term.academic_year}-${term.semester_order}`}
                    columns={columns} dataSource={termRows.toReversed()} size="middle" scroll={{ x: hasRegistry ? 1110 : 920 }}
                    pagination={{ pageSize: 8, showSizeChanger: false, hideOnSinglePage: true }} />
                <StackChart title={title} caption={caption} defaultMode="percent" percentKeys={assessedKeys} percentLabel="ร้อยละของนิสิตที่ประเมินได้ในภาคนั้น"
                    axisLabel={(category) => axisLabels.get(category) ?? category} series={[...planSeries.filter((item) => item.key !== 'retired'), ...(hasUnavailable ? [unavailableSeries] : [])]}
                    rows={terms.map((term) => ({ category: term.term_label, counts: { on_plan: term.on_plan, off_plan: term.off_plan, unknown: term.unknown, curriculum_unavailable: term.curriculum_unavailable ?? 0 } }))} />
            </div>
            {terms.some(term => term.incomplete_curriculum) && <p className="advisor-footnote">{curriculumMessage}</p>}
            <p className="advisor-footnote">“รอประเมิน” คือ{hasRegistry ? 'นิสิตที่กำลังศึกษาในภาคนั้น' : 'นิสิตที่มีข้อมูลผลการเรียนในภาคนั้น'} แต่ข้อมูลยังไม่พอที่จะเทียบกับแผนการเรียน</p>
            <p className="advisor-footnote">“ไม่พบผลการเรียน” คือนิสิตที่{hasRegistry ? 'มีสถานภาพกำลังศึกษาในภาคนั้น' : 'ตอนนี้กำลังศึกษาและเข้าเรียนแล้วในปีนั้น'} แต่ยังไม่พบผลการเรียนของภาคนั้นในระบบ</p>
        </>}
        {termView?.only === 'missing' && <MissingResultModal termLabel={termView.term.term_label} students={termView.students} registryAtTerm={termView.term.registry_counts !== undefined} onClose={closeTerm} />}
        <AdvisorStudentModal key={`term-${termView?.only}-${termView?.term.term_label}`}
            title={termView ? `${termView.only === 'off_plan' ? 'นิสิตไม่ตามแผน' : 'รายชื่อนิสิต'} · ปีการศึกษา ${termView.term.term_label}` : ''}
            students={termView?.only === 'missing' ? null : termStudents} loading={termView !== null && termView.only !== 'missing' && students === null} gradeContext="term" showPending={termView?.only === 'off_plan'}
            pendingTermLabel={termView?.only === 'off_plan' ? `ปีการศึกษา ${termView.term.term_label}` : undefined} onClose={closeTerm} />
    </SectionCard>
}

function HistoryReport({ state, scope, between, selectedTerm }: { state: ReturnType<typeof useAdvisorHistory>; scope?: DepartmentDashboardScope; between?: ReactNode; selectedTerm?: DashboardTerm }) {
    const { history, loading, loadError, load } = state
    if (loadError) return <><Alert type="error" showIcon title={loadError} action={<Button size="small" onClick={() => void load()}>ลองใหม่</Button>} />{between}</>
    if (!history) return <><Skeleton active={loading} paragraph={{ rows: 6 }} />{between}</>
    return <>
        <TermReport history={history} scope={scope} selectedTerm={selectedTerm} />
        {between}
        <AnnualReport history={history} pastTerm={scope?.term} />
        <p className="advisor-footnote">มีประวัติเกรด {number(history.history_coverage.with_grades)} คน · ยังไม่มีประวัติเกรด {number(history.history_coverage.without_grades)} คน</p>
    </>
}

function CohortSection({ summary, showStatusChart = true, allowEntryYearFilter = true, pastTerm }: { summary: AdvisorSummary; showStatusChart?: boolean; allowEntryYearFilter?: boolean; pastTerm?: DashboardTerm }) {
    const [detail, setDetail] = useState<AdvisorSummaryEntryYear | null>(null)
    const [offPlanCohort, setOffPlanCohort] = useState<AdvisorSummaryEntryYear | null>(null)
    const [entryYear, setEntryYear] = useState<number | 'all'>('all')
    const rows = !allowEntryYearFilter || entryYear === 'all' ? summary.by_entry_year : summary.by_entry_year.filter((row) => row.entry_year === entryYear)
    const cohortStudentIds = new Set(offPlanCohort?.students.map((student) => student.id) ?? [])
    const offPlanStudents = offPlanCohort === null ? null : summary.off_plan_students.filter((student) => cohortStudentIds.has(student.id))
    const planAvailable = summary.blocks.plan_status.available
    const hasUnavailable = rows.some(row => row.plan.curriculum_unavailable)
    const gradeOnlyHistory = !!pastTerm && !summary.registry_at_term
    const columns: ColumnsType<AdvisorSummaryEntryYear> = [
        { title: 'ปีที่เข้าศึกษา', dataIndex: 'entry_year', fixed: 'left', width: 120, render: (year: number) => <strong>{year + 543}</strong>, sorter: (a, b) => a.entry_year - b.entry_year },
        { title: 'ทั้งหมด', dataIndex: 'total', align: 'right', sorter: (a, b) => a.total - b.total },
        { title: gradeOnlyHistory ? 'มีผลการเรียน' : 'กำลังศึกษา', dataIndex: 'studying', align: 'right' },
        { title: <Tooltip title={PLAN_RULE}>ตามแผน <InfoCircleOutlined /></Tooltip>, key: 'on_plan', align: 'right', render: (_, row) => planAvailable ? row.plan.on_plan : '—' },
        { title: 'ไม่ตามแผน', key: 'off_plan', align: 'right', render: (_, row) => !planAvailable ? '—' : row.plan.off_plan === 0 ? 0 : <Tooltip title="ดูรายชื่อและวิชาที่ยังค้างของรุ่นนี้"><Button danger type="link" size="small" className="advisor-off-plan-count" aria-label={`ดูนิสิตไม่ตามแผน · ${cohortLabel(row.entry_year)} ${number(row.plan.off_plan)} คน`} onClick={() => setOffPlanCohort(row)}>{number(row.plan.off_plan)}</Button></Tooltip> },
        { title: 'รอประเมินแผน', key: 'unknown', align: 'right', render: (_, row) => row.plan.unknown },
        ...(!gradeOnlyHistory ? [
            { title: 'จบการศึกษา', dataIndex: 'graduated', align: 'right' as const },
            { title: 'พ้นสภาพ', dataIndex: 'retired', align: 'right' as const },
            { title: 'อื่น ๆ', dataIndex: 'other', align: 'right' as const },
        ] : []),
        ...(hasUnavailable ? [{ title: unavailableSeries.label, key: unavailableSeries.key, render: (_: unknown, row: AdvisorSummaryEntryYear) => number(row.plan.curriculum_unavailable ?? 0) }] : []),
        { title: 'รายชื่อในรุ่น', key: 'detail', width: 112, align: 'left', render: (_, row) =>
            <Button type="link" className="advisor-cohort-roster" aria-haspopup="dialog"
                aria-label={`ดูรายชื่อนิสิตที่${cohortLabel(row.entry_year)}`} onClick={() => setDetail(row)}>
                <span>ดูรายชื่อ</span><RightOutlined aria-hidden="true" />
            </Button> },
    ]
    const totals = rows.reduce((sum, row) => sum.map((value, index) => value + [row.total, row.studying, row.plan.on_plan, row.plan.off_plan, row.plan.unknown, row.graduated, row.retired, row.other][index]), Array<number>(gradeOnlyHistory ? 5 : 8).fill(0))
    const cohortTitle = gradeOnlyHistory ? 'ผลการเรียนของนิสิตแยกตามปีที่เข้าศึกษา' : 'สถานะนิสิตแยกตามปีที่เข้าศึกษา'
    const gpaxTitle = pastTerm ? `GPAX สะสม ณ สิ้น${termText(pastTerm)}` : 'GPAX สะสมของนิสิตปัจจุบัน'
    return <div className="advisor-content"><SectionCard title={cohortTitle} description={pastTerm ? `${gradeOnlyHistory ? 'นิสิตที่มีผลการเรียนใน' : 'สภาพนิสิต ณ สิ้น'}${termText(pastTerm)} แยกตามรุ่นที่เข้าศึกษา` : 'สถานะล่าสุดของนิสิตที่เริ่มเรียนในปีเดียวกัน'} extra={allowEntryYearFilter && <Space wrap>
        <Select aria-label="กรองปีการศึกษาที่เข้าศึกษา" value={entryYear} onChange={setEntryYear} style={{ width: '12rem' }}
            options={[...summary.by_entry_year.toSorted((a, b) => b.entry_year - a.entry_year).map((row) => ({ label: `ปีการศึกษา ${row.entry_year + 543}`, value: row.entry_year })), { label: 'ทุกปีการศึกษา', value: 'all' as const }]} /></Space>
    }>
        <div className={showStatusChart ? 'advisor-report-pair advisor-report-cohort' : 'advisor-report-pair'}>
            {showStatusChart && <StackChart title={entryYear === 'all' ? 'นิสิตแยกตามปีที่เข้าศึกษา' : `นิสิต${cohortLabel(entryYear)}`} rows={rows.map((row) => ({ category: String(row.entry_year + 543), counts: { ...row.plan, graduated: row.graduated, retired: row.retired, other: row.other } }))} percentKeys={assessedKeys} percentLabel="ร้อยละของนิสิตที่ประเมินได้ในแต่ละปีที่เข้าศึกษา" series={[...planSeries, ...(hasUnavailable ? [unavailableSeries] : []), { key: 'graduated', label: 'จบการศึกษา', color: '#4f91db' }, { key: 'other', label: 'สถานะอื่น', color: '#cbd5e1' }]} />}
            <Table<AdvisorSummaryEntryYear> className="advisor-cohort-table" rowKey="entry_year" size="middle" columns={columns} dataSource={rows} pagination={false} scroll={{ x: 950 }}
                summary={() => <Table.Summary.Row><Table.Summary.Cell index={0}><strong>รวม</strong></Table.Summary.Cell>{totals.map((value, index) => <Table.Summary.Cell key={index} index={index + 1} align="right"><strong>{!planAvailable && (index === 2 || index === 3) ? '—' : number(value)}</strong></Table.Summary.Cell>)}{hasUnavailable && <Table.Summary.Cell index={totals.length + 1}><strong>{number(rows.reduce((sum, row) => sum + (row.plan.curriculum_unavailable ?? 0), 0))}</strong></Table.Summary.Cell>}</Table.Summary.Row>} />
        </div>
        <p className="advisor-footnote">กดตัวเลข “ไม่ตามแผน” เพื่อดูรายชื่อและรายการค้างของรุ่นนั้น • {pastTerm ? 'ประเมินจากผลการเรียนถึงภาคที่เลือก' : 'ตามแผน/ไม่ตามแผนของรุ่นนับเฉพาะนิสิตที่ยังกำลังศึกษาในปัจจุบัน (รุ่นที่จบแล้วจึงเป็น 0)'} • รอประเมินแผน = ข้อมูลยังไม่พอที่จะเทียบกับเกณฑ์ของหลักสูตร</p>
        <AdvisorStudentModal key={detail?.entry_year ?? 'closed'} title={detail ? cohortLabel(detail.entry_year) : ''} students={detail?.students ?? null} gradeContext={pastTerm ? 'term' : 'current'} onClose={() => setDetail(null)} />
        <AdvisorStudentModal key={`off-plan-${offPlanCohort?.entry_year ?? 'closed'}`} title={offPlanCohort ? `นิสิตที่ยังไม่ตามแผน · ${cohortLabel(offPlanCohort.entry_year)}` : ''} students={offPlanStudents} showPending pendingTermLabel={pastTerm ? termText(pastTerm) : undefined} onClose={() => setOffPlanCohort(null)} />
    </SectionCard>
        <Row gutter={[20, 20]}>
            <Col xs={24} xl={gradeOnlyHistory ? 24 : 12}><SectionCard title={gpaxTitle} description={gradeOnlyHistory ? 'นิสิตที่มีผลการเรียนในภาคที่เลือก • เปรียบเทียบจำนวนหรือร้อยละได้' : 'นิสิตที่กำลังศึกษา • เปรียบเทียบจำนวนหรือร้อยละได้'}><GpaxChart title={gpaxTitle} rows={rows} pick={(row) => row.gpax} snapshotTiers={summary.snapshot_grade_tiers} /></SectionCard></Col>
            {!gradeOnlyHistory && <Col xs={24} xl={12}><GraduatedGpaxCard rows={rows} throughTerm={summary.graduated_gpax_through_term} term={pastTerm} snapshotTiers={summary.snapshot_grade_tiers} /></Col>}
        </Row>
    </div>
}

function CohortStatusSection({ cohorts, pastTerm, registryAtTerm }: { cohorts: AdvisorSummaryEntryYear[]; pastTerm?: DashboardTerm; registryAtTerm?: boolean }) {
    const [channel, setChannel] = useState('')
    const channels = admissionChannels(cohorts)
    return <SectionCard title="ผลตามรุ่น" description={pastTerm ? `${registryAtTerm ? 'สภาพนิสิต ณ สิ้น' : 'นิสิตที่มีผลการเรียนใน'}${termText(pastTerm)} • หนึ่งแท่งคือหนึ่งปีที่เข้าศึกษา` : 'สถานะทะเบียนของนิสิตแต่ละรุ่น • หนึ่งแท่งคือหนึ่งปีที่เข้าศึกษา'} extra={
        <Space wrap><Select aria-label="กรองช่องทางรับเข้า" value={channel} onChange={setChannel} style={{ minWidth: 200 }}
            options={[{ value: '', label: 'ทุกช่องทางรับเข้า' }, ...channels.map((name) => ({ value: name, label: name }))]} /></Space>
    }>
        <StackChart key={channel} title="ผลตามรุ่น" rows={cohortStatusRows(cohorts, channel || undefined)} series={pastTerm && !registryAtTerm ? [{ ...statusSeries[0], label: 'มีผลการเรียน' }] : statusSeries} />
    </SectionCard>
}

function DepartmentAdvisorBreakdown({ rows, cohorts, offPlanStudents, pastTerm, registryAtTerm }: {
    rows: DepartmentAdvisorSummary[]
    cohorts: AdvisorSummaryEntryYear[]
    offPlanStudents: AdvisorHistoryStudent[]
    pastTerm?: DashboardTerm
    registryAtTerm?: boolean
}) {
    const [selected, setSelected] = useState<DepartmentAdvisorSummary | null>(null)
    const [search, setSearch] = useState('')
    const [planFilter, setPlanFilter] = useState<RosterPlanFilter>('all')
    const [page, setPage] = useState(1)
    const offPlanIds = useMemo(() => new Set(offPlanStudents.map(student => student.id)), [offPlanStudents])
    const advisorName = (row: DepartmentAdvisorSummary) => row.teacher_full_name || row.teacher_id || 'ยังไม่ได้กำหนดอาจารย์ที่ปรึกษา'
    const query = search.trim().toLocaleLowerCase('th-TH')
    const advisees = selected === null ? [] : cohorts.flatMap(cohort => cohort.students.filter(student =>
        student.teacher_id === selected.teacher_id && student.status === 'studying'))
    const roster = filterByPlan(advisees, planFilter).filter(student =>
        student.student_code.includes(query) || student.full_name_th.toLocaleLowerCase('th-TH').includes(query))
    const openRoster = (row: DepartmentAdvisorSummary, filter: RosterPlanFilter = 'all') => {
        setSearch('')
        setPlanFilter(filter)
        setPage(1)
        setSelected(row)
    }
    const breakdownSeries = [
        ...planSeries.filter(item => item.key !== 'retired'),
        ...(rows.some(row => row.plan.curriculum_unavailable) ? [unavailableSeries] : []),
    ]

    const columns: ColumnsType<DepartmentAdvisorSummary> = [
        { title: 'อาจารย์ที่ปรึกษา', key: 'advisor', render: (_, row) =>
            <Button type="link" className="advisor-off-plan-count" onClick={() => openRoster(row)}>{advisorName(row)}</Button> },
        { title: pastTerm ? (registryAtTerm ? 'นิสิตที่กำลังศึกษา' : 'มีผลการเรียน') : 'นิสิตปัจจุบัน',
            dataIndex: 'studying', align: 'right', render: (total: number) => <strong>{number(total)}</strong> },
        { title: 'สัดส่วนสถานะตามแผนการเรียน', key: 'plan', width: '38%',
            sorter: (a, b) => a.plan.off_plan - b.plan.off_plan,
            showSorterTooltip: { title: 'เรียงตามจำนวนที่ยังไม่ตามแผน' },
            render: (_, row) => {
                const segments = breakdownSeries.filter(item => (row.plan[item.key] ?? 0) > 0)
                if (row.studying === 0 || segments.length === 0) return '—'
                return <div className="advisor-breakdown-bar">
                    {segments.map(item => {
                        const count = row.plan[item.key] ?? 0
                        const share = planShare.format(count / row.studying)
                        const label = `${item.label} ${number(count)} คน (${share})`
                        return <Tooltip key={item.key} title={label} trigger={['hover', 'focus']}>
                            <button type="button" className="advisor-breakdown-segment"
                                style={{ flexGrow: count, background: item.color }}
                                aria-label={`${advisorName(row)}: ${label} ดูรายชื่อ`}
                                onClick={() => openRoster(row, item.key)}>
                                <span>{count === row.studying ? `${item.label}ทั้งหมด` : share}</span>
                            </button>
                        </Tooltip>
                    })}
                </div>
            } },
    ]

    return <SectionCard title="นิสิตแยกตามอาจารย์ที่ปรึกษา" description={`${pastTerm ? `${registryAtTerm ? 'นิสิตที่กำลังศึกษา ณ สิ้น' : 'นิสิตที่มีผลการเรียนใน'}${termText(pastTerm)} จัดกลุ่มตามอาจารย์ที่ปรึกษาในภาคนั้น` : 'นับเฉพาะนิสิตที่กำลังศึกษา'} กดชื่ออาจารย์เพื่อดูนิสิตทั้งหมด หรือกดช่วงสีเพื่อดูรายชื่อตามสถานะ`}>
        <div className="advisor-legend advisor-breakdown-legend">
            {breakdownSeries.map(item => <span key={item.key}><i style={{ background: item.color }} />{item.label}</span>)}
        </div>
        <Table className="advisor-cohort-table" rowKey={row => row.teacher_id ?? ''}
            size="small" dataSource={rows} columns={columns} scroll={{ x: 680 }}
            pagination={{ pageSize: 8, hideOnSinglePage: true, showSizeChanger: false }}
            locale={{ emptyText: pastTerm && !registryAtTerm ? 'ไม่พบนิสิตที่มีผลการเรียนในภาคนี้' : 'ไม่พบนิสิตที่กำลังศึกษา' }} />
        <Modal open={selected !== null} onCancel={() => setSelected(null)} footer={null}
            title={selected?.teacher_id ? `นิสิตในที่ปรึกษาของ ${advisorName(selected)}` : 'นิสิตที่ยังไม่ได้กำหนดอาจารย์ที่ปรึกษา'}
            width={760} destroyOnHidden>
            <Segmented<RosterPlanFilter> aria-label="กรองตามแผนการเรียน" style={{ marginBottom: 12 }} value={planFilter}
                onChange={value => { setPlanFilter(value); setPage(1) }}
                options={[{ key: 'all' as const, label: 'ทั้งหมด' }, ...breakdownSeries].map(({ key: value, label }) =>
                    ({ value, label: `${label} (${number(filterByPlan(advisees, value).length)})` }))} />
            <Input aria-label="ค้นหารายชื่อนิสิต" placeholder="ค้นหาชื่อหรือรหัสนิสิต" prefix={<SearchOutlined />}
                value={search} allowClear style={{ marginBottom: 12 }} onChange={event => { setSearch(event.target.value); setPage(1) }} />
            <Table className="department-advisor-roster" rowKey="id" size="small" dataSource={roster}
                rowClassName={student => offPlanIds.has(student.id) ? 'advisor-roster-off-plan' : ''}
                onRow={student => ({ 'aria-description': offPlanIds.has(student.id) ? 'ยังไม่ตามแผน' : undefined })}
                columns={[
                    { title: 'รหัสนิสิต', dataIndex: 'student_code', width: 140 },
                    { title: 'ชื่อ–นามสกุล', key: 'name', render: (_, student) => <>{student.full_name_th}{student.over_duration && <div><OverDurationTag /></div>}</> },
                    { title: 'สถานะ', key: 'status', width: 230, render: (_, student) => <>
                        {breakdownSeries.find(item => item.key === student.plan_status)?.label ?? 'รอประเมิน'}
                        <div className="advisor-course-meta">{assessedTermLabel(student.latest_grade_term)}</div>
                    </> },
                ]}
                pagination={{ current: page, onChange: setPage, pageSize: 10, hideOnSinglePage: true, showSizeChanger: false }}
                locale={{ emptyText: query ? 'ไม่พบนิสิตที่ตรงกับคำค้นหา' : 'ไม่มีนิสิตในกลุ่มนี้' }} />
            {roster.some(student => offPlanIds.has(student.id)) && <p className="advisor-footnote">แถวพื้นแดงอ่อนคือนิสิตที่ยังเรียนไม่ตามแผน</p>}
        </Modal>
    </SectionCard>
}

function SummaryContent({ summary, historyState, cmisStatus, scope, studentListPath, selectedTerm }: {
    summary: AdvisorSummary
    historyState: ReturnType<typeof useAdvisorHistory>
    cmisStatus: AdvisorSourceStatus
    scope?: DepartmentDashboardScope
    studentListPath: string
    selectedTerm?: DashboardTerm
}) {
    const [offPlanOpen, setOffPlanOpen] = useState(false)
    const [followUpOpen, setFollowUpOpen] = useState(false)
    const [gpaxIssuesOpen, setGpaxIssuesOpen] = useState(false)
    const [overDurationOpen, setOverDurationOpen] = useState(false)
    const [gpaxView, setGpaxView] = useState<{ title: string; students: AdvisorHistoryStudent[] | null } | null>(null)
    const gpaxRequest = useRef(0)
    const closeGpax = () => {
        gpaxRequest.current++
        setGpaxView(null)
    }
    const openGpax = async (range: DashboardGpaxKey, title: string) => {
        const request = ++gpaxRequest.current
        setGpaxView({ title, students: null })
        try {
            const students = await getAdvisorGpaxStudents(range, scope)
            if (request === gpaxRequest.current) setGpaxView({ title, students })
        } catch {
            if (request === gpaxRequest.current) {
                setGpaxView(null)
                void message.error('โหลดรายชื่อไม่สำเร็จ กรุณาเลือกช่วง GPAX อีกครั้ง')
            }
        }
    }
    const { totals, studying_gpax: gpax, plan_status: plan } = summary
    const displayedRanges = summary.snapshot_grade_tiers ? gradeTiers : gpaxRanges
    const missingKey = summary.snapshot_grade_tiers ? 'unknown' : 'no_gpax'
    const missingLabel = summary.snapshot_grade_tiers ? unknownTier.label : noGpaxSeries.label
    const planAvailable = summary.blocks.plan_status.available
    const knownPlan = plan.on_plan + plan.off_plan
    const dataIssues = summary.data_quality.gpax_missing + summary.data_quality.gpax_zero
    const followUpStudents = splitByFollowUp(summary.off_plan_students).first
    const past = scope?.term
    const registryAtTerm = summary.registry_at_term
    const studyingLabel = past && !registryAtTerm ? 'มีผลการเรียนในภาคนี้' : 'กำลังศึกษา'
    if (totals.all === 0) return <div className="advisor-content">
        <Card>
            <Empty description={past ? 'ไม่มีข้อมูลนิสิตในภาคที่เลือก' : scope && !scope.teacherId ? 'ไม่พบนิสิตในภาควิชา' : 'ไม่พบนิสิตในที่ปรึกษา'} />
            <div className="advisor-empty-action"><Link to={studentListPath}>ดูรายชื่อนิสิต <ArrowRightOutlined /></Link></div>
        </Card>
        {!!summary.graduated_gpax_through_term?.total && <GraduatedGpaxCard rows={summary.by_entry_year} throughTerm={summary.graduated_gpax_through_term} term={past} snapshotTiers={summary.snapshot_grade_tiers} />}
    </div>
    const statusCard = <>
        <SectionCard title={past ? `นิสิตใน${termText(past)}` : scope && !scope.teacherId ? 'นิสิตในภาควิชาปัจจุบัน' : 'นิสิตในที่ปรึกษาปัจจุบัน'}
            description={past ? (registryAtTerm ? 'สภาพนิสิตและ GPAX จากข้อมูลทะเบียนของภาคที่เลือก · จัดกลุ่มตามอาจารย์ที่ปรึกษาในภาคนั้น' : 'นับเฉพาะนิสิตที่มีผลการเรียนในภาคนี้ ประเมินด้วยเกรดถึงภาคนี้') : 'ประเมินตามสถานะทะเบียนและแผนการเรียนภาคล่าสุดของนิสิตแต่ละคน'} extra={<Tooltip title={PLAN_RULE}><Button type="text" shape="circle" aria-label="เกณฑ์การประเมินแผนการเรียน" icon={<InfoCircleOutlined />} /></Tooltip>}>
            {scope && planAvailable && <div className="advisor-follow-up-total">ควรติดตามก่อน
                {followUpStudents.length > 0
                    ? <Button type="link" danger aria-label={`ดูนิสิตที่ควรติดตามก่อน ${number(followUpStudents.length)} คน`} onClick={() => setFollowUpOpen(true)}>{number(followUpStudents.length)} คน <ArrowRightOutlined /></Button>
                    : <strong>0 คน</strong>}
                <small>{summary.snapshot_grade_tiers ? 'ยังไม่ตามแผน และอยู่ในกลุ่มเสี่ยงตามข้อมูลทะเบียน หรือเรียนเกินระยะเวลาหลักสูตร' : 'ยังไม่ตามแผน และ GPAX ต่ำกว่า 2.00 หรือเรียนเกินระยะเวลาหลักสูตร'}</small></div>}
            <div className="advisor-current-total">{studyingLabel} <strong>{number(totals.studying)}</strong> คน</div>
            {planAvailable ? <>
                <div className="advisor-plan-bar" aria-hidden="true">
                    {([['on_plan', '#64b396'], ['off_plan', '#f18484'], ['unknown', '#94a3b8'], ['curriculum_unavailable', unavailableSeries.color]] as const).map(([key, color]) =>
                        (plan[key] ?? 0) > 0 && <span key={key} style={{ flexGrow: plan[key], background: color }} />)}
                </div>
                <div className="advisor-plan-counts">
                    <span>ตามแผน <strong>{number(plan.on_plan)} คน</strong></span>
                    {plan.off_plan > 0 ? <Button className="advisor-off-plan-count" type="link" danger onClick={() => setOffPlanOpen(true)}>ยังไม่ตามแผน {number(plan.off_plan)} คน ({formatOffPlanShare(plan.on_plan, plan.off_plan)}) · ดูรายชื่อ <ArrowRightOutlined /></Button> : <span>ยังไม่ตามแผน <strong>0 คน ({formatOffPlanShare(plan.on_plan, plan.off_plan)})</strong></span>}
                    <span>รอประเมิน <strong>{number(plan.unknown)} คน</strong></span>
                    {!!plan.curriculum_unavailable && <span>{unavailableSeries.label} <strong>{number(plan.curriculum_unavailable)} คน</strong></span>}
                </div>
                <p className="advisor-footnote">ประเมินได้ {number(knownPlan)} จาก {number(totals.studying)} คน · เปอร์เซ็นต์คิดจากคนที่ประเมินได้</p>
            </> : <PendingPanel title="สถานะตามแผนการเรียน" block={summary.blocks.plan_status}>{plan.unknown > 0 ? `ยังประเมินไม่ได้ ${number(plan.unknown)} คน ข้อมูลยังไม่พอที่จะเทียบกับเกณฑ์ของหลักสูตร` : 'ยังไม่มีข้อมูลเพียงพอสำหรับประเมินแผนการเรียน'}</PendingPanel>}
            {summary.blocks.plan_status.reason === 'imported_plan_result' && <Alert type="info" showIcon title="ติดต่อ CMIS ไม่ได้ สถานะของนิสิตที่ได้รับผลกระทบอ้างอิงจากการนำเข้าเกรดครั้งล่าสุด" />}
            {summary.blocks.plan_status.reason === 'curriculum_unavailable' && <Alert type="warning" showIcon title={curriculumMessage} />}
            {summary.over_duration_count > 0 && <p className="advisor-over-duration"><OverDurationTag />
                <Button type="link" className="advisor-off-plan-count" aria-label={`ดูนิสิตที่เกินระยะเวลาหลักสูตร ${number(summary.over_duration_count)} คน`}
                    onClick={() => setOverDurationOpen(true)}>{number(summary.over_duration_count)} คน <ArrowRightOutlined /></Button> จากนิสิตที่{studyingLabel}</p>}
            {(!past || registryAtTerm) && <div className="advisor-lifetime"><span>{past ? 'นิสิตทั้งหมดในภาคนี้' : 'นิสิตทั้งหมด'} {number(totals.all)} คน</span><span>จบการศึกษา {number(totals.graduated)} คน</span>
                <span>พ้นสภาพ {number(totals.retired)} คน</span><span>สถานะอื่น {number(totals.other)} คน</span></div>}
        </SectionCard>
    </>
    const advisorBreakdown = <>
        {summary.advisor_breakdown && <DepartmentAdvisorBreakdown rows={summary.advisor_breakdown}
            cohorts={summary.by_entry_year} offPlanStudents={summary.off_plan_students} pastTerm={past} registryAtTerm={registryAtTerm} />}
    </>
    const trendTerms = historyState.history?.advisor_trends ?? []
    const advisorTrends = <>
        {scope && !scope.teacherId && <SectionCard title="แนวโน้มนิสิตในที่ปรึกษา"
            description={`สัดส่วนนิสิตที่ยังไม่ตามแผนจากนิสิตที่ประเมินได้ เทียบภาคเดียวกันย้อนหลัง 3 ปีจนถึง${selectedTerm ? 'ปีการศึกษาที่เลือก' : 'ปีล่าสุดที่มีข้อมูล'}`}>
            <DepartmentAdvisorTrends advisors={summary.advisors ?? []} terms={trendTerms} academicYear={selectedTerm?.academicYear} semester={selectedTerm?.semester}
                loading={historyState.loading} error={historyState.loadError} onRetry={historyState.load} />
        </SectionCard>}
    </>
    const courseBacklog = <>
        <SectionCard title="นิสิตตกค้างรายวิชา" description="วิชาที่นิสิตยังเรียนไม่ผ่าน แยกตามปีที่เข้าศึกษา">
            {summary.blocks.plan_status.reason === 'curriculum_unavailable' && <p className="advisor-footnote">แสดงเฉพาะรายการค้างที่ยืนยันได้ ข้อมูลหลักสูตรบางส่วนยังโหลดไม่ได้</p>}
            {summary.blocks.plan_status.reason === 'imported_plan_result' && <p className="advisor-footnote">บางรายการใช้ผลนำเข้าเกรดล่าสุด จะแสดงจำนวนหน่วยกิตหรือชั่วโมงเฉพาะเมื่อยืนยันหน่วยได้</p>}
            <CourseBacklog summary={summary} history={historyState.history} cmisStatus={cmisStatus} />
        </SectionCard>
    </>
    const currentResults = <>
        {dataIssues > 0 && !past && <div className="advisor-attention"><span className="advisor-attention-icon"><InfoCircleOutlined /></span>
            <div><strong>{dataIssues > 0 ? 'ตรวจสอบความครบถ้วนของผลการเรียนก่อนใช้ตัวเลขติดตามนิสิต' : 'ข้อมูลสำหรับติดตามนิสิตในที่ปรึกษา'}</strong>
                <p>{dataIssues > 0 ? `นิสิตที่กำลังศึกษาหรือจบการศึกษามี GPAX 0.00 จำนวน ${number(summary.data_quality.gpax_zero)} คน และไม่มีค่า GPAX ${number(summary.data_quality.gpax_missing)} คน ค่า 0.00 อาจเกิดจากยังไม่ได้นำเข้าเกรด จึงยังสรุปไม่ได้ว่าเป็นผลการเรียนต่ำจริง` : 'ใช้ช่วง GPAX ร่วมกับความก้าวหน้าตามแผนการเรียน เพื่อประกอบการให้คำปรึกษา'}</p>
            </div><Button type="link" onClick={() => setGpaxIssuesOpen(true)}>ดูรายชื่อ <ArrowRightOutlined /></Button>
        </div>}
        <Row gutter={[20, 20]}>
            <Col xs={24} xl={14}><SectionCard expandable title={past ? `ผลการเรียน ณ สิ้น${termText(past)}` : 'ผลการเรียนของนิสิตปัจจุบัน'} description={`${summary.snapshot_grade_tiers ? 'ระดับผลการเรียนตามข้อมูลทะเบียน' : 'ช่วง GPAX'} ของนิสิตที่${studyingLabel} ${number(totals.studying)} คน`} extra={<Tag color="blue">GPAX</Tag>}>
                <div className="advisor-gpax-grid">{displayedRanges.map((range) => <div key={range.key} className="advisor-gpax-item" style={{ '--range-color': range.color, '--range-text': range.text } as CSSProperties}>
                    <div className="advisor-range-label"><i />{range.label}</div><div className="advisor-range-value">
                        {(gpax[range.key] ?? 0) > 0 ? <button type="button" className="advisor-gpax-count"
                            aria-label={`ดูรายชื่อนิสิต GPAX ${range.label} จำนวน ${number(gpax[range.key] ?? 0)} คน`}
                            onClick={() => void openGpax(range.key, `นิสิตที่${studyingLabel} · ${range.label}`)}>{number(gpax[range.key] ?? 0)}</button> : 0}<span>คน</span>
                    </div>
                    <Progress percent={percent(gpax[range.key] ?? 0, totals.studying)} showInfo={false} strokeColor={range.color} size="small" />
                    <span className="advisor-range-caption">{percent(gpax[range.key] ?? 0, totals.studying)}% ของนิสิตที่{studyingLabel}</span>
                </div>)}</div><div className="advisor-card-note"><InfoCircleOutlined /> {missingLabel} {(gpax[missingKey] ?? 0) > 0 ? <button type="button" className="advisor-gpax-count"
                    aria-label={`ดูรายชื่อนิสิต${missingLabel} จำนวน ${number(gpax[missingKey] ?? 0)} คน`}
                    onClick={() => void openGpax(missingKey, `นิสิตที่${studyingLabel} · ${missingLabel}`)}>{number(gpax[missingKey] ?? 0)} คน</button> : '0 คน'}</div>
            </SectionCard></Col>
            <Col xs={24} xl={10}><SectionCard title={past ? 'นิสิตแยกตามชั้นปีของภาคนั้น' : 'นิสิตปัจจุบันแยกตามชั้นปี'} description={`จำนวนนิสิตที่${studyingLabel}ในแต่ละชั้นปี`}>
                <StackChart title="นิสิตแยกตามชั้นปี" percentBase="all" rows={summary.studying_by_study_year.map((row) => ({ category: `ปี ${row.study_year}`, counts: { studying: row.count } }))} series={[statusSeries[0]]} />
                <div className="advisor-year-counts">{summary.studying_by_study_year.map((row) => <span key={row.study_year}>ปี {row.study_year}<strong>{number(row.count)} คน</strong></span>)}</div>
                {totals.studying > summary.studying_by_study_year.reduce((sum, row) => sum + row.count, 0) && <p className="advisor-footnote">ไม่ระบุชั้นปี {number(totals.studying - summary.studying_by_study_year.reduce((sum, row) => sum + row.count, 0))} คน</p>}
            </SectionCard></Col>
        </Row>
    </>
    return <div className="advisor-content">
        {scope && <h2 className="advisor-group-title">ติดตามนิสิต</h2>}
        {statusCard}
        {scope ? <>
            {advisorBreakdown}
            {courseBacklog}
            {currentResults}
            <h2 className="advisor-group-title">ผลย้อนหลัง</h2>
            {advisorTrends}
            <CohortStatusSection cohorts={summary.by_entry_year} pastTerm={past} registryAtTerm={registryAtTerm} />
            <HistoryReport state={historyState} scope={scope} selectedTerm={selectedTerm} between={<CohortSection summary={summary} showStatusChart={false} allowEntryYearFilter={false} pastTerm={past} />} />
        </> : <>
            {courseBacklog}
            {currentResults}
            <CohortSection summary={summary} />
            <HistoryReport state={historyState} />
        </>}
        <div className="advisor-bottom-note"><CheckCircleOutlined /> สรุปจากข้อมูลที่มีในระบบ • “ไม่มีข้อมูล” แสดงแยกจากจำนวนศูนย์ • การเรียนตามแผนใช้เกณฑ์รายวิชาที่ถึงกำหนด</div>
        <AdvisorStudentModal key={gpaxView?.title ?? 'gpax-closed'} title={gpaxView?.title ?? ''} students={gpaxView?.students ?? null}
            loading={gpaxView !== null && gpaxView.students === null} gradeContext={past ? 'term' : 'current'} onClose={closeGpax} />
        <AdvisorStudentModal key={offPlanOpen ? 'off-plan-open' : 'off-plan-closed'} title="นิสิตที่ยังเรียนไม่ตามแผน" students={offPlanOpen ? summary.off_plan_students : null} showPending pendingTermLabel={past ? termText(past) : undefined} onClose={() => setOffPlanOpen(false)} />
        <AdvisorStudentModal key={followUpOpen ? 'follow-up-open' : 'follow-up-closed'} title="นิสิตที่ควรติดตามก่อน" students={followUpOpen ? followUpStudents : null} showPending pendingTermLabel={past ? termText(past) : undefined} onClose={() => setFollowUpOpen(false)} />
        <AdvisorStudentModal key={overDurationOpen ? 'over-duration-open' : 'over-duration-closed'} title="นิสิตที่เกินระยะเวลาหลักสูตร"
            students={overDurationOpen ? overDurationStudents(summary.by_entry_year) : null} gradeContext={past ? 'term' : 'current'} onClose={() => setOverDurationOpen(false)} />
        <GpaxIssueModal open={gpaxIssuesOpen} students={summary.data_quality.students} onClose={() => setGpaxIssuesOpen(false)} />
    </div>
}

export default function AdvisorDashboardPage({ department = false }: { department?: boolean }) {
    const [search] = useSearchParams()
    const [resetVersion, setResetVersion] = useState(0)
    const teacherId = department ? search.get('teacher') || undefined : undefined
    const filters = useDepartmentFilters(department)
    const { calendar, curriculumId, term: requestedTerm, setFilters } = filters
    const scope = useMemo(() => department ? { teacherId, calendar, curriculumId } : undefined, [department, teacherId, calendar, curriculumId])
    const ready = !department || filters.ready
    const current = useAdvisorSummary(scope, ready)
    const fullHistory = useAdvisorHistory(scope, ready)

    const termRows = fullHistory.history?.academic_terms ?? []
    const latest = latestResultTerm(termRows)
    const latestPublished = latestResultTerm(termRows.filter(term => term.result_count === undefined || term.result_count > 0))
    const steps = timelineSteps(termRows, filters.currentTerm, filters.calendarTerms, filters.today, requestedTerm)
    const validRequestedTerm = requestedTerm && (fullHistory.loading || steps.some(step => step.selectable && termKey(step.term) === termKey(requestedTerm))) ? requestedTerm : null
    const selected = filters.allYears ? null : validRequestedTerm ?? filters.currentTerm ?? latest
    // Every selected term uses its registry snapshot, including the current term.
    const selectedScope = useMemo(() => scope && selected ? { ...scope, term: { academicYear: selected.academicYear, semester: selected.semester } } : undefined,
        // eslint-disable-next-line react-hooks/exhaustive-deps -- the term object is rebuilt on every render
        [scope, selected?.academicYear, selected?.semester])
    const atTerm = useAdvisorSummary(selectedScope, !!selectedScope)
    const termHistory = useAdvisorHistory(selectedScope, !!selectedScope)
    const shown = selectedScope ? atTerm : current
    const historyState = selectedScope ? termHistory : fullHistory

    const { summary, error } = shown
    const loading = !ready || current.loading || shown.loading
    const advisors = current.advisors
    const { cmisStatus, refresh } = useCmisStatus()
    const studentListPath = department ? '/students/department' : '/students/advisor'
    const selectAdvisor = (id: string) => setFilters({ teacher: id || null })
    const resetFilters = () => {
        setFilters({ teacher: null, calendar: null, curriculum: null, year: null, term: null })
        setResetVersion(version => version + 1)
    }
    const reloadReports = () => {
        void filters.reload()
        void current.load()
        void fullHistory.load()
        if (selectedScope) {
            void atTerm.load()
            void termHistory.load()
        }
        refresh()
    }
    return <div className="student-page advisor-dashboard">
        <div className="advisor-hero"><div><span className="advisor-eyebrow"><TeamOutlined /> {department ? 'สำหรับหัวหน้าภาควิชา' : 'สำหรับอาจารย์ที่ปรึกษา'}</span>
            <h1>{department ? 'ภาพรวมภาควิชา' : 'ภาพรวมนิสิตในที่ปรึกษา'}</h1>
            {summary?.teacher_full_name && <div className="advisor-teacher"><span />{summary.teacher_full_name}</div>}</div>
            <Space wrap align="start">
                {department && <Select aria-label="เลือกอาจารย์ที่ปรึกษา" value={teacherId ?? ''} onChange={selectAdvisor}
                    style={{ width: 240, maxWidth: '100%' }} showSearch={{ optionFilterProp: 'label' }}
                    options={[{ value: '', label: 'ทั้งภาควิชา' }, ...advisors.map(advisor => ({
                        value: advisor.teacher_id, label: advisor.teacher_full_name || advisor.teacher_id,
                    }))]} />}
                <RefreshButton loading={loading} onClick={reloadReports} />
                {(!department || !teacherId) && <Link className="advisor-primary-link" to={studentListPath}>รายชื่อนิสิต <ArrowRightOutlined /></Link>}
            </Space>
        </div>
        {department && filters.ready && <DepartmentFilterPanel filters={filters} steps={steps}
            selected={selected} latest={latest} latestPublished={latestPublished} onResetFilters={resetFilters} />}
        {loading ? <div className="advisor-loading" aria-label="กำลังโหลดภาพรวมนิสิต"><Skeleton active paragraph={{ rows: 8 }} /></div>
            : summary && current.summary ? <SummaryContent key={`${teacherId ?? ''}-${calendar}-${curriculumId}-${selected ? termKey(selected) : ''}-${resetVersion}`}
                summary={summary} historyState={historyState} cmisStatus={cmisStatus} selectedTerm={department ? selected ?? undefined : undefined}
                scope={selectedScope ?? scope} studentListPath={studentListPath} />
            : <Card><Empty description={error ? 'โหลดภาพรวมนิสิตไม่สำเร็จ' : 'ไม่มีข้อมูล'} /></Card>}
    </div>
}

export function DepartmentDashboardPage() {
    const { user } = useAuth()
    if (!canViewDepartmentDashboard(user)) return <Navigate to="/advisor-dashboard" replace />
    return <AdvisorDashboardPage department />
}
