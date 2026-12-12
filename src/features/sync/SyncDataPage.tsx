import { EyeOutlined, SyncOutlined } from '@ant-design/icons'
import {
    Button,
    Form,
    Modal,
    Select,
    Space,
    Typography,
} from 'antd'
import { toast, toastApiError } from '../../config/toast'
import type { ColumnsType } from 'antd/es/table'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import CustomTable from '../../components/custom/CustomTable'
import RefreshButton from '../../components/custom/RefreshButton'
import { renderRequiredFormMark } from '../../components/custom/RequiredFormMark'
import { useAsyncData } from '../../hooks/useAsyncData'
import { appColors } from '../../config/appColors'
import {
    getAcademicCalendarSyncOutcome,
} from './academicCalendarSyncOutcome'
import {
    mapHistoryToRecords,
    mapSyncResult,
} from './syncData'
import { createSyncResultColumns } from './syncResultColumns'
import { getStudyPlanSyncOutcome } from './studyPlanSyncOutcome'
import { useStudyPlanSyncSelection } from './useStudyPlanSyncSelection'
import ListOfValueSelect from '../../components/custom/ListOfValueSelect'
import { describeApiError } from '../../utils/apiError'
import { syncAcademicCalendars } from '../../services/academicCalendarService'
import {
    getSyncHistory,
    syncMasterData,
    syncStudyPlan,
} from '../../services/syncService'
import type {
    SyncTableDataType,
    SyncTableRecord,
} from '../../types/SyncData'
import {
    createAcademicYearOptions,
    createAcademicYearRange,
} from '../../utils/academicYear'
import { logError } from '../../utils/logger'

const currentAcademicYear = new Date().getFullYear()
const emptyHistoryRecords = mapHistoryToRecords([])

async function fetchSyncRecords(): Promise<SyncTableRecord[]> {
    return mapHistoryToRecords(await getSyncHistory())
}

function handleHistoryError(error: unknown) {
    logError('Unable to load sync history', error)
    toastApiError(error, 'โหลดสถานะ Sync ล่าสุดไม่สำเร็จ')
}
const academicYearOptions = createAcademicYearOptions(
    createAcademicYearRange(currentAcademicYear, 9, 1),
)

