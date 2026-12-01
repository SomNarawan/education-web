import {
    CheckCircleOutlined,
    ExclamationCircleOutlined,
    StopOutlined,
    SyncOutlined,
    TeamOutlined,
} from '@ant-design/icons'
import { Alert, Button, Card, Col, Empty, Row, Space, Statistic, Table, Tag, Typography } from 'antd'
import type {
    AcademicPeriodSummary,
    StudentAcademicPeriodPreview as PreviewData,
    StudentAcademicPeriodPreviewGroup,
} from '../../types/StudentAcademicPeriodSync'
import { formatThaiDate } from '../../utils/dateFormat'
import { academicPeriodSummaryColumns } from './academicPeriodSync.columns'

const { Text } = Typography

interface Props {
    preview: PreviewData | null
    onOpenCalendar: () => void
}

function CalendarGroup({
    group,
    onOpenCalendar,
}: {
    group: StudentAcademicPeriodPreviewGroup
    onOpenCalendar: () => void
}) {
    const ready = group.calendar_status === 'ready'
    const notRequired = group.calendar_status === 'not_required'
    const typeLabel = group.is_international ? 'นิสิตนานาชาติ' : 'นิสิตปกติ'
    const allReady = group.ready_students === group.total_students

    return (
        <Card
            title={typeLabel}
            extra={notRequired ? undefined : (
                <Tag color={allReady ? 'success' : ready ? 'warning' : 'error'}>
                    พร้อม Sync {group.ready_students.toLocaleString()} /{' '}
                    {group.total_students.toLocaleString()} คน
                </Tag>
            )}
            className="academic-period-table-card"
        >
            <div className="academic-period-group-alert">
                <Alert
                    showIcon
                    type={ready ? 'success' : notRequired ? 'info' : 'error'}
                    icon={ready ? <CheckCircleOutlined /> : <ExclamationCircleOutlined />}
                    message={ready
                        ? `ปีการศึกษา ${group.academic_year_be ?? '-'} · ${group.term_name_th ?? '-'}`
                        : group.calendar_message}
                    description={ready ? group.calendar_message : undefined}
                    action={!ready && !notRequired ? (
                        <Button size="small" onClick={onOpenCalendar}>
                            ดูปฏิทินการศึกษา
                        </Button>
                    ) : undefined}
                />
            </div>
            <Table<AcademicPeriodSummary>
                rowKey="entry_year"
                columns={academicPeriodSummaryColumns}
                dataSource={group.summaries}
                pagination={false}
                scroll={{ x: 900 }}
                locale={{ emptyText: 'ไม่พบนิสิตในกลุ่มนี้' }}
            />
        </Card>
    )
}

export default function AcademicPeriodPreview({
    preview,
    onOpenCalendar,
}: Props) {
    if (!preview) return <Empty description="ไม่พบข้อมูลสำหรับตรวจสอบ" />

    const blockedStudents =
        preview.missing_calendar_students + preview.invalid_students

    return (
        <Space direction="vertical" size={16} className="academic-period-stack">
            <Card
                title="สรุปผลการตรวจสอบ"
                extra={(
                    <Text type="secondary">
                        อ้างอิงวันที่ {formatThaiDate(preview.reference_date)}
                    </Text>
                )}
                className="academic-period-summary-card"
            >
                <Row>
                    <Col xs={24} sm={12} lg={6} className="academic-period-metric">
                        <Statistic title="นิสิตที่ตรวจสอบทั้งหมด" value={preview.total_students} suffix="คน" prefix={<TeamOutlined />} />
                    </Col>
                    <Col xs={24} sm={12} lg={6} className="academic-period-metric academic-period-metric-update">
                        <Statistic title="จะได้รับการอัปเดต" value={preview.update_students} suffix="คน" prefix={<SyncOutlined />} />
                    </Col>
                    <Col xs={24} sm={12} lg={6} className="academic-period-metric academic-period-metric-unchanged">
                        <Statistic title="ข้อมูลไม่เปลี่ยนแปลง" value={preview.unchanged_students} suffix="คน" prefix={<CheckCircleOutlined />} />
                    </Col>
                    <Col
                        xs={24}
                        sm={12}
                        lg={6}
                        className={`academic-period-metric${blockedStudents > 0 ? ' academic-period-metric-blocked' : ''}`}
                    >
                        <Statistic title="ยังไม่พร้อม Sync" value={blockedStudents} suffix="คน" prefix={<StopOutlined />} />
                    </Col>
                </Row>
            </Card>

            {preview.groups.map((group) => (
                <CalendarGroup
                    key={group.calendar_key}
                    group={group}
                    onOpenCalendar={onOpenCalendar}
                />
            ))}
        </Space>
    )
}
