import {
    CheckCircleOutlined,
    DeleteOutlined,
    DownloadOutlined,
    FileExcelOutlined,
    InboxOutlined,
    UploadOutlined,
} from '@ant-design/icons'
import {
    Alert,
    Button,
    Col,
    Form,
    Progress,
    Row,
    Space,
    Typography,
    Upload,
} from 'antd'
import { toast, toastApiError } from '../../../config/toast'
import type { UploadProps } from 'antd'
import { useCallback, useRef, useState } from 'react'
import { useAsyncData } from '../../../hooks/useAsyncData'
import ListOfValueSelect from '../../../components/custom/ListOfValueSelect'
import {
    buildFileName,
    downloadBlob,
    validateXlsxImportFile,
} from '../../imports/importUtils'
import {
    getCurriculums,
    getSystemDepartments,
} from '../../../services/listOfValueService'
import { getStudyPlans } from '../../../services/masterDataService'
import {
    downloadStudentImportTemplate,
    importStudents,
} from '../../../services/studentImportService'
import type { Curriculum, StudyPlan } from '../../../types/MasterData'
import type { ListOfValue } from '../../../types/ListOfValue'
import {
    runStudentImportOnce,
    studentImportSummaryMessage,
} from './studentImportUtils'
import {
    applyApiFieldErrors,
    getApiErrorStatus,
    getApiFieldErrors,
    isNetworkError,
} from '../../../utils/apiError'
import { logError } from '../../../utils/logger'

// The API names these fields differently from the form.
const apiFieldNames = {
    system_department_id: 'departmentId',
    curriculum_id: 'curriculumId',
    study_plan_id: 'studyPlanId',
}

const excelMimeType =
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'

interface StudentImportPickerProps {
    onImportComplete: () => void | Promise<void>
}

interface StudentImportFormValues {
    departmentId: number
    curriculumId: number
    studyPlanId: number
}

function handleCurriculumsError(error: unknown) {
    logError('Unable to load curriculums', error)
    toastApiError(error, 'โหลดข้อมูลหลักสูตรไม่สำเร็จ')
}

function handleDepartmentsError(error: unknown) {
    logError('Unable to load system departments', error)
    toastApiError(error, 'โหลดข้อมูลภาควิชาไม่สำเร็จ')
}

function handleStudyPlansError(error: unknown) {
    logError('Unable to load study plans', error)
    toastApiError(error, 'โหลดข้อมูลแผนการเรียนไม่สำเร็จ')
}

