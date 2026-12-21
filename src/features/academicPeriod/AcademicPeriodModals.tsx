import { SyncOutlined } from '@ant-design/icons'
import {
    Alert,
    Card,
    Col,
    Descriptions,
    Modal,
    Row,
    Space,
    Statistic,
    Tag,
} from 'antd'
import { appColors } from '../../config/appColors'
import type {
    StudentAcademicPeriodPreview,
    StudentAcademicPeriodSyncHistory,
} from '../../types/StudentAcademicPeriodSync'
import { formatThaiDate, formatThaiDateTime } from '../../utils/dateFormat'
import { academicPeriodHistoryStatusDisplay } from './academicPeriodSync.constants'
import ConfirmModal from '../../components/custom/ConfirmModal'
import { groupLabel } from './academicPeriodSync.utils'

interface AcademicPeriodConfirmModalProps {
    open: boolean
    syncing: boolean
    preview: StudentAcademicPeriodPreview | null
    onConfirm: () => void
    onCancel: () => void
}

export function AcademicPeriodConfirmModal({
    open,
    syncing,
    preview,
    onConfirm,
    onCancel,
}: AcademicPeriodConfirmModalProps) {
    return (
        <ConfirmModal
            open={open}
            title="ยืนยันการ Sync ชั้นปีและภาคการศึกษานิสิต"
            okText="ยืนยัน Sync"
            cancelText="ยกเลิก"
            okButtonProps={{
                loading: syncing,
                icon: <SyncOutlined />,
            }}
            closable={!syncing}
            mask={{ closable: !syncing }}
            onOk={onConfirm}
            onCancel={onCancel}
        >
            <div className="academic-period-confirm-list">
                {preview?.groups
                    .filter((group) => group.calendar_status !== 'not_required')
                    .map((group) => (
                        <div
                            key={group.calendar_key}
                            className="academic-period-confirm-row"
                        >
                            <div>
                                <strong>{groupLabel(group)}</strong>
                                <span>
                                    {group.calendar_status === 'ready'
                                        ? `${group.term_name_th ?? '-'} ${group.academic_year_be ?? ''}`
                                        : 'ไม่มีปฏิทิน จะไม่ถูกเปลี่ยน'}
                                </span>
                            </div>
                            <Tag color={group.update_students > 0 ? 'blue' : 'default'}>
                                เปลี่ยน {group.update_students.toLocaleString()} คน
                            </Tag>
                        </div>
                    ))}
            </div>
            <Alert
                type="info"
                showIcon
                title="ชั้นปีคิดจากปีที่เข้า ภาคการศึกษาคิดจากปฏิทินของวันนี้ นิสิตที่ตรงอยู่แล้วจะไม่ถูกแก้"
            />
        </ConfirmModal>
    )
}

interface AcademicPeriodHistoryModalProps {
    history: StudentAcademicPeriodSyncHistory | null
    onClose: () => void
}

export function AcademicPeriodHistoryModal({
    history,
    onClose,
}: AcademicPeriodHistoryModalProps) {
    return (
        <Modal
            open={history !== null}
            title={`รายละเอียดประวัติ Sync #${history?.id ?? ''}`}
            footer={null}
            width={920}
            onCancel={onClose}
        >
            {history?.error_message && (
                <Alert
                    type="error"
                    showIcon
                    title="สาเหตุที่ Sync ไม่สำเร็จ"
                    description={history.error_message}
                    className="academic-period-history-error"
                />
            )}
            {history && (
                <Space
                    orientation="vertical"
                    size={16}
                    className="academic-period-history-detail"
                >
                    <Descriptions
                        bordered
                        size="small"
                        column={{ xs: 1, sm: 2 }}
                        items={[
                            {
                                key: 'student_type',
                                label: 'ประเภทนิสิต',
                                children: (
                                    <Tag color={history.is_international ? 'purple' : 'blue'}>
                                        {history.is_international ? 'นิสิตนานาชาติ' : 'นิสิตปกติ'}
                                    </Tag>
                                ),
                            },
                            {
                                key: 'period',
                                label: 'ปี / ภาคการศึกษา',
                                children:
                                    history.academic_year &&
                                    history.term_name_th
                                        ? `${history.academic_year + 543} / ${history.term_name_th}`
                                        : '-',
                            },
                            {
                                key: 'status',
                                label: 'สถานะ',
                                children: (
                                    <Tag
                                        color={
                                            academicPeriodHistoryStatusDisplay[
                                                history.status
                                            ].color
                                        }
                                    >
                                        {
                                            academicPeriodHistoryStatusDisplay[
                                                history.status
                                            ].label
                                        }
                                    </Tag>
                                ),
                            },
                            {
                                key: 'reference_date',
                                label: 'วันที่ใช้อ้างอิง',
                                children: formatThaiDate(history.reference_date),
                            },
                            {
                                key: 'created_at',
                                label: 'วันที่ Sync',
                                children: formatThaiDateTime(history.created_at),
                            },
                            {
                                key: 'created_by',
                                label: 'ดำเนินการโดย',
                                children: history.created_by || '-',
                                span: 2,
                            },
                        ]}
                    />

                    <Row gutter={[12, 12]}>
                        <Col xs={12} md={6}>
                            <Card size="small">
                                <Statistic
                                    title="นิสิตทั้งหมด"
                                    value={history.total_students}
                                    suffix="คน"
                                />
                            </Card>
                        </Col>
                        <Col xs={12} md={6}>
                            <Card size="small">
                                <Statistic
                                    title="อัปเดต"
                                    value={history.updated_count}
                                    suffix="คน"
                                    valueStyle={{ color: appColors.info }}
                                />
                            </Card>
                        </Col>
                        <Col xs={12} md={6}>
                            <Card size="small">
                                <Statistic
                                    title="ข้อมูลไม่เปลี่ยนแปลง"
                                    value={history.skipped_count}
                                    suffix="คน"
                                    valueStyle={{ color: appColors.success }}
                                />
                            </Card>
                        </Col>
                        <Col xs={12} md={6}>
                            <Card size="small">
                                <Statistic
                                    title="ไม่สำเร็จ"
                                    value={history.failed_count}
                                    suffix="คน"
                                    valueStyle={{ color: appColors.error }}
                                />
                            </Card>
                        </Col>
                    </Row>
                </Space>
            )}
        </Modal>
    )
}
