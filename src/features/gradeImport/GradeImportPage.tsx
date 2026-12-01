import {
    CheckCircleOutlined,
    DeleteOutlined,
    DownloadOutlined,
    FileExcelOutlined,
    InboxOutlined,
    ReloadOutlined,
    UploadOutlined,
} from '@ant-design/icons'
import {
    Button,
    Card,
    Col,
    Empty,
    Form,
    Modal,
    Row,
    Space,
    Table,
    Typography,
    Upload,
} from 'antd'
import { toast } from '../../config/toast'
import type { UploadProps } from 'antd'
import { useCallback, useMemo, useState } from 'react'
import ListOfValueSelect from '../../components/custom/ListOfValueSelect'
import { renderRequiredFormMark } from '../../components/custom/RequiredFormMark'
import { useAsyncData } from '../../hooks/useAsyncData'
import {
    canDownloadImportResult,
    downloadBlob,
    getImportResultDownloadErrorMessage,
    parseImportError,
    validateXlsxImportFile,
} from '../imports/importUtils'
import {
    downloadGradeImportTemplate,
    downloadGradeImportResult,
    importGrades,
} from '../../services/gradeImportService'
import { getCurriculums } from '../../services/listOfValueService'
import type { GradeImportHistory } from '../../types/GradeImport'
import type { Curriculum } from '../../types/MasterData'
import { logError } from '../../utils/logger'
import { createGradeImportColumns } from './gradeImportColumns'
import { getErrorMessage } from './gradeImportUtils'
import { useGradeImportHistory } from './useGradeImportHistory'

const excelMimeType =
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'

interface GradeImportFormValues {
    curriculumId: number
}

function handleCurriculumsError(error: unknown) {
    logError('Unable to load curriculums', error)
    toast.error('โหลดข้อมูลหลักสูตรไม่สำเร็จ')
}

