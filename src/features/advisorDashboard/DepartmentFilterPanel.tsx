import { useEffect, useRef } from 'react'
import { Card, Select, Tag } from 'antd'
import type { AcademicCalendarKey, DashboardTerm } from '../../types/AdvisorSummary'
import { curriculumLabel, dataNote, termKey, termText, type TimelineStep } from './termFilter'
import type { DepartmentFilters } from './useDepartmentFilters'

interface DepartmentFilterPanelProps {
    filters: DepartmentFilters
    steps: TimelineStep[]
    selected: DashboardTerm | null
    latest: DashboardTerm | null
}

export default function DepartmentFilterPanel({ filters, steps, selected, latest }: DepartmentFilterPanelProps) {
    const timeline = useRef<HTMLDivElement>(null)
    const selectedKey = selected ? termKey(selected) : ''
    const note = selected ? dataNote(selected, filters.currentTerm, latest) : null

    // Keep the chosen term in view: the newest terms are at the far end.
    useEffect(() => {
        const list = timeline.current
        const button = list?.querySelector<HTMLElement>('[aria-pressed="true"]')
        if (list && button) list.scrollLeft = button.offsetLeft - list.offsetLeft - (list.clientWidth - button.clientWidth) / 2
    }, [selectedKey, steps.length])

    return <Card className="advisor-section advisor-term-filter">
        <div className="advisor-term-selects">
            <label>ปฏิทินการศึกษา
                <Select<AcademicCalendarKey> aria-label="ปฏิทินการศึกษา" value={filters.calendar}
                    onChange={(calendar) => filters.setFilters({ calendar, curriculum: null, term: null })}
                    options={[{ value: 'thai', label: 'ไทย' }, { value: 'international', label: 'นานาชาติ' }]} />
            </label>
            <label>หลักสูตร
                {/* Changing the curriculum keeps the term, to compare curricula. */}
                <Select<number | 'all'> aria-label="หลักสูตร" value={filters.curriculumId ?? 'all'} popupMatchSelectWidth={false}
                    onChange={(value) => filters.setFilters({ curriculum: value === 'all' ? null : String(value) })}
                    options={[{ value: 'all', label: 'ทุกหลักสูตร' }, ...filters.curricula.map((item) => ({ value: item.id, label: curriculumLabel(item) }))]} />
            </label>
        </div>
        <div className="advisor-timeline" ref={timeline} role="group" aria-label="ภาคเรียน">
            {steps.map(({ term, status, current, selectable, dates, caption, progress }) => {
                return <button type="button" key={termKey(term)} className={`advisor-step-${status}`} aria-pressed={termKey(term) === selectedKey}
                    disabled={!selectable} aria-current={current ? 'date' : undefined}
                    onClick={() => filters.setFilters({ term: current ? null : termKey(term) })}>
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
