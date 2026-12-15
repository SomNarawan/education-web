import { EyeOutlined } from '@ant-design/icons'
import { Button, Tag, Typography } from 'antd'
import type { TableColumnsType } from 'antd'
import { appColors } from '../../config/appColors'
import type {
    AcademicPeriodSummary,
    AcademicPeriodSummaryStatus,
    AcademicPeriodSyncStatus,
    StudentAcademicPeriodSyncHistory,
} from '../../types/StudentAcademicPeriodSync'
import { formatThaiDateTime } from '../../utils/dateFormat'
import {
    academicPeriodHistoryStatusDisplay,
    academicPeriodSummaryStatusDisplay,
} from './academicPeriodSync.constants'

const { Text } = Typography

export const academicPeriodSummaryColumns: TableColumnsType<AcademicPeriodSummary> = [
    {
        title: 'ปีที่เข้า',
        dataIndex: 'entry_year_be',
        key: 'entry_year_be',
        render: (value: number) => <Text strong>{value}</Text>,
    },
    {
        title: 'จำนวนนิสิต',
        dataIndex: 'student_count',
        key: 'student_count',
        align: 'right',
        render: (value: number) => `${value.toLocaleString()} คน`,
    },
    {
        title: 'ชั้นปี',
        dataIndex: 'study_year',
        key: 'study_year',
        align: 'center',
        render: (value: number | null) =>
            value === null ? '-' : `ปีที่ ${value}`,
    },
    {
        title: 'ภาคการศึกษา',
        key: 'targetPeriod',
        render: (_, record) =>
            record.academic_year_be && record.term_name_th
                ? `${record.academic_year_be} / ${record.term_name_th}`
                : '-',
    },
    {
        title: 'จะเปลี่ยน',
        dataIndex: 'update_count',
        key: 'update_count',
        align: 'right',
        render: (value: number) =>
            value > 0 ? (
                <Text strong className="academic-period-update-count">
                    {value.toLocaleString()} คน
                </Text>
            ) : (
                <Text type="secondary">-</Text>
            ),
    },
    {
        title: 'ตรงแล้ว',
        dataIndex: 'unchanged_count',
        key: 'unchanged_count',
        align: 'right',
        render: (value: number) => `${value.toLocaleString()} คน`,
    },
    {
        title: 'สถานะ',
        dataIndex: 'status',
        key: 'status',
        align: 'center',
        render: (status: AcademicPeriodSummaryStatus) => {
            const display = academicPeriodSummaryStatusDisplay[status]
            return <Tag color={display.color}>{display.label}</Tag>
        },
    },
]

export function createAcademicPeriodHistoryColumns(
    onSelectHistory: (record: StudentAcademicPeriodSyncHistory) => void,
): TableColumnsType<StudentAcademicPeriodSyncHistory> {
    return [
        {
            title: 'ประเภทนิสิต',
            dataIndex: 'is_international',
            key: 'is_international',
            render: (value: boolean) => (
                <Tag color={value ? 'purple' : 'blue'}>
                    {value ? 'นานาชาติ' : 'ปกติ'}
                </Tag>
            ),
        },
        {
            title: 'ปี / ภาคการศึกษา',
            key: 'period',
            render: (_, record) =>
                record.academic_year && record.term_name_th
                    ? `${record.academic_year + 543} / ${record.term_name_th}`
                    : '-',
        },
        {
            title: 'นิสิตทั้งหมด (คน)',
            dataIndex: 'total_students',
            key: 'total_students',
            align: 'right',
            render: (value: number) => value.toLocaleString(),
        },
        {
            title: 'อัปเดต (คน)',
            dataIndex: 'updated_count',
            key: 'updated_count',
            align: 'right',
            render: (value: number) => value.toLocaleString(),
        },
        {
            title: 'ไม่เปลี่ยนแปลง (คน)',
            dataIndex: 'skipped_count',
            key: 'skipped_count',
            align: 'right',
            render: (value: number) => value.toLocaleString(),
        },
        {
            title: 'ไม่สำเร็จ (คน)',
            dataIndex: 'failed_count',
            key: 'failed_count',
            align: 'right',
            render: (value: number) => value.toLocaleString(),
        },
        {
            title: 'สถานะ',
            dataIndex: 'status',
            key: 'status',
            align: 'center',
            render: (status: AcademicPeriodSyncStatus) => {
                const display = academicPeriodHistoryStatusDisplay[status]
                return <Tag color={display.color}>{display.label}</Tag>
            },
        },
        {
            title: 'ดำเนินการโดย',
            dataIndex: 'created_by',
            key: 'created_by',
        },
        {
            title: 'วันที่ Sync',
            dataIndex: 'created_at',
            key: 'created_at',
            render: (value: string) => formatThaiDateTime(value),
        },
        {
            title: 'จัดการ',
            key: 'action',
            width: 70,
            align: 'center',
            render: (_, record) => (
                <Button
                    icon={<EyeOutlined />}
                    aria-label="ดูรายละเอียดประวัติ Sync"
                    style={{
                        borderColor: appColors.info,
                        color: appColors.info,
                    }}
                    onClick={() => onSelectHistory(record)}
                />
            ),
        },
    ]
}
