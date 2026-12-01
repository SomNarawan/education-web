import { EditOutlined, EyeOutlined } from '@ant-design/icons'
import { Button, Space, Switch } from 'antd'
import type { ColumnsType } from 'antd/es/table'
import { appColors } from '../../config/appColors'
import type { HighSchoolListItem } from '../../types/MasterData'
import { formatThaiDateTime } from '../../utils/dateFormat'

interface HighSchoolColumnOptions {
    updatingStatusId: number | null
    loadingViewId: number | null
    loadingEditId: number | null
    onToggleStatus: (school: HighSchoolListItem) => void
    onView: (school: HighSchoolListItem) => void
    onEdit: (school: HighSchoolListItem) => void
}

export function createHighSchoolColumns({
    updatingStatusId,
    loadingViewId,
    loadingEditId,
    onToggleStatus,
    onView,
    onEdit,
}: HighSchoolColumnOptions): ColumnsType<HighSchoolListItem> {
    return [
        {
            title: 'ชื่อโรงเรียน',
            dataIndex: 'school_name',
            key: 'school_name',
            width: 260,
            ellipsis: true,
        },
        {
            title: 'สร้างโดย',
            dataIndex: 'created_by',
            key: 'created_by',
            width: 140,
            ellipsis: true,
        },
        {
            title: 'วันที่สร้าง',
            dataIndex: 'created_at',
            key: 'created_at',
            width: 175,
            render: formatThaiDateTime,
        },
        {
            title: 'แก้ไขโดย',
            dataIndex: 'updated_by',
            key: 'updated_by',
            width: 140,
            ellipsis: true,
        },
        {
            title: 'วันที่แก้ไข',
            dataIndex: 'updated_at',
            key: 'updated_at',
            width: 175,
            render: formatThaiDateTime,
        },
        {
            title: 'สถานะ',
            dataIndex: 'status',
            key: 'status',
            width: 130,
            align: 'center',
            filters: [
                { text: 'ใช้งาน', value: 'active' },
                { text: 'ไม่ใช้งาน', value: 'inactive' },
            ],
            onFilter: (value, record) => record.status === value,
            render: (status: HighSchoolListItem['status'], school) => {
                const isUpdating = updatingStatusId === school.id
                const nextStatusLabel =
                    status === 'active' ? 'ปิดใช้งาน' : 'เปิดใช้งาน'

                return (
                    <Switch
                        checked={status === 'active'}
                        checkedChildren="ใช้งาน"
                        unCheckedChildren="ไม่ใช้งาน"
                        loading={isUpdating}
                        disabled={updatingStatusId !== null && !isUpdating}
                        aria-label={`${nextStatusLabel}${school.school_name}`}
                        style={
                            status === 'active'
                                ? { backgroundColor: appColors.success }
                                : undefined
                        }
                        onChange={() => onToggleStatus(school)}
                    />
                )
            },
        },
        {
            title: 'การจัดการ',
            key: 'actions',
            width: 120,
            align: 'center',
            fixed: 'right',
            render: (_, school) => (
                <Space>
                    <Button
                        icon={<EyeOutlined />}
                        aria-label={`ดูรายละเอียด${school.school_name}`}
                        loading={loadingViewId === school.id}
                        disabled={
                            loadingEditId !== null ||
                            updatingStatusId !== null
                        }
                        style={{
                            borderColor: appColors.info,
                            color: appColors.info,
                        }}
                        onClick={() => onView(school)}
                    />
                    <Button
                        icon={<EditOutlined />}
                        aria-label={`แก้ไข${school.school_name}`}
                        loading={loadingEditId === school.id}
                        style={{
                            borderColor: appColors.warning,
                            color: appColors.warning,
                        }}
                        disabled={
                            loadingViewId !== null ||
                            updatingStatusId !== null
                        }
                        onClick={() => onEdit(school)}
                    />
                </Space>
            ),
        },
    ]
}