export default function StudentImportPicker({
    onImportComplete,
}: StudentImportPickerProps) {
    const importLock = useRef(false)
    const [selectionForm] = Form.useForm<StudentImportFormValues>()
    const [selectedFile, setSelectedFile] = useState<File | null>(null)
    const [fileError, setFileError] = useState<string | null>(null)
    const [selectedCurriculumId, setSelectedCurriculumId] = useState<
        number | undefined
    >()
    const [importing, setImporting] = useState(false)
    const [templateDownloading, setTemplateDownloading] = useState(false)
    const [uploadPercent, setUploadPercent] = useState(0)

    const { data: curriculums, loading: curriculumsLoading } = useAsyncData<
        Curriculum[]
    >(getCurriculums, {
        initialData: [],
        onError: handleCurriculumsError,
    })
    const { data: departments, loading: departmentsLoading } = useAsyncData<
        ListOfValue[]
    >(getSystemDepartments, {
        initialData: [],
        onError: handleDepartmentsError,
    })
    const fetchStudyPlans = useCallback(
        async () => (selectedCurriculumId ? getStudyPlans(selectedCurriculumId) : []),
        [selectedCurriculumId],
    )
    const { data: studyPlans, loading: studyPlansLoading } = useAsyncData<
        StudyPlan[]
    >(fetchStudyPlans, {
        initialData: [],
        enabled: Boolean(selectedCurriculumId),
        onError: handleStudyPlansError,
    })

    const handleCurriculumChange = (curriculumId?: number) => {
        setSelectedCurriculumId(curriculumId)
        selectionForm.setFieldValue('studyPlanId', undefined)
    }

    const handleDownloadTemplate = async () => {
        let values: Pick<StudentImportFormValues, 'curriculumId' | 'studyPlanId'>

        try {
            values = await selectionForm.validateFields([
                'curriculumId',
                'studyPlanId',
            ])
        } catch {
            return
        }

        const curriculum = curriculums.find(
            (item) => item.id === values.curriculumId,
        )
        const studyPlan = studyPlans.find(
            (item) => item.id === values.studyPlanId,
        )

        if (!curriculum || !studyPlan) return

        try {
            setTemplateDownloading(true)
            const blob = await downloadStudentImportTemplate(curriculum.id)
            downloadBlob(
                blob,
                buildFileName(
                    [
                        'Import Student Template',
                        curriculum.name_th,
                        studyPlan.name_th,
                    ],
                    'xlsx',
                ),
            )
            toast.success('ดาวน์โหลดไฟล์ Template สำเร็จ')
        } catch (error) {
            logError('Unable to download student import template', error)
            applyApiFieldErrors(selectionForm, error, apiFieldNames)
            toastApiError(error, 'ดาวน์โหลดไฟล์ Template นักศึกษาไม่สำเร็จ')
        } finally {
            setTemplateDownloading(false)
        }
    }

    const handleImport = async () => {
        const validationError = validateXlsxImportFile(
            selectedFile,
            'กรุณาเลือกไฟล์ .xlsx ที่ต้องการนำเข้า',
        )
        setFileError(validationError)

        let values: StudentImportFormValues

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
        const studyPlan = studyPlans.find(
            (item) => item.id === values.studyPlanId,
        )

        if (!curriculum || !studyPlan) return

        await runStudentImportOnce(importLock, async () => {
            let refreshHistory = false
            // Whether the whole file reached the server before the error.
            let fileSent = false

            try {
                setImporting(true)
                setUploadPercent(0)
                const result = await importStudents(
                    selectedFile,
                    values.departmentId,
                    curriculum.id,
                    studyPlan.id,
                    (progressEvent) => {
                        if (!progressEvent.total) return

                        fileSent = progressEvent.loaded >= progressEvent.total
                        setUploadPercent(
                            Math.min(
                                99,
                                Math.round(
                                    (progressEvent.loaded /
                                        progressEvent.total) *
                                        100,
                                ),
                            ),
                        )
                    },
                )

                setUploadPercent(100)
                const { summary } = result
                if (!summary) {
                    toast.warning('ไม่ได้รับข้อมูลสรุปการนำเข้า กรุณาตรวจสอบประวัติการ Import')
                } else {
                    const summaryMessage = studentImportSummaryMessage(summary)

                    if (summary.failed === 0) {
                        toast.success(summaryMessage)
                    } else if (summary.success === 0) {
                        toast.error(summaryMessage)
                    } else {
                        toast.warning(summaryMessage)
                    }
                }

                setSelectedFile(null)
                refreshHistory = true
            } catch (error) {
                logError('Unable to import students', error)
                applyApiFieldErrors(selectionForm, error, apiFieldNames)
                setFileError(getApiFieldErrors(error).file?.[0] ?? null)
                if (fileSent && isNetworkError(error)) {
                    // The server got the file but its answer never arrived
                    // (a proxy gave up, or PHP stopped). The import may still
                    // be running or may have stopped: the history says which.
                    toast.warning(
                        'ส่งไฟล์ครบแล้ว แต่ไม่ได้รับผลการนำเข้าจากเซิร์ฟเวอร์ ดูสถานะจริงในรายการ Import ล่าสุดด้านล่าง',
                    )
                } else {
                    toastApiError(error, 'นำเข้านักศึกษาไม่สำเร็จ')
                }
                // After a 401 the interceptor is already leaving the page.
                refreshHistory = getApiErrorStatus(error) !== 401
            } finally {
                if (refreshHistory) {
                    await onImportComplete()
                }

                setImporting(false)
            }
        })
    }

    const beforeUpload: UploadProps['beforeUpload'] = (file) => {
        const validationError = validateXlsxImportFile(
            file,
            'กรุณาเลือกไฟล์ .xlsx ที่ต้องการนำเข้า',
        )

        if (validationError) {
            // Drop the earlier file too, so Import cannot send a file other
            // than the one just picked.
            setSelectedFile(null)
            setFileError(validationError)
            return Upload.LIST_IGNORE
        }

        setSelectedFile(file)
        setFileError(null)
        setUploadPercent(0)
        return false
    }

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
        <div className="student-import-inline-picker">
            <Form
                form={selectionForm}
                layout={'vertical'}
            >
                <Row gutter={[16, 16]}>
                    <Col xs={24} md={8}>
                        <Form.Item
                            label={'ภาควิชา'}
                            name="departmentId"
                            rules={[
                                {
                                    required: true,
                                    message: 'กรุณาเลือกภาควิชา',
                                },
                            ]}
                        >
                            <ListOfValueSelect<number>
                                allowClear
                                showSearch
                                optionFilterProp={'label'}
                                loading={departmentsLoading}
                                disabled={importing}
                                placeholder={'เลือกภาควิชา'}
                                options={departments.map((department) => ({
                                    label: department.name_th,
                                    value: department.id,
                                }))}
                            />
                        </Form.Item>
                    </Col>
                    <Col xs={24} md={8}>
                        <Form.Item
                            label={'หลักสูตร'}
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
                                optionFilterProp={'label'}
                                loading={curriculumsLoading}
                                disabled={importing}
                                placeholder={'เลือกหลักสูตร'}
                                options={curriculums.map((curriculum) => ({
                                    label: curriculum.name_th,
                                    value: curriculum.id,
                                }))}
                                onChange={handleCurriculumChange}
                            />
                        </Form.Item>
                    </Col>
                    <Col xs={24} md={8}>
                        <Form.Item
                            label={'แผนการเรียน'}
                            name="studyPlanId"
                            rules={[
                                {
                                    required: true,
                                    message: 'กรุณาเลือกแผนการเรียน',
                                },
                            ]}
                        >
                            <ListOfValueSelect<number>
                                allowClear
                                showSearch
                                optionFilterProp={'label'}
                                loading={studyPlansLoading}
                                disabled={!selectedCurriculumId || importing}
                                placeholder={
                                    selectedCurriculumId
                                        ? 'เลือกแผนการเรียน'
                                        : 'กรุณาเลือกหลักสูตรก่อน'
                                }
                                options={studyPlans.map((studyPlan) => ({
                                    label: studyPlan.name_th,
                                    value: studyPlan.id,
                                }))}
                            />
                        </Form.Item>
                    </Col>
                </Row>

                <Form.Item
                label="ไฟล์นำเข้านิสิต"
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
                            เลือกไฟล์ หรือลากไฟล์มาวางเพื่อ Import นักศึกษา
                        </p>
                        <p className="ant-upload-hint">
                            รองรับเฉพาะไฟล์ .xlsx ขนาดไม่เกิน 20 MB
                        </p>
                    </Upload.Dragger>
                </div>
                </Form.Item>
            </Form>

            {selectedFile && (
                <div
                    className="student-import-selected-file"
                    role="status"
                    aria-live="polite"
                >
                    <div className="student-import-selected-file-icon">
                        <FileExcelOutlined />
                    </div>
                    <div className="student-import-selected-file-info">
                        <Space size={6}>
                            <CheckCircleOutlined />
                            <strong>เลือกไฟล์แล้ว</strong>
                        </Space>
                        <Typography.Text
                            ellipsis={{ tooltip: selectedFile.name }}
                        >
                            {selectedFile.name}
                        </Typography.Text>
                    </div>
                    <Button
                        type="text"
                        danger
                        icon={<DeleteOutlined />}
                        disabled={importing}
                        onClick={() => {
                            setSelectedFile(null)
                            setFileError(null)
                        }}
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
                    disabled={importing || templateDownloading}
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
                    {importing ? 'กำลังประมวลผล' : 'Import นักศึกษา'}
                </Button>
            </div>

            {importing && (
                <Alert
                    type="info"
                    showIcon
                    title="ระบบกำลังประมวลผลไฟล์ กรุณารอสักครู่"
                    description={
                        <Progress
                            percent={uploadPercent}
                            status="active"
                            aria-label={`อัปโหลดแล้ว ${uploadPercent} เปอร์เซ็นต์`}
                        />
                    }
                />
            )}
        </div>
    )
}
