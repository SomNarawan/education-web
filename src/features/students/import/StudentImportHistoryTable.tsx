import {
    DownloadOutlined,
    ExclamationCircleOutlined,
    LoadingOutlined,
} from '@ant-design/icons'
import { Button, Empty, Modal, Tag, Typography } from 'antd'
import type { ColumnsType } from 'antd/es/table'
import { useCallback, useMemo, useState } from 'react'
import { toastApiError } from '../../../config/toast'
import { useAsyncData } from '../../../hooks/useAsyncData'
import CustomTable from '../../../components/custom/CustomTable'
import { canDownloadImportResult } from '../../imports/importUtils'
import { getSystemDepartments } from '../../../services/listOfValueService'
import type {
    StudentImportHistory,
    StudentImportStatus,
} from '../../../types/StudentImport'
import type { ListOfValue } from '../../../types/ListOfValue'
import { formatThaiDateTime } from '../../../utils/dateFormat'
import { logError } from '../../../utils/logger'

const statusDisplay: Record<
    StudentImportStatus,
    { color: string; label: string }
> = {
    processing: { color: 'processing', label: 'กำลังนำเข้า' },
    completed: { color: 'success', label: 'สำเร็จ' },
    completed_with_errors: { color: 'warning', label: 'สำเร็จบางส่วน' },
    failed: { color: 'error', label: 'ไม่สำเร็จ' },
}

interface StudentImportHistoryTableProps {
    data: StudentImportHistory[]
    loading: boolean
    downloadingId: number | null
    onDownload: (record: StudentImportHistory) => void
    /** Changes after an import, to show the newest entry on page one. */
    resetPageKey?: unknown
}

function getDownloadButton(record: StudentImportHistory) {
    if (record.status === 'processing') {
        return {
            disabled: true,
            label: 'กำลังประมวลผล',
            icon: <LoadingOutlined />,
        }
    }

    if (record.total_count === 0) {
        return {
            disabled: true,
            label: 'ไม่มีไฟล์ผลลัพธ์',
            icon: <DownloadOutlined />,
        }
    }

    return {
        disabled: !canDownloadImportResult(record),
        label: 'ดาวน์โหลดผลลัพธ์',
        icon: <DownloadOutlined />,
    }
}

function handleDepartmentsError(error: unknown) {
    logError('Unable to load departments for student import history', error)
    toastApiError(error, 'โหลดข้อมูลภาควิชาไม่สำเร็จ')
}

