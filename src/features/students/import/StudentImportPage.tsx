import { Card, Typography } from 'antd'
import { toast, toastApiError } from '../../../config/toast'
import { useCallback, useEffect, useState } from 'react'
import RefreshButton from '../../../components/custom/RefreshButton'
import { useAsyncData } from '../../../hooks/useAsyncData'
import StudentImportHistoryTable from './StudentImportHistoryTable'
import StudentImportPicker from './StudentImportPicker'
import { isStudentImportRunning } from './studentImportUtils'
import {
    canDownloadImportResult,
    downloadBlob,
} from '../../imports/importUtils'
import {
    downloadStudentImportResult,
    getStudentImportHistory,
} from '../../../services/studentImportService'
import type { StudentImportHistory } from '../../../types/StudentImport'
import { logError } from '../../../utils/logger'

const POLL_INTERVAL_MS = 5000

function handleHistoryError(error: unknown) {
    logError('Unable to load student import history', error)
    toastApiError(error, 'โหลดประวัติการ Import นักศึกษาไม่สำเร็จ')
}

export default function StudentImport() {
    // API เรียงรายการล่าสุดมาก่อนอยู่แล้ว จึงคงลำดับตาม response
    const {
        data: history,
        setData: setHistory,
        loading: historyLoading,
        reload: loadHistory,
    } = useAsyncData<StudentImportHistory[]>(getStudentImportHistory, {
        initialData: [],
        onError: handleHistoryError,
    })
    const [downloadingId, setDownloadingId] = useState<number | null>(null)
    // Bumped after each import so the history shows its newest entry.
    const [importCount, setImportCount] = useState(0)

    // While an import is still running (one whose answer did not reach this
    // page, or one started elsewhere), follow it until the history shows
    // how it really ended.
    const hasRunningImport = history.some((record) => isStudentImportRunning(record))

    useEffect(() => {
        if (!hasRunningImport) return

        const intervalId = window.setInterval(() => {
            getStudentImportHistory().then(setHistory, (error: unknown) => {
                logError('Unable to refresh student import history', error)
            })
        }, POLL_INTERVAL_MS)

        return () => window.clearInterval(intervalId)
    }, [hasRunningImport, setHistory])

    const handleImportComplete = useCallback(async () => {
        setImportCount((count) => count + 1)
        await loadHistory()
    }, [loadHistory])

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
                toastApiError(error, 'ดาวน์โหลดไฟล์ผลลัพธ์ไม่สำเร็จ')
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
                    onImportComplete={handleImportComplete}
                />
            </Card>

            <Card className="student-import-card student-import-history">
                <div className="student-import-history-heading">
                    <Typography.Title level={4}>
                        รายการ Import ล่าสุด
                    </Typography.Title>
                    <RefreshButton
                        loading={historyLoading}
                        onClick={loadHistory}
                    />
                </div>

                <StudentImportHistoryTable
                    data={history}
                    loading={historyLoading}
                    downloadingId={downloadingId}
                    onDownload={(record) => void handleDownload(record)}
                    resetPageKey={importCount}
                />
            </Card>
        </div>
    )
}
