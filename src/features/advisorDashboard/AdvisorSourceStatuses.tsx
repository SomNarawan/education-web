import { useId, useRef, useState } from 'react'
import type { ComponentRef, KeyboardEvent } from 'react'
import { InfoCircleOutlined, SyncOutlined } from '@ant-design/icons'
import { Badge, Button, Popover, Tag, Typography } from 'antd'
import type { AdvisorSource, AdvisorSourceStatus, AdvisorWarehouseSyncStatus } from '../../types/AdvisorSummary'

const sources = [
    { key: 'cmis', label: 'ข้อมูลหลักสูตร (CMIS)', shortLabel: 'CMIS' },
    { key: 'warehouse', label: 'ฐานข้อมูลรายงาน', shortLabel: 'ฐานรายงาน' },
] as const

const labels: Record<AdvisorSourceStatus, { text: string; color?: string }> = {
    checking: { text: 'กำลังตรวจสอบ…' },
    ready: { text: 'พร้อมใช้งาน', color: 'success' },
    not_configured: { text: 'ยังไม่ได้ตั้งค่า' },
    unavailable: { text: 'เชื่อมต่อไม่ได้', color: 'error' },
    awaiting_sync: { text: 'รออัปเดตข้อมูล', color: 'warning' },
    check_failed: { text: 'ตรวจสอบไม่สำเร็จ', color: 'warning' },
}
const syncLabels: Record<AdvisorWarehouseSyncStatus | 'requesting', string> = {
    requesting: 'กำลังตรวจว่ามีข้อมูลใหม่หรือไม่',
    not_configured: 'ยังไม่ได้ตั้งค่างานอัปเดตข้อมูล',
    up_to_date: 'ข้อมูลรายงานเป็นปัจจุบันแล้ว',
    queued: 'รอเริ่มอัปเดตข้อมูล',
    running: 'กำลังอัปเดตข้อมูล',
    completed: 'อัปเดตข้อมูลเรียบร้อย',
    failed: 'อัปเดตข้อมูลไม่สำเร็จ',
}

function sourceNotice(label: string, status: AdvisorSourceStatus) {
    switch (status) {
        case 'unavailable': return `เชื่อมต่อ ${label} ไม่ได้`
        case 'check_failed': return `ตรวจสถานะ ${label} ไม่สำเร็จ`
        case 'not_configured': return `ยังไม่ได้ตั้งค่า ${label}`
        case 'awaiting_sync': return `${label}รออัปเดตข้อมูล`
        default: return null
    }
}

export function AdvisorSourceStatuses({ statuses, sync, syncing, onSync }: {
    statuses: Record<AdvisorSource, AdvisorSourceStatus>
    sync: AdvisorWarehouseSyncStatus | 'requesting' | null
    syncing: boolean
    onSync: () => void
}) {
    const [open, setOpen] = useState(false)
    const detailsId = useId()
    const trigger = useRef<ComponentRef<typeof Button>>(null)
    const canSync = statuses.warehouse === 'ready' || statuses.warehouse === 'awaiting_sync'
    const notices = sources.flatMap(({ key, shortLabel }) => {
        const notice = sourceNotice(shortLabel, statuses[key])
        return notice ? [notice] : []
    })
    const syncNeedsAttention = sync === 'failed' || sync === 'not_configured'
    const hasWarning = notices.length > 0 || syncNeedsAttention
    const syncLabel = sync ? syncLabels[sync] : null
    const dismissOnEscape = (event: KeyboardEvent) => {
        if (event.key !== 'Escape' || !open) return
        setOpen(false)
        trigger.current?.focus()
    }

    const details = <div className="advisor-data-details" id={detailsId} onKeyDown={dismissOnEscape}>
        {sources.map(({ key, label }) => <div key={key}>
            <span>{label}</span>
            <Tag color={labels[statuses[key]].color}>{labels[statuses[key]].text}</Tag>
        </div>)}
        {syncLabel && <Typography.Text type={syncNeedsAttention ? 'danger' : 'secondary'}>{syncLabel}</Typography.Text>}
        <Button type="primary" block icon={<SyncOutlined />} loading={syncing} disabled={!canSync && !syncing}
            onClick={onSync}>อัปเดตฐานรายงาน</Button>
    </div>

    return <div className="advisor-data-actions">
        {hasWarning && !open && <div className="advisor-data-notices" aria-hidden="true">
            {notices.map((notice) => <Typography.Text key={notice} type="warning">{notice}</Typography.Text>)}
            {syncNeedsAttention && <Typography.Text type="danger">{syncLabel}</Typography.Text>}
        </div>}
        <Badge dot={hasWarning}>
            <Popover title="สถานะข้อมูล" content={details} placement="topRight" trigger="click" open={open} onOpenChange={setOpen}>
                <Button ref={trigger} className="advisor-data-trigger" icon={<InfoCircleOutlined />} aria-expanded={open}
                    aria-controls={open ? detailsId : undefined} aria-describedby={`${detailsId}-announcement`}
                    onKeyDown={dismissOnEscape}>สถานะข้อมูล</Button>
            </Popover>
        </Badge>
        <div className="advisor-visually-hidden" id={`${detailsId}-announcement`} role="status" aria-live="polite">
            {[...notices, syncLabel].filter(Boolean).join(' ')}
        </div>
    </div>
}
