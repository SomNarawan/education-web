import {
    DownloadOutlined,
    ExclamationCircleOutlined,
    LoadingOutlined,
} from '@ant-design/icons'
import { Button, Progress, Tag } from 'antd'
import type { ColumnsType } from 'antd/es/table'
import type {
    GradeImportHistory,
    GradeImportStatus,
} from '../../types/GradeImport'
import { formatThaiDateTime } from '../../utils/dateFormat'
import { canDownloadImportResult } from '../imports/importUtils'
import {
    getProgress,
    getProgressStatus,
    isGradeImportFinished,
    isGradeImportRunning,
    statusDisplay,
} from './gradeImportUtils'

interface GradeImportColumnOptions {
    downloadingId: number | null
    onShowError: (record: GradeImportHistory) => void
    onDownload: (record: GradeImportHistory) => void
}

export function createGradeImportColumns({
    downloadingId,
    onShowError,
    onDownload,
}: GradeImportColumnOptions): ColumnsType<GradeImportHistory> {
    return [
        {
            title: 'ชื่อไฟล์',
            dataIndex: 'file_name',
            key: 'file_name',
            width: 210,
        },
        {
            title: 'หลักสูตร',
            dataIndex: 'curriculum_code',
            key: 'curriculum_code',
            width: 240,
            ellipsis: true,
        },
        {
            title: 'วันที่เริ่มงาน',
            dataIndex: 'started_at',
            key: 'started_at',
            width: 165,
            render: (value: string) => formatThaiDateTime(value),
        },
        {
            title: 'ความคืบหน้า',
            key: 'progress',
            width: 210,
            render: (_, record) => (
                <Progress
                    percent={getProgress(record)}
                    status={getProgressStatus(record.status)}
                    // A finished import shows 100% instead of the check icon.
                    format={
                        isGradeImportFinished(record.status)
                            ? (percent) => `${percent}%`
                            : undefined
                    }
                />
            ),
        },
        {
            title: 'สำเร็จ/ทั้งหมด',
            key: 'summary',
            width: 115,
            align: 'center',
            render: (_, record) =>
                `${record.success_count.toLocaleString('th-TH')}/${record.total_count.toLocaleString('th-TH')}`,
        },
        {
            title: 'สถานะ',
            dataIndex: 'status',
            key: 'status',
            width: 125,
            align: 'center',
            render: (status: GradeImportStatus) => {
                const display = statusDisplay[status]
                return <Tag color={display?.color}>{display?.label ?? status}</Tag>
            },
        },
        {
            title: 'สาเหตุ',
            dataIndex: 'error_message',
            key: 'error_message',
            width: 70,
            align: 'center',
            fixed: 'right',
            render: (value: string | null, record) =>
                value && !canDownloadImportResult(record) ? (
                    <Button
                        type="text"
                        danger
                        icon={<ExclamationCircleOutlined />}
                        aria-label={`ดูข้อผิดพลาดของไฟล์ ${record.file_name}`}
                        onClick={() => onShowError(record)}
                    />
                ) : (
                    '-'
                ),
        },
        {
            title: 'ผลลัพธ์',
            key: 'result',
            width: 190,
            align: 'center',
            fixed: 'right',
            render: (_, record) => {
                const isRunning = isGradeImportRunning(record.status)
                const canDownload = canDownloadImportResult(record)

                return (
                    <Button
                        type="link"
                        icon={isRunning ? <LoadingOutlined /> : <DownloadOutlined />}
                        disabled={!canDownload}
                        loading={downloadingId === record.id}
                        onClick={() => onDownload(record)}
                    >
                        {isRunning
                            ? statusDisplay[record.status].label
                            : canDownload
                              ? 'ดาวน์โหลดผลลัพธ์'
                              : 'ไม่มีไฟล์ผลลัพธ์'}
                    </Button>
                )
            },
        },
    ]
}
