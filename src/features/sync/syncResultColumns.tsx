import { InfoCircleOutlined } from '@ant-design/icons'
import { Button, Tag, Tooltip } from 'antd'
import type { ColumnsType, ColumnType } from 'antd/es/table'
import { appColors } from '../../config/appColors'
import type { SyncRunRow, SyncStatus } from '../../types/SyncData'
import { syncStatusDisplay } from './syncStatus'

function renderCount(value: number | null) {
    return value?.toLocaleString() ?? '-'
}

export function createSyncStatusColumn<T extends SyncRunRow>(): ColumnType<T> {
    return {
        title: 'ผลการ Sync',
        dataIndex: 'status',
        key: 'status',
        align: 'center',
        render: (status: SyncStatus) => {
            const display = syncStatusDisplay[status]
            return <Tag color={display.color}>{display.label}</Tag>
        },
    }
}

export function createSyncDetailColumn<T extends SyncRunRow>(
    onViewResult: (record: T) => void,
): ColumnType<T> {
    return {
        title: 'รายละเอียด',
        key: 'result',
        width: 100,
        align: 'center',
        render: (_, record) => {
            if (!record.result) return '-'

            const isFailed = record.status === 'failed'

            return (
                <Tooltip title="ดูรายละเอียดผลการ Sync">
                    <Button
                        className="student-import-reason-button"
                        type="text"
                        danger={isFailed}
                        size="small"
                        aria-label={
                            `ดูรายละเอียดผลการ Sync ${record.label}`
                        }
                        icon={<InfoCircleOutlined />}
                        onClick={() => onViewResult(record)}
                        style={isFailed
                            ? undefined
                            : { color: appColors.info }}
                    />
                </Tooltip>
            )
        },
    }
}

/** The columns that say how the latest sync of each data type went. */
export function createSyncResultColumns<T extends SyncRunRow>(
    onViewResult: (record: T) => void,
): ColumnsType<T> {
    return [
        {
            title: 'ประเภทข้อมูล',
            dataIndex: 'label',
            key: 'label',
        },
        {
            title: 'จำนวนที่เพิ่ม',
            dataIndex: 'inserted',
            key: 'inserted',
            align: 'center',
            render: renderCount,
        },
        {
            title: 'จำนวนที่แก้ไข',
            dataIndex: 'updated',
            key: 'updated',
            align: 'center',
            render: renderCount,
        },
        {
            title: 'จำนวนที่ปิดใช้งาน',
            dataIndex: 'inactivated',
            key: 'inactivated',
            align: 'center',
            render: renderCount,
        },
        {
            title: 'จำนวนที่ไม่ได้ update',
            dataIndex: 'skipped',
            key: 'skipped',
            align: 'center',
            render: renderCount,
        },
        createSyncStatusColumn<T>(),
        createSyncDetailColumn<T>(onViewResult),
    ]
}
