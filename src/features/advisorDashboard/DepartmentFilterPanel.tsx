import { useEffect, useRef } from 'react'
import { Button, Card, Select, Tag } from 'antd'
import { CalendarOutlined, ClearOutlined, LeftOutlined, RightOutlined } from '@ant-design/icons'
import type { AcademicCalendarKey, DashboardTerm } from '../../types/AdvisorSummary'
import { curriculumLabel, dataNote, defaultTermForYear, selectableYears, termKey, termText, type TimelineStep } from './termFilter'
import type { DepartmentFilters } from './useDepartmentFilters'

interface DepartmentFilterPanelProps {
    filters: DepartmentFilters
    steps: TimelineStep[]
    selected: DashboardTerm | null
    latest: DashboardTerm | null
    latestPublished: DashboardTerm | null
    onResetFilters: () => void
}

export default function DepartmentFilterPanel({ filters, steps, selected, latest, latestPublished, onResetFilters }: DepartmentFilterPanelProps) {
    const timeline = useRef<HTMLDivElement>(null)
    const selectedKey = selected ? termKey(selected) : ''
    const note = selected ? dataNote(selected, filters.currentTerm, latestPublished) : null
    const years = selectableYears(steps)
    const yearSteps = selected ? steps.filter(step => step.term.academicYear === selected.academicYear) : steps
    const defaultTerm = filters.currentTerm ?? latest
    const atDefault = !filters.allYears && defaultTerm !== null && termKey(defaultTerm) === selectedKey
    const defaultYearLabel = filters.currentTerm ? 'ปัจจุบัน' : 'ล่าสุด'
    const yearIndex = selected ? years.indexOf(selected.academicYear) : -1
    const selectYear = (year: number | 'all') => {
        if (year === 'all') {
            filters.setFilters({ year: 'all', term: null })
            return
        }
        const term = defaultTermForYear(steps, year)
        if (term) filters.setFilters({ year: null, term: termKey(term) })
    }

    // Keep the chosen term in view: the newest terms are at the far end.
    useEffect(() => {
        const list = timeline.current
        const button = list?.querySelector<HTMLElement>('[aria-pressed="true"]')
            ?? list?.querySelector<HTMLElement>('[aria-current="date"]')
            ?? Array.from(list?.querySelectorAll<HTMLElement>('button:not(:disabled)') ?? []).at(-1)
        if (list && button) list.scrollLeft = button.offsetLeft - list.offsetLeft - (list.clientWidth - button.clientWidth) / 2
    }, [selectedKey, yearSteps.length])

    return <Card className="advisor-section advisor-term-filter">
        <div className="advisor-term-filter-heading">
            <h2>ตัวกรองภาพรวมภาควิชา</h2>
            <div className="advisor-term-actions">
                <Button icon={<CalendarOutlined />} disabled={!defaultTerm || atDefault}
                    onClick={() => filters.setFilters({ term: null, year: null })}>
                    {filters.currentTerm ? 'กลับสู่ภาคปัจจุบัน' : 'กลับสู่ข้อมูลล่าสุด'}
                </Button>
                <Button icon={<ClearOutlined />} onClick={onResetFilters}>รีเซ็ตตัวกรองทั้งหมด</Button>
            </div>
        </div>
        <div className="advisor-term-selects">
            <label>ปฏิทินการศึกษา
                <Select<AcademicCalendarKey> size="large" aria-label="ปฏิทินการศึกษา" value={filters.calendar}
                    onChange={(calendar) => filters.setFilters({ calendar, curriculum: null, term: null })}
                    options={[{ value: 'thai', label: 'ไทย' }, { value: 'international', label: 'นานาชาติ' }, ...(filters.hasUnknownCalendar ? [{ value: 'unknown' as const, label: 'ไม่ทราบปฏิทิน' }] : [])]} />
            </label>
            <label>หลักสูตร
                {/* Changing the curriculum keeps the term, to compare curricula. */}
                <Select<number | 'all'> size="large" aria-label="หลักสูตร" value={filters.curriculumId ?? 'all'} popupMatchSelectWidth={false}
                    onChange={(value) => filters.setFilters({ curriculum: value === 'all' ? null : String(value) })}
                    options={[{ value: 'all', label: 'ทุกหลักสูตร' }, ...filters.curricula.map((item) => ({ value: item.id, label: curriculumLabel(item) }))]} />
            </label>
            <label>ปีการศึกษา
                <Select<number | 'all'> size="large" aria-label="ปีการศึกษาของภาพรวมภาควิชา" value={filters.allYears ? 'all' : selected?.academicYear}
                    onChange={selectYear}
                    options={[{ value: 'all', label: 'ทุกปีการศึกษา' }, ...years.map(year => ({ value: year, label: `ปีการศึกษา ${year + 543}${year === defaultTerm?.academicYear ? ` (${defaultYearLabel})` : ''}` }))]} />
            </label>
        </div>
        <div className="advisor-term-period-heading">
            <h3>ภาคเรียน</h3>
            <div className="advisor-term-actions">
                <Button size="small" type={filters.allYears ? 'primary' : 'default'} aria-pressed={filters.allYears}
                    onClick={() => selectYear('all')}>ทุกภาคเรียน</Button>
                {filters.allYears ? <>
                    <Button size="small" icon={<LeftOutlined />} aria-label="เลื่อนไปภาคเรียนก่อนหน้า"
                        onClick={() => timeline.current?.scrollBy({ left: -(timeline.current?.clientWidth ?? 0), behavior: 'smooth' })} />
                    <Button size="small" icon={<RightOutlined />} aria-label="เลื่อนไปภาคเรียนถัดไป"
                        onClick={() => timeline.current?.scrollBy({ left: timeline.current?.clientWidth ?? 0, behavior: 'smooth' })} />
                </> : <>
                    <Button size="small" icon={<LeftOutlined />} aria-label="ปีก่อนหน้า" disabled={yearIndex < 0 || yearIndex >= years.length - 1}
                        onClick={() => selectYear(years[yearIndex + 1])} />
                    <Button size="small" icon={<RightOutlined />} aria-label="ปีถัดไป" disabled={yearIndex <= 0}
                        onClick={() => selectYear(years[yearIndex - 1])} />
                </>}
            </div>
        </div>
        {filters.allYears && <p className="advisor-all-terms">ผลย้อนหลังทุกปีการศึกษา · สถานะนิสิตปัจจุบัน · กดภาคเรียนเพื่อดูข้อมูลเฉพาะภาคนั้น</p>}
        <div className="advisor-timeline" ref={timeline} role="group" aria-label="ภาคเรียน">
            {yearSteps.map(({ term, status, current, selectable, dates, caption, progress }) => {
                return <button type="button" key={termKey(term)} className={`advisor-step-${status}`} aria-pressed={termKey(term) === selectedKey}
                    disabled={!selectable} aria-current={current ? 'date' : undefined}
                    onClick={() => filters.setFilters({ year: null, term: current ? null : termKey(term) })}>
                    <span className="advisor-step-dot" aria-hidden="true" />
                    <span className="advisor-step-label">{termText(term)}</span>
                    {dates && <span className="advisor-step-dates">{dates}</span>}
                    {progress !== null && <span className="advisor-step-progress" aria-hidden="true"><span style={{ width: `${Math.round(progress * 100)}%` }} /></span>}
                    {caption && <span className="advisor-step-caption">{caption}</span>}
                    {current && <Tag color={status === 'break' ? 'orange' : 'blue'}>{status === 'break' ? 'ปิดภาค' : 'ปัจจุบัน'}</Tag>}
                </button>
            })}
        </div>
        {note && <p className="advisor-term-note">{note}</p>}
    </Card>
}
