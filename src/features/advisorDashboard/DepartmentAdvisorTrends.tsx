import { useState } from 'react'
import { Alert, Button, Empty, Segmented, Skeleton, Table, Tooltip } from 'antd'
import type { AdvisorSummary, DepartmentAdvisorTrendTerm } from '../../types/AdvisorSummary'

interface DepartmentAdvisorTrendsProps {
    advisors: NonNullable<AdvisorSummary['advisors']>
    terms: DepartmentAdvisorTrendTerm[]
    loading: boolean
    error: string | null
    onRetry: () => void
}

const percent = new Intl.NumberFormat('th-TH', { style: 'percent', maximumFractionDigits: 1 })
const number = (value: number) => value.toLocaleString('th-TH')

type TrendCounts = DepartmentAdvisorTrendTerm['advisors'][number]

function AdvisorTrendLine({ years, countsByYear }: { years: number[]; countsByYear: (TrendCounts | undefined)[] }) {
    const points = years.map((year, index) => {
        const counts = countsByYear[index]
        const assessed = (counts?.on_plan ?? 0) + (counts?.off_plan ?? 0)
        const rate = counts && assessed > 0 ? counts.off_plan / assessed : null
        return {
            year,
            counts,
            assessed,
            label: rate === null ? '-' : percent.format(rate),
            x: (index + 0.5) * 100 / years.length,
            y: rate === null ? null : 88 - 76 * rate,
        }
    })

    return <div className="advisor-trend-line">
        <div className="advisor-trend-grid" aria-hidden="true" />
        {points.slice(1).map((point, index) => {
            const previous = points[index]
            if (previous.y === null || point.y === null) return null
            return <span key={point.year} className="advisor-trend-segment" aria-hidden="true"
                style={{ clipPath: `polygon(${previous.x}% ${previous.y - 1.4}%, ${point.x}% ${point.y - 1.4}%, ${point.x}% ${point.y + 1.4}%, ${previous.x}% ${previous.y + 1.4}%)` }} />
        })}
        {points.map(({ year, counts, assessed, label, x, y }) => {
            const result = counts
                ? `ยังไม่ตามแผน ${number(counts.off_plan)} จาก ${number(assessed)} คนที่ประเมินได้`
                : 'ไม่มีข้อมูลในภาคนี้'
            return <Tooltip key={year} trigger={['hover', 'focus', 'click']} title={<>
                <div>ปีการศึกษา {year + 543}</div>
                <div>{assessed > 0 ? result : counts ? 'ยังไม่มีผลประเมินตามแผน' : result}</div>
                {counts && <>
                    <div>ตามแผน {number(counts.on_plan)} คน · รอประเมิน {number(counts.unknown)} คน</div>
                    {!!counts.curriculum_unavailable && <div>โหลดข้อมูลหลักสูตรไม่ได้ {number(counts.curriculum_unavailable)} คน</div>}
                </>}
            </>}>
                <button type="button" className="advisor-trend-point" data-has-value={y !== null}
                    aria-label={`ปีการศึกษา ${year + 543} ${assessed > 0 ? `${result} (${label})` : counts ? 'ยังไม่มีผลประเมินตามแผน' : result}`}
                    style={{ left: `${x}%`, top: `${y ?? 50}%` }}>{label}</button>
            </Tooltip>
        })}
    </div>
}

export default function DepartmentAdvisorTrends({ advisors, terms, loading, error, onRetry }: DepartmentAdvisorTrendsProps) {
    const [selectedSemester, setSelectedSemester] = useState<number>()
    const latest = terms.at(-1)
    const semesters = new Map(terms.map(term => [term.semester_order, term.semester_name]))
    const semester = selectedSemester !== undefined && semesters.has(selectedSemester) ? selectedSemester : latest?.semester_order

    if (error) return <Alert type="error" showIcon title="โหลดแนวโน้มไม่สำเร็จ"
        action={<Button size="small" onClick={onRetry}>ลองใหม่</Button>} />
    if (loading && !latest) return <Skeleton active paragraph={{ rows: 3 }} />
    if (!latest || !terms.some(term => term.advisors.length > 0)) {
        return <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="ยังไม่มีข้อมูลย้อนหลังสำหรับแสดงแนวโน้ม" />
    }

    const years = [latest.academic_year - 2, latest.academic_year - 1, latest.academic_year]
    const periods = new Map(terms.filter(term => term.semester_order === semester).map(term => [
        term.academic_year, new Map(term.advisors.map(item => [item.teacher_id, item])),
    ]))

    return <>
        <div className="advisor-chart-toolbar">
            {semesters.size > 1 ? <Segmented<number> aria-label="ภาคเรียนที่ใช้เทียบแนวโน้ม" value={semester} onChange={setSelectedSemester}
                options={[...semesters].sort(([first], [second]) => first - second).map(([value, label]) => ({ value, label }))} />
                : <span>{semester === undefined ? '' : semesters.get(semester)}</span>}
            <span className="advisor-course-meta">สัดส่วน 0–100%</span>
        </div>
        <Table className="advisor-cohort-table advisor-trend-table" rowKey="teacher_id" size="small" dataSource={advisors}
            scroll={{ x: 620 }}
            columns={[
                { title: 'อาจารย์ที่ปรึกษา', key: 'advisor', width: 230, render: (_, row) => row.teacher_full_name || row.teacher_id },
                {
                    title: <div className="advisor-trend-years">{years.map(year => <span key={year}>{year + 543}</span>)}</div>,
                    key: 'trend',
                    render: (_, row) => <AdvisorTrendLine years={years} countsByYear={years.map(year => periods.get(year)?.get(row.teacher_id))} />,
                },
            ]}
            pagination={{ pageSize: 8, hideOnSinglePage: true, showSizeChanger: false }}
            locale={{ emptyText: 'ไม่พบอาจารย์ที่ปรึกษา' }} />
        <p className="advisor-footnote">จัดกลุ่มตามอาจารย์ที่ปรึกษาปัจจุบัน · - หมายถึงไม่มีข้อมูลหรือยังประเมินไม่ได้</p>
    </>
}
