import { ReloadOutlined } from '@ant-design/icons'
import { Alert, Button, Card, Typography } from 'antd'
import { toast } from '../../../config/toast'
import { useCallback, useState } from 'react'
import { useAsyncData } from '../../../hooks/useAsyncData'
import StudentImportHistoryTable from './StudentImportHistoryTable'
import StudentImportPicker from './StudentImportPicker'
import {
    canDownloadImportResult,
    downloadBlob,
    getImportResultDownloadErrorMessage,
    parseImportError,
} from '../../imports/importUtils'
import {
    downloadStudentImportResult,
    getStudentImportHistory,
} from '../../../services/studentImportService'
import type { StudentImportHistory } from '../../../types/StudentImport'
import { logError } from '../../../utils/logger'

// API เรียงรายการล่าสุดมาก่อนอยู่แล้ว จึงคงลำดับตาม response
async function fetchImportHistory(): Promise<StudentImportHistory[]> {
    try {
        return await getStudentImportHistory()
    } catch (error) {
        logError('Unable to load student import history', error)
        const parsedError = await parseImportError(
            error,
            'โหลดประวัติการ Import นักศึกษาไม่สำเร็จ',
        )
        throw new Error(parsedError.message, { cause: error })
    }
}

export default function StudentImport() {
    const {
        data: history,
        loading: historyLoading,
        error,
        reload: loadHistory,
    } = useAsyncData(fetchImportHistory, { initialData: [] })
    const historyError = error instanceof Error ? error.message : null
    const [downloadingId, setDownloadingId] = useState<number | null>(null)

    const handleDownload = useCallback(
        async (record: StudentImportHistory) => {
            if (!canDownloadImportResult(record)) {
                return
            }

            try {
                setDownloadingId(record.id)
                const result = await downloadStudentImportResult(record.id)
                downloadBlob(result.blob, result.fileName)
                toast.success('ดาวน์โหลดไฟล์ผลลัพธ์สำเร็จ')
            } catch (error) {
                logError('Unable to download student import result', error)
                const parsedError = await parseImportError(
                    error,
                    'ดาวน์โหลดไฟล์ผลลัพธ์ไม่สำเร็จ',
                )
                toast.error(
                    getImportResultDownloadErrorMessage(
                        parsedError.status,
                        parsedError.message,
                    ),
                )
            } finally {
                setDownloadingId(null)
            }
        },
        [],
    )

    return (
        <div className="student-import-page">
            <div className="page-title-section">
                <div>
                    <Typography.Title level={1}>
                        ประวัติการ Import นักศึกษา
                    </Typography.Title>
                    <Typography.Paragraph>
                        ตรวจสอบสถานะและดาวน์โหลดผลลัพธ์การนำเข้าข้อมูลนักศึกษา
                    </Typography.Paragraph>
                </div>
            </div>

            <Card className="student-import-card">
                <StudentImportPicker
                    onImportComplete={loadHistory}
                />
            </Card>

            <Card className="student-import-card student-import-history">
                <div className="student-import-history-heading">
                    <Typography.Title level={4}>
                        รายการ Import ล่าสุด
                    </Typography.Title>
                    <Button
                        icon={<ReloadOutlined />}
                        loading={historyLoading}
                        onClick={loadHistory}
                    >
                        รีเฟรช
                    </Button>
                </div>

                {historyError && (
                    <Alert
                        className="student-import-history-error"
                        type="error"
                        showIcon
                        title="โหลดประวัติการ Import ไม่สำเร็จ"
                        description={historyError}
                        action={
                            <Button
                                danger
                                size="small"
                                icon={<ReloadOutlined />}
                                onClick={loadHistory}
                            >
                                รีเฟรช
                            </Button>
                        }
                    />
                )}

                <StudentImportHistoryTable
                    data={history}
                    loading={historyLoading}
                    downloadingId={downloadingId}
                    onDownload={(record) => void handleDownload(record)}
                />
            </Card>
        </div>
    )
}
