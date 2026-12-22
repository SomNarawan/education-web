import { Card, Empty, Space, Table, Tag } from 'antd'
import type {
    AcademicPeriodSummary,
    StudentAcademicPeriodPreview as PreviewData,
    StudentAcademicPeriodPreviewGroup,
} from '../../types/StudentAcademicPeriodSync'
import { academicPeriodSummaryColumns } from './academicPeriodSync.columns'
import { groupLabel } from './academicPeriodSync.utils'

interface Props {
    preview: PreviewData | null
}

function rowClassName(row: AcademicPeriodSummary) {
    if (row.status !== 'ready') return 'academic-period-row-blocked'

    return row.update_count > 0 ? 'academic-period-row-update' : ''
}

function GroupTable({ group }: { group: StudentAcademicPeriodPreviewGroup }) {
    return (
        <Card
            title={groupLabel(group)}
            extra={(
                <Space size={6} wrap>
                    <Tag color="blue">
                        จะเปลี่ยน {group.update_students.toLocaleString()} คน
                    </Tag>
                    <Tag>
                        ตรงแล้ว {group.unchanged_students.toLocaleString()} คน
                    </Tag>
                    {group.invalid_students + group.missing_calendar_students > 0 && (
                        <Tag color="error">
                            ยังไม่พร้อม{' '}
                            {(group.invalid_students + group.missing_calendar_students).toLocaleString()} คน
                        </Tag>
                    )}
                </Space>
            )}
            className="academic-period-table-card"
        >
            <Table<AcademicPeriodSummary>
                rowKey="entry_year"
                columns={academicPeriodSummaryColumns}
                dataSource={group.summaries}
                rowClassName={rowClassName}
                pagination={false}
                scroll={{ x: 760 }}
                locale={{ emptyText: 'ไม่พบนิสิตในกลุ่มนี้' }}
            />
        </Card>
    )
}

export default function AcademicPeriodPreview({ preview }: Props) {
    const groups = preview?.groups.filter(
        (group) => group.calendar_status !== 'not_required',
    ) ?? []

    if (groups.length === 0) {
        return <Empty description="ไม่พบนิสิตที่กำลังศึกษา" />
    }

    return (
        <Space orientation="vertical" size={16} className="academic-period-stack">
            {groups.map((group) => (
                <GroupTable key={group.calendar_key} group={group} />
            ))}
        </Space>
    )
}
