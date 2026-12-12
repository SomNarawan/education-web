import { Space, Tag, Typography } from 'antd'
import type { AdvisorSource, AdvisorSourceStatus } from '../../types/AdvisorSummary'

const sources = [
    { key: 'cmis', label: 'ข้อมูลหลักสูตร (CMIS)' },
    { key: 'warehouse', label: 'ฐานข้อมูลรายงาน' },
] as const

const labels: Record<AdvisorSourceStatus, { text: string; color?: string }> = {
    checking: { text: 'กำลังตรวจสอบ…' },
    ready: { text: 'พร้อมใช้งาน', color: 'success' },
    not_configured: { text: 'ยังไม่ได้ตั้งค่า' },
    unavailable: { text: 'เชื่อมต่อไม่ได้', color: 'error' },
    awaiting_sync: { text: 'รออัปเดตข้อมูล', color: 'warning' },
    check_failed: { text: 'ตรวจสอบไม่สำเร็จ', color: 'warning' },
}
export function AdvisorSourceStatuses({ statuses }: { statuses: Record<AdvisorSource, AdvisorSourceStatus> }) {
    return <section aria-label="สถานะข้อมูล" aria-live="polite" style={{ marginBottom: 16 }}>
        <Space size={[16, 8]} wrap>
            <Typography.Text strong>สถานะข้อมูล</Typography.Text>
            {sources.map(({ key, label }) => <Space key={key}>
                <span>{label}</span>
                <Tag color={labels[statuses[key]].color}>{labels[statuses[key]].text}</Tag>
            </Space>)}
        </Space>
    </section>
}