export default function SyncData() {
    const navigate = useNavigate()
    const [syncingType, setSyncingType] =
        useState<SyncTableDataType | null>(null)
    const [resultRecord, setResultRecord] =
        useState<SyncTableRecord | null>(null)
    const {
        data: records,
        setData: setRecords,
        loading: historyLoading,
        reload: loadSyncHistory,
    } = useAsyncData(fetchSyncRecords, {
        initialData: emptyHistoryRecords,
        onError: handleHistoryError,
    })
    const [selectedAcademicYears, setSelectedAcademicYears] = useState<number[]>(
        [currentAcademicYear],
    )
    const [academicYearValidationError, setAcademicYearValidationError] =
        useState(false)
    const studyPlanSelection = useStudyPlanSyncSelection()

    const updateRecord = (
        dataType: SyncTableDataType,
        values: Partial<SyncTableRecord>,
    ) => {
        setRecords((currentRecords) =>
            currentRecords.map((record) =>
                record.key === dataType
                    ? { ...record, ...values }
                    : record,
            ),
        )
    }

    const handleSync = async (dataType: SyncTableDataType) => {
        if (
            dataType === 'academic-calendar' &&
            selectedAcademicYears.length === 0
        ) {
            setAcademicYearValidationError(true)
            toast.warning('กรุณาเลือกปีการศึกษาอย่างน้อย 1 ปี')
            return
        }

        if (dataType === 'academic-calendar') {
            setAcademicYearValidationError(false)
        }

        const studyPlanTarget = dataType === 'study-plan'
            ? studyPlanSelection.validate()
            : null

        if (dataType === 'study-plan' && studyPlanTarget === null) {
            toast.warning('กรุณาเลือกหลักสูตรและแผนการเรียน')
            return
        }

        try {
            setSyncingType(dataType)

            updateRecord(dataType, {
                status: 'running',
                resultMessage: null,
            })

            if (dataType === 'study-plan') {
                if (studyPlanTarget === null) return

                const outcome = getStudyPlanSyncOutcome(
                    await syncStudyPlan(
                        studyPlanTarget.curriculumId,
                        studyPlanTarget.studyPlanId,
                    ),
                )
                updateRecord(dataType, outcome.record)
                toast[outcome.notice.type](outcome.notice.message)
                return
            }

            const result = dataType === 'academic-calendar'
                ? await syncAcademicCalendars(selectedAcademicYears)
                : await syncMasterData(dataType)
            if (dataType === 'academic-calendar') {
                const outcome = getAcademicCalendarSyncOutcome(result)
                updateRecord(dataType, outcome.record)
                toast[outcome.notice.type](outcome.notice.message)
                return
            }

            const syncRecord = mapSyncResult(result)
            updateRecord(dataType, syncRecord)

            if (
                result.status === 'success' ||
                result.status === 'partial_success'
            ) {
                if (syncRecord.status === 'partial_success') {
                    toast.warning(
                        `Sync ข้อมูลสำเร็จบางส่วน · ข้าม ${result.skipped_count.toLocaleString()} รายการ (ดูรายละเอียดที่สาเหตุ)`,
                    )
                } else if (result.skipped_count > 0) {
                    toast.warning(
                        `Sync ข้อมูลสำเร็จ · ข้าม ${result.skipped_count.toLocaleString()} รายการ (ดูรายละเอียดที่สาเหตุ)`,
                    )
                } else {
                    toast.success('Sync ข้อมูลสำเร็จ')
                }
            } else {
                toast.error('Sync ข้อมูลไม่สำเร็จ')
            }
        } catch (error) {
            logError(`Unable to sync ${dataType}`, error)
            const requestErrorMessage = describeApiError(
                error,
                'Sync ข้อมูลไม่สำเร็จ',
            )
            // The server may have recorded why it failed; show that if so.
            let latestRecords: SyncTableRecord[] | null = null

            try {
                latestRecords = await fetchSyncRecords()
                setRecords(latestRecords)
            } catch (historyError) {
                logError(historyError)
            }

            const failedRecord = latestRecords?.find(
                (record) =>
                    record.key === dataType && record.status === 'failed',
            )

            if (!failedRecord) {
                updateRecord(dataType, {
                    status: 'failed',
                    resultMessage: requestErrorMessage,
                })
            }
            toast.error(requestErrorMessage)
        } finally {
            setSyncingType(null)
        }
    }

    const columns: ColumnsType<SyncTableRecord> = [
        ...createSyncResultColumns(setResultRecord),
        {
            title: renderRequiredFormMark('ตัวเลือก', { required: true }),
            key: 'options',
            width: 320,
            render: (_, record) =>
                record.key === 'study-plan' ? (
                    <Space orientation="vertical" style={{ width: '100%' }}>
                        <Form.Item
                            validateStatus={
                                studyPlanSelection.curriculumError
                                    ? 'error'
                                    : undefined
                            }
                            help={studyPlanSelection.curriculumError
                                ? 'กรุณาเลือกหลักสูตร'
                                : undefined}
                            style={{ marginBottom: 0 }}
                        >
                            <ListOfValueSelect<number>
                                allowClear
                                showSearch
                                optionFilterProp="label"
                                value={studyPlanSelection.curriculumId ?? undefined}
                                options={studyPlanSelection.curriculums.map(
                                    (item) => ({
                                        label: item.name_th,
                                        value: item.id,
                                    }),
                                )}
                                loading={studyPlanSelection.curriculumsLoading}
                                placeholder="เลือกหลักสูตร"
                                aria-label="เลือกหลักสูตรที่ต้องการ Sync แผนการเรียน"
                                status={studyPlanSelection.curriculumError
                                    ? 'error'
                                    : undefined}
                                disabled={syncingType !== null}
                                onChange={(id) =>
                                    studyPlanSelection.changeCurriculum(
                                        id ?? null,
                                    )}
                                style={{ width: '100%' }}
                            />
                        </Form.Item>
                        <Form.Item
                            validateStatus={
                                studyPlanSelection.studyPlanError
                                    ? 'error'
                                    : undefined
                            }
                            help={studyPlanSelection.studyPlanError
                                ? 'กรุณาเลือกแผนการเรียน'
                                : undefined}
                            style={{ marginBottom: 0 }}
                        >
                            <ListOfValueSelect<number>
                                allowClear
                                showSearch
                                optionFilterProp="label"
                                value={studyPlanSelection.studyPlanId ?? undefined}
                                options={studyPlanSelection.studyPlans.map(
                                    (item) => ({
                                        label: item.name_th,
                                        value: item.id,
                                    }),
                                )}
                                loading={studyPlanSelection.studyPlansLoading}
                                placeholder={
                                    studyPlanSelection.curriculumId === null
                                        ? 'เลือกหลักสูตรก่อน'
                                        : 'เลือกแผนการเรียน'
                                }
                                aria-label="เลือกแผนการเรียนที่ต้องการ Sync"
                                status={studyPlanSelection.studyPlanError
                                    ? 'error'
                                    : undefined}
                                disabled={
                                    syncingType !== null ||
                                    studyPlanSelection.curriculumId === null
                                }
                                onChange={(id) =>
                                    studyPlanSelection.changeStudyPlan(
                                        id ?? null,
                                    )}
                                style={{ width: '100%' }}
                            />
                        </Form.Item>
                    </Space>
                ) : record.key === 'academic-calendar' ? (
                    <Form.Item
                        validateStatus={
                            academicYearValidationError ? 'error' : undefined
                        }
                        help={academicYearValidationError
                            ? 'กรุณาเลือกปีการศึกษาอย่างน้อย 1 ปี'
                            : undefined}
                        style={{ marginBottom: 0 }}
                    >
                        <Select
                            mode="multiple"
                            value={selectedAcademicYears}
                            options={academicYearOptions}
                            placeholder="เลือกปีการศึกษา"
                            aria-label="เลือกปีการศึกษาที่ต้องการ Sync"
                            status={
                                academicYearValidationError
                                    ? 'error'
                                    : undefined
                            }
                            maxTagCount="responsive"
                            disabled={syncingType !== null}
                            onChange={(years) => {
                                setSelectedAcademicYears(years)
                                if (years.length > 0) {
                                    setAcademicYearValidationError(false)
                                }
                            }}
                            style={{ width: '100%' }}
                        />
                    </Form.Item>
                ) : (
                    '-'
                ),
        },
        {
            title: 'จัดการ',
            key: 'actions',
            align: 'center',
            width: 210,
            render: (_, record) => (
                <Space>
                    <Button
                        type="primary"
                        icon={<SyncOutlined />}
                        loading={
                            syncingType === record.key ||
                            record.status === 'running'
                        }
                        disabled={
                            record.status === 'running' ||
                            (syncingType !== null &&
                                syncingType !== record.key)
                        }
                        onClick={() => handleSync(record.key)}
                    >
                        Sync
                    </Button>
                    {/* Study plans have no page of their own to open. */}
                    {record.key !== 'study-plan' && (
                        <Button
                            icon={<EyeOutlined />}
                            aria-label={'ดูข้อมูล ' + record.label}
                            style={{
                                borderColor: appColors.info,
                                color: appColors.info,
                            }}
                            onClick={() =>
                                navigate(record.key === 'academic-calendar'
                                    ? '/central-data/academic-calendar'
                                    : `/central-data/${record.key}`)
                            }
                        />
                    )}
                </Space>
            ),
        },
    ]

    return (
        <div className="student-page">
            <div className="page-title-section">
                <div>
                    <h1>Sync ข้อมูล</h1>
                    <p>อัปเดตข้อมูลส่วนกลางจากระบบต้นทาง</p>
                </div>
                <RefreshButton
                    loading={historyLoading}
                    onClick={loadSyncHistory}
                />
            </div>

            <div className="table-card">
                <CustomTable<SyncTableRecord>
                    columns={columns}
                    dataSource={records}
                    loading={historyLoading}
                    searchPlaceholder="ค้นหาประเภทข้อมูล..."
                    pagination={false}
                    locale={{ emptyText: 'ไม่พบข้อมูลสถานะ Sync' }}
                />
            </div>

            <Modal
                open={resultRecord !== null}
                title="รายละเอียดผลการ Sync"
                footer={null}
                destroyOnHidden
                onCancel={() => setResultRecord(null)}
            >
                <Typography.Paragraph
                    style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}
                >
                    {resultRecord?.resultMessage ||
                        'ไม่มีรายละเอียดผลการ Sync'}
                </Typography.Paragraph>
            </Modal>
        </div>
    )
}
