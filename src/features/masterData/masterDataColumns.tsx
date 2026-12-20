import {
    EditOutlined,
    EyeOutlined,
    UnorderedListOutlined,
} from '@ant-design/icons'
import { Button, Space, Switch, Tooltip } from 'antd'
import type { ColumnsType } from 'antd/es/table'
import { appColors } from '../../config/appColors'
import type {
    ManagedMasterDataRecord,
    ManagedMasterDataResource,
} from '../../types/MasterData'
import { formatThaiDateTime } from '../../utils/dateFormat'
import type { MasterDataDefinition } from './masterDataConfig'
import { getRecordLabel } from './masterDataRecord'

type Column = ColumnsType<ManagedMasterDataRecord>[number]

interface MasterDataColumnOptions {
    resource: ManagedMasterDataResource
    definition: MasterDataDefinition
    updatingStatusId: number | null
    loadingViewId: number | null
    loadingEditId: number | null
    onToggleStatus: (record: ManagedMasterDataRecord) => void
    onView: (record: ManagedMasterDataRecord) => void
    onEdit: (record: ManagedMasterDataRecord) => void
    onOpenChildPage: (record: ManagedMasterDataRecord) => void
}

/** The definition's fields that appear as table columns. */
export function getTableFields(definition: MasterDataDefinition) {
    return definition.listFieldKeys
        ? definition.fields.filter((field) =>
              definition.listFieldKeys?.includes(field.key),
          )
        : definition.fields
}

export function createMasterDataColumns({
    resource,
    definition,
    updatingStatusId,
    loadingViewId,
    loadingEditId,
    onToggleStatus,
    onView,
    onEdit,
    onOpenChildPage,
}: MasterDataColumnOptions): ColumnsType<ManagedMasterDataRecord> {
    const tableFields = getTableFields(definition)
    const labelOf = (record: ManagedMasterDataRecord) =>
        getRecordLabel(record, definition.displayField, definition.itemLabel)

    const fieldColumns: ColumnsType<ManagedMasterDataRecord> = tableFields.map(
        (field) => ({
            title: field.label,
            dataIndex: field.key,
            key: field.key,
            width: tableFields.length > 1 ? 180 : 260,
            ellipsis: true,
        }),
    )

    const auditColumns: ColumnsType<ManagedMasterDataRecord> = [
        {
            title: 'สร้างโดย',
            dataIndex: 'created_by',
            key: 'created_by',
            width: 140,
            ellipsis: true,
        },
        {
            title: resource === 'titles' ? 'วันเวลาสร้าง' : 'วันที่สร้าง',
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
    ]

    const statusColumn: Column = {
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
        render: (status: ManagedMasterDataRecord['status'], record) => {
            const isUpdating = updatingStatusId === record.id
            const nextStatusLabel =
                status === 'active' ? 'ปิดใช้งาน' : 'เปิดใช้งาน'

            return (
                <Switch
                    checked={status === 'active'}
                    checkedChildren="ใช้งาน"
                    unCheckedChildren="ไม่ใช้งาน"
                    loading={isUpdating}
                    disabled={updatingStatusId !== null && !isUpdating}
                    aria-label={`${nextStatusLabel}${labelOf(record)}`}
                    style={
                        status === 'active'
                            ? { backgroundColor: appColors.success }
                            : undefined
                    }
                    onChange={() => onToggleStatus(record)}
                />
            )
        },
    }

    const actionColumn: Column = {
        title: 'การจัดการ',
        key: 'actions',
        width:
            (definition.readOnly ? 60 : 80) +
            (definition.supportsDetail ? 40 : 0) +
            (definition.childPage ? 40 : 0),
        align: 'center',
        fixed: 'right',
        render: (_, record) => {
            const recordLabel = labelOf(record)
            const actionInProgress =
                loadingViewId !== null ||
                loadingEditId !== null ||
                updatingStatusId !== null

            return (
                <Space size="small">
                    {definition.childPage && (
                        <Tooltip title={definition.childPage.label}>
                            <Button
                                icon={<UnorderedListOutlined />}
                                aria-label={`${definition.childPage.label}ของ${recordLabel}`}
                                style={{
                                    borderColor: appColors.info,
                                    color: appColors.info,
                                }}
                                onClick={() => onOpenChildPage(record)}
                            />
                        </Tooltip>
                    )}
                    {definition.supportsDetail && (
                        <Button
                            icon={<EyeOutlined />}
                            aria-label={`ดูรายละเอียด${recordLabel}`}
                            loading={loadingViewId === record.id}
                            disabled={
                                actionInProgress && loadingViewId !== record.id
                            }
                            style={{
                                borderColor: appColors.info,
                                color: appColors.info,
                            }}
                            onClick={() => onView(record)}
                        />
                    )}
                    {!definition.readOnly && (
                        <Button
                            icon={<EditOutlined />}
                            aria-label={`แก้ไข${recordLabel}`}
                            loading={loadingEditId === record.id}
                            disabled={
                                actionInProgress && loadingEditId !== record.id
                            }
                            style={{
                                borderColor: appColors.warning,
                                color: appColors.warning,
                            }}
                            onClick={() => onEdit(record)}
                        />
                    )}
                </Space>
            )
        },
    }

    // A read-only list has no status or audit fields.
    return definition.readOnly
        ? [...fieldColumns, actionColumn]
        : [...fieldColumns, ...auditColumns, statusColumn, actionColumn]
}