export default function GradeImport() {
    const [selectionForm] = Form.useForm<GradeImportFormValues>()
    const { data: curriculums, loading: curriculumsLoading } = useAsyncData<
        Curriculum[]
    >(getCurriculums, {
        initialData: [],
        onError: handleCurriculumsError,
    })
    const {
        history,
        loading: historyLoading,
        reload: loadHistory,
        addImport,
    } = useGradeImportHistory()
    const [selectedFile, setSelectedFile] = useState<File | null>(null)
    const [fileError, setFileError] = useState<string | null>(null)
    const [importing, setImporting] = useState(false)
    const [templateDownloading, setTemplateDownloading] = useState(false)
    const [downloadingId, setDownloadingId] = useState<number | null>(null)
    const [errorRecord, setErrorRecord] = useState<GradeImportHistory | null>(
        null,
    )

    const beforeUpload: UploadProps['beforeUpload'] = (file) => {
        const validationError = validateXlsxImportFile(
            file,
            'กรุณาเลือกไฟล์ผลการเรียนที่ต้องการนำเข้า',
        )

        if (validationError) {
            setFileError(validationError)
            return Upload.LIST_IGNORE
        }

        setSelectedFile(file)
        setFileError(null)
        return false
    }

    const handleDownloadTemplate = async () => {
        try {
            setTemplateDownloading(true)
            const blob = await downloadGradeImportTemplate()
            downloadBlob(blob, 'Import Grade Template.xlsx')
            toast.success('ดาวน์โหลดไฟล์ Template สำเร็จ')
        } catch (error) {
            logError('Unable to download grade import template', error)
            toast.error(
                getErrorMessage(error, 'ไม่สามารถดาวน์โหลดไฟล์ Template ได้'),
            )
        } finally {
            setTemplateDownloading(false)
        }
    }

    const handleImport = async () => {
        const validationError = validateXlsxImportFile(
            selectedFile,
            'กรุณาเลือกไฟล์ผลการเรียนที่ต้องการนำเข้า',
        )
        setFileError(validationError)

        let values: GradeImportFormValues

        try {
            values = await selectionForm.validateFields()
        } catch {
            return
        }

        if (validationError || !selectedFile) {
            return
        }

        const curriculum = curriculums.find(
            (item) => item.id === values.curriculumId,
        )

        if (!curriculum) return

        try {
            setImporting(true)
            const record = await importGrades(
                selectedFile,
                curriculum.id,
                curriculum.name_th,
            )
            setSelectedFile(null)
            addImport(record)
        } catch (error) {
            logError('Unable to import grades', error)
            toast.error(
                getErrorMessage(error, 'ไม่สามารถเพิ่มงานนำเข้าเกรดได้'),
            )
        } finally {
            setImporting(false)
        }
    }

    const handleDownload = useCallback(
        async (record: GradeImportHistory) => {
            if (!canDownloadImportResult(record)) {
                return
            }

            try {
                setDownloadingId(record.id)
                const result = await downloadGradeImportResult(record.id)
                downloadBlob(result.blob, result.fileName)
                toast.success('ดาวน์โหลดไฟล์ผลลัพธ์สำเร็จ')
            } catch (error) {
                logError('Unable to download grade import result', error)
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

    const columns = useMemo(
        () =>
            createGradeImportColumns({
                downloadingId,
                onShowError: setErrorRecord,
                onDownload: (record) => void handleDownload(record),
            }),
        [downloadingId, handleDownload],
    )

    const uploadProps: UploadProps = {
        accept: `.xlsx,${excelMimeType}`,
        beforeUpload,
        disabled: importing,
        fileList: [],
        maxCount: 1,
        multiple: false,
        showUploadList: false,
    }

    return (
        <div className="student-import-page grade-import-page">
            <div className="page-title-section">
                <div>
                    <Typography.Title level={1}>นำเข้าเกรด</Typography.Title>
                    <Typography.Paragraph>
                        ระบบจะประมวลผลแบบเบื้องหลังและสร้างข้อมูลผลการเรียนแยกตามรหัสนิสิต
                    </Typography.Paragraph>
                </div>
            </div>

            <Card className="student-import-card">
                <div className="student-import-inline-picker">
                    <Form
                        form={selectionForm}
                        layout="vertical"
                        requiredMark={renderRequiredFormMark}
                    >
                        <Row gutter={[16, 16]}>
                            <Col xs={24} md={12}>
                                <Form.Item
                                    label="หลักสูตร"
                                    name="curriculumId"
                                    rules={[
                                        {
                                            required: true,
                                            message: 'กรุณาเลือกหลักสูตร',
                                        },
                                    ]}
                                >
                                    <ListOfValueSelect<number>
                                        allowClear
                                        showSearch
                                        optionFilterProp="label"
                                        loading={curriculumsLoading}
                                        disabled={importing}
                                        placeholder="เลือกหลักสูตร"
                                        options={curriculums.map((item) => ({
                                            label: item.name_th,
                                            value: item.id,
                                        }))}
                                    />
                                </Form.Item>
                            </Col>
                        </Row>

                        <Form.Item
                        label="ไฟล์นำเข้าเกรด"
                        required
                        validateStatus={fileError ? 'error' : undefined}
                        help={fileError}
                        style={{ marginBottom: 0 }}
                    >
                        <div
                            className={
                                fileError
                                    ? 'student-import-upload-field student-import-upload-field-error'
                                    : 'student-import-upload-field'
                            }
                        >
                            <Upload.Dragger {...uploadProps}>
                                <p className="ant-upload-drag-icon">
                                    <InboxOutlined />
                                </p>
                                <p className="ant-upload-text">
                                    เลือกไฟล์ หรือลากไฟล์มาวางเพื่อนำเข้าเกรด
                                </p>
                                <p className="ant-upload-hint">
                                    รองรับเฉพาะไฟล์ .xlsx ขนาดไม่เกิน 20 MB
                                </p>
                            </Upload.Dragger>
                        </div>
                        </Form.Item>
                    </Form>

                    {selectedFile && (
                        <div className="student-import-selected-file" role="status">
                            <div className="student-import-selected-file-icon">
                                <FileExcelOutlined />
                            </div>
                            <div className="student-import-selected-file-info">
                                <Space size={6}>
                                    <CheckCircleOutlined />
                                    <strong>เลือกไฟล์แล้ว</strong>
                                </Space>
                                <Typography.Text ellipsis={{ tooltip: selectedFile.name }}>
                                    {selectedFile.name}
                                </Typography.Text>
                            </div>
                            <Button
                                type="text"
                                danger
                                icon={<DeleteOutlined />}
                                disabled={importing}
                                onClick={() => setSelectedFile(null)}
                            >
                                ลบไฟล์
                            </Button>
                        </div>
                    )}

                    <div className="student-import-actions">
                        <Button
                            size="large"
                            icon={<DownloadOutlined />}
                            loading={templateDownloading}
                            disabled={importing}
                            onClick={() => void handleDownloadTemplate()}
                        >
                            ดาวน์โหลดไฟล์ Template
                        </Button>
                        <Button
                            type="primary"
                            size="large"
                            icon={<UploadOutlined />}
                            loading={importing}
                            disabled={importing}
                            onClick={() => void handleImport()}
                        >
                            {importing ? 'กำลังอัปโหลด' : 'Import เกรด'}
                        </Button>
                    </div>
                </div>
            </Card>

            <Card className="student-import-card student-import-history">
                <div className="student-import-history-heading">
                    <div>
                        <Typography.Title level={4}>งานนำเข้าเกรด</Typography.Title>
                        <Typography.Text type="secondary">
                            หนึ่งรายการนับความสำเร็จตามจำนวนนิสิตที่สร้างไฟล์ครบถ้วน
                        </Typography.Text>
                    </div>
                    <Button
                        icon={<ReloadOutlined />}
                        loading={historyLoading}
                        onClick={loadHistory}
                    >
                        รีเฟรช
                    </Button>
                </div>

                <Table<GradeImportHistory>
                    rowKey="id"
                    columns={columns}
                    dataSource={history}
                    loading={historyLoading}
                    pagination={{ pageSize: 10, showSizeChanger: false }}
                    tableLayout="fixed"
                    scroll={{ x: 1330 }}
                    locale={{
                        emptyText: (
                            <Empty
                                image={Empty.PRESENTED_IMAGE_SIMPLE}
                                description="ยังไม่มีงานนำเข้าเกรด"
                            />
                        ),
                    }}
                />
            </Card>

            <Modal
                open={errorRecord !== null}
                title="รายละเอียดข้อผิดพลาด"
                footer={null}
                onCancel={() => setErrorRecord(null)}
            >
                <Typography.Paragraph
                    style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}
                >
                    {errorRecord?.error_message ?? 'ไม่มีรายละเอียดข้อผิดพลาด'}
                </Typography.Paragraph>
            </Modal>
        </div>
    )
}