export default function StudentImportHistoryTable({
    data,
    loading,
    downloadingId,
    onDownload,
    resetPageKey,
}: StudentImportHistoryTableProps) {
    const [errorRecord, setErrorRecord] = useState<StudentImportHistory | null>(
        null,
    )
    const { data: departments } = useAsyncData<ListOfValue[]>(
        getSystemDepartments,
        { initialData: [], onError: handleDepartmentsError },
    )
    const departmentNames = useMemo(
        () =>
            new Map(
                departments.map((department) => [
                    department.id,
                    department.name_th,
                ]),
            ),
        [departments],
    )

    // Search what the table shows, not the raw ids and status codes.
    const getHistorySearchText = useCallback(
        (record: StudentImportHistory) =>
            [
                record.file_name,
                record.system_department_id
                    ? departmentNames.get(record.system_department_id)
                    : undefined,
                record.curriculum_code,
                record.curriculum_plan_name_th,
                formatThaiDateTime(record.started_at),
                record.imported_by,
                statusDisplay[record.status]?.label,
            ]
                .filter(Boolean)
                .join(' '),
        [departmentNames],
    )

    const columns = useMemo<ColumnsType<StudentImportHistory>>(
        () => [
            {
                title: 'ชื่อไฟล์',
                dataIndex: 'file_name',
                key: 'file_name',
            },
            {
                title: 'ภาควิชา',
                dataIndex: 'system_department_id',
                key: 'system_department_id',
                render: (value: number | null) =>
                    value ? (departmentNames.get(value) ?? '-') : '-',
            },
            {
                title: 'หลักสูตร',
                dataIndex: 'curriculum_code',
                key: 'curriculum_code',
            },
            {
                title: 'แผนการเรียน',
                dataIndex: 'curriculum_plan_name_th',
                key: 'curriculum_plan_name_th',
            },
            {
                title: 'วันที่นำเข้า',
                dataIndex: 'started_at',
                key: 'started_at',
                render: (value: string) => formatThaiDateTime(value),
            },
            {
                title: 'ผู้นำเข้า',
                dataIndex: 'imported_by',
                key: 'imported_by',
                width: 90,
            },
            {
                title: 'จำนวนทั้งหมด',
                dataIndex: 'total_count',
                key: 'total_count',
                width: 90,
                align: 'center',
                render: (value: number) => value.toLocaleString('th-TH'),
            },
            {
                title: 'สำเร็จ',
                dataIndex: 'success_count',
                key: 'success_count',
                width: 75,
                align: 'center',
                render: (value: number) => value.toLocaleString('th-TH'),
            },
            {
                title: 'ไม่สำเร็จ',
                dataIndex: 'failed_count',
                key: 'failed_count',
                width: 80,
                align: 'center',
                render: (value: number) => value.toLocaleString('th-TH'),
            },
            {
                title: 'สถานะ',
                dataIndex: 'status',
                key: 'status',
                width: 110,
                align: 'center',
                render: (status: StudentImportStatus) => {
                    const display = statusDisplay[status]

                    return display ? (
                        <Tag color={display.color}>{display.label}</Tag>
                    ) : (
                        <Tag>{status || '-'}</Tag>
                    )
                },
            },
            {
                title: 'สาเหตุ',
                dataIndex: 'error_message',
                key: 'error_message',
                width: 80,
                align: 'center',
                render: (value: string | null, record) =>
                    value ? (
                        <Button
                            className={'student-import-reason-button'}
                            type="text"
                            danger
                            icon={<ExclamationCircleOutlined />}
                            aria-label={`ดูสาเหตุที่ Import ไฟล์ ${record.file_name} ไม่สำเร็จ`}
                            onClick={() => setErrorRecord(record)}
                        />
                    ) : (
                        '-'
                    ),
            },
            {
                title: 'ผลลัพธ์',
                key: 'action',
                width: 220,
                align: 'center',
                render: (_, record) => {
                    const downloadButton = getDownloadButton(record)

                    return (
                        <Button
                            type="link"
                            icon={downloadButton.icon}
                            disabled={downloadButton.disabled}
                            loading={downloadingId === record.id}
                            onClick={() => onDownload(record)}
                        >
                            {downloadButton.label}
                        </Button>
                    )
                },
            },
        ],
        [departmentNames, downloadingId, onDownload],
    )

    return (
        <>
            <CustomTable<StudentImportHistory>
                rowKey="id"
                noColumnTitle="ลำดับ"
                noColumnWidth={72}
                columns={columns}
                dataSource={data}
                loading={loading}
                tableLayout={'fixed'}
                searchPlaceholder="ค้นหาชื่อไฟล์ ภาควิชา สถานะ หรือผู้นำเข้า"
                searchText={getHistorySearchText}
                resetPageKey={resetPageKey}
                locale={{
                    emptyText: (
                        <Empty
                            image={Empty.PRESENTED_IMAGE_SIMPLE}
                            description="ยังไม่มีประวัติการ Import นักศึกษา"
                        />
                    ),
                }}
            />

            <Modal
                open={errorRecord !== null}
                title="รายละเอียดข้อผิดพลาด"
                footer={null}
                onCancel={() => setErrorRecord(null)}
            >
                <Typography.Paragraph
                    style={{
                        whiteSpace: 'pre-wrap',
                        overflowWrap: 'anywhere',
                    }}
                >
                    {errorRecord?.error_message ||
                        'ไม่มีรายละเอียดข้อผิดพลาด'}
                </Typography.Paragraph>
            </Modal>
        </>
    )
}
