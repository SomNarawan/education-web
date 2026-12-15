import {
    CalendarOutlined,
    CheckCircleOutlined,
    HistoryOutlined,
    StopOutlined,
    SyncOutlined,
    TeamOutlined,
} from '@ant-design/icons'
import { Button, Tag } from 'antd'
import type { ReactNode } from 'react'
import type {
    StudentAcademicPeriodPreview,
    StudentAcademicPeriodPreviewGroup,
    StudentAcademicPeriodSyncHistory,
} from '../../types/StudentAcademicPeriodSync'
import { formatThaiDate, formatThaiDateTime } from '../../utils/dateFormat'
import { academicPeriodHistoryStatusDisplay } from './academicPeriodSync.constants'
import type { AcademicPeriodPhase } from './academicPeriodSync.utils'
import {
    groupLabel,
    groupPhase,
    groupTermDates,
    latestSyncOf,
} from './academicPeriodSync.utils'

interface Props {
    preview: StudentAcademicPeriodPreview
    history: StudentAcademicPeriodSyncHistory[]
    onOpenCalendar: () => void
}

const phaseDisplay: Record<
    Exclude<AcademicPeriodPhase, 'no_students'>,
    { color: string; label: string; note?: string }
> = {
    in_term: { color: 'success', label: 'อยู่ในภาคการศึกษา' },
    break: {
        color: 'gold',
        label: 'ช่วงปิดภาค',
        note: 'ระหว่างปิดภาคจะใช้ภาคการศึกษาที่เพิ่งจบ',
    },
    missing_calendar: {
        color: 'error',
        label: 'ไม่พบปฏิทิน',
        note: 'Sync ปฏิทินการศึกษาที่ครอบคลุมวันนี้ก่อน',
    },
    calendar_conflict: {
        color: 'error',
        label: 'ปฏิทินไม่รองรับ',
        note: 'รหัสภาคการศึกษาในปฏิทินไม่รองรับการ Sync',
    },
}

function TermCard({
    group,
    referenceDate,
    lastSync,
    onOpenCalendar,
}: {
    group: StudentAcademicPeriodPreviewGroup
    referenceDate: string
    lastSync: StudentAcademicPeriodSyncHistory | null
    onOpenCalendar: () => void
}) {
    const phase = groupPhase(group, referenceDate)
    if (phase === 'no_students') return null

    const display = phaseDisplay[phase]
    const dates = groupTermDates(group)
    const ready = phase === 'in_term' || phase === 'break'
    const lastStatus = lastSync
        ? academicPeriodHistoryStatusDisplay[lastSync.status]
        : null

    return (
        <section className={`academic-period-term academic-period-term-${ready ? 'ready' : 'blocked'}`}>
            <div className="academic-period-term-head">
                <span className="academic-period-eyebrow">
                    <CalendarOutlined /> {groupLabel(group)} ·{' '}
                    {group.total_students.toLocaleString()} คน
                </span>
                <Tag color={display.color}>{display.label}</Tag>
            </div>
            <h2>
                {ready
                    ? `${group.term_name_th ?? '-'} ${group.academic_year_be ?? ''}`
                    : 'ยังไม่มีภาคการศึกษาให้ Sync'}
            </h2>
            {ready && dates && (
                <p className="academic-period-term-dates">
                    {formatThaiDate(dates.start)} – {formatThaiDate(dates.end)}
                </p>
            )}
            {display.note && (
                <p className="academic-period-term-note">{display.note}</p>
            )}
            {!ready && (
                <Button size="small" onClick={onOpenCalendar}>
                    ดูปฏิทินการศึกษา
                </Button>
            )}
            <div className="academic-period-term-last">
                <HistoryOutlined />
                {lastSync && lastStatus ? (
                    <span>
                        Sync ล่าสุด {formatThaiDateTime(lastSync.created_at)} โดย{' '}
                        {lastSync.created_by || '-'}{' '}
                        <Tag color={lastStatus.color}>{lastStatus.label}</Tag>
                    </span>
                ) : (
                    <span>ยังไม่เคย Sync</span>
                )}
            </div>
        </section>
    )
}

function MetricTile({
    label,
    value,
    detail,
    icon,
    tone,
}: {
    label: string
    value: number
    detail: string
    icon: ReactNode
    tone: 'blue' | 'indigo' | 'green' | 'rose'
}) {
    return (
        <div className={`academic-period-metric academic-period-tone-${tone}`}>
            <div className="academic-period-metric-top">
                <span>{label}</span>
                <span className="academic-period-metric-icon">{icon}</span>
            </div>
            <div className="academic-period-metric-value">
                {value.toLocaleString()}
                <span>คน</span>
            </div>
            <p>{detail}</p>
        </div>
    )
}

export default function AcademicPeriodOverview({
    preview,
    history,
    onOpenCalendar,
}: Props) {
    const groups = preview.groups.filter(
        (group) => group.calendar_status !== 'not_required',
    )
    const blocked = preview.missing_calendar_students + preview.invalid_students
    const blockedDetail = blocked === 0
        ? 'ทุกคนมีปฏิทินและปีที่เข้าถูกต้อง'
        : `ไม่มีปฏิทิน ${preview.missing_calendar_students.toLocaleString()} · ปีที่เข้าไม่ถูกต้อง ${preview.invalid_students.toLocaleString()}`

    return (
        <div className="academic-period-overview">
            <div className="academic-period-reference">
                คำนวณจากวันที่ {formatThaiDate(preview.reference_date)}
            </div>
            <div className={`academic-period-terms academic-period-terms-${groups.length > 1 ? 'two' : 'one'}`}>
                {groups.map((group) => (
                    <TermCard
                        key={group.calendar_key}
                        group={group}
                        referenceDate={preview.reference_date}
                        lastSync={latestSyncOf(history, group.is_international)}
                        onOpenCalendar={onOpenCalendar}
                    />
                ))}
            </div>
            <div className="academic-period-metrics">
                <MetricTile
                    label="นิสิตที่ตรวจสอบ"
                    value={preview.total_students}
                    detail="นิสิตสถานะกำลังศึกษาทั้งหมด"
                    icon={<TeamOutlined />}
                    tone="blue"
                />
                <MetricTile
                    label="จะเปลี่ยนชั้นปี/ภาค"
                    value={preview.update_students}
                    detail="อัปเดตเมื่อกดเริ่ม Sync"
                    icon={<SyncOutlined />}
                    tone="indigo"
                />
                <MetricTile
                    label="ตรงกับปฏิทินแล้ว"
                    value={preview.unchanged_students}
                    detail="ไม่มีการเปลี่ยนแปลง"
                    icon={<CheckCircleOutlined />}
                    tone="green"
                />
                <MetricTile
                    label="ยังไม่พร้อม Sync"
                    value={blocked}
                    detail={blockedDetail}
                    icon={<StopOutlined />}
                    tone="rose"
                />
            </div>
        </div>
    )
}
