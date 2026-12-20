import { EyeOutlined, SyncOutlined } from '@ant-design/icons'
import {
    Button,
    Form,
    Select,
    Space,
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
import { mapLatestSyncsToRecords, mapSyncResult } from './syncData'
import StudyPlanSyncHistoryModal from './StudyPlanSyncHistoryModal'
import { createSyncResultColumns } from './syncResultColumns'
import SyncResultModal from './SyncResultModal'
import { createFailedResult, getSyncNotice } from './syncStatus'
import { useStudyPlanSyncHistory } from './useStudyPlanSyncHistory'
import { useStudyPlanSyncSelection } from './useStudyPlanSyncSelection'
import ListOfValueSelect from '../../components/custom/ListOfValueSelect'
import { describeApiError } from '../../utils/apiError'
import { syncAcademicCalendars } from '../../services/academicCalendarService'
import {
    getLatestSyncs,
    syncMasterData,
    syncStudyPlan,
} from '../../services/syncService'
import type {
    SyncResult,
    SyncRunRow,
    SyncTableDataType,
    SyncTableRecord,
} from '../../types/SyncData'
import {
    createAcademicYearOptions,
    createAcademicYearRange,
} from '../../utils/academicYear'
import { logError } from '../../utils/logger'

const currentAcademicYear = new Date().getFullYear()
const emptyRecords = mapLatestSyncsToRecords([])

async function fetchSyncRecords(): Promise<SyncTableRecord[]> {
    return mapLatestSyncsToRecords(await getLatestSyncs())
}

function handleLatestSyncsError(error: unknown) {
    logError('Unable to load the latest syncs', error)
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
        useState<SyncRunRow | null>(null)
    const studyPlanHistory = useStudyPlanSyncHistory()
    const [studyPlanHistoryOpen, setStudyPlanHistoryOpen] = useState(false)
    const {
        data: records,
        setData: setRecords,
        loading: recordsLoading,
        reload: reloadRecords,
    } = useAsyncData(fetchSyncRecords, {
        initialData: emptyRecords,
        onError: handleLatestSyncsError,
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

    const openStudyPlanHistory = async () => {
        if (await studyPlanHistory.load(1, studyPlanHistory.pageSize)) {
            setStudyPlanHistoryOpen(true)
        }
    }

    const handleSync = async ({ key: dataType, label }: SyncTableRecord) => {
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
                result: null,
            })

            let sync: SyncResult

            if (studyPlanTarget !== null) {
                sync = await syncStudyPlan(
                    studyPlanTarget.curriculumId,
                    studyPlanTarget.studyPlanId,
                )
            } else if (dataType === 'faculty' || dataType === 'department') {
                sync = await syncMasterData(dataType)
            } else {
                sync = await syncAcademicCalendars(selectedAcademicYears)
            }

            updateRecord(dataType, mapSyncResult(sync))
            const { type, title, description } = getSyncNotice(
                label,
                sync.result,
            )
            toast[type](title, { description })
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
                // Nothing was recorded, so drop the previous run's values.
                updateRecord(dataType, {
                    inserted: null,
                    updated: null,
                    inactivated: null,
                    skipped: null,
                    syncedAt: null,
                    syncedBy: null,
                    status: 'failed',
                    result: createFailedResult(requestErrorMessage),
                })
            }
            toast.error(requestErrorMessage)
        } finally {
            setSyncingType(null)
        }
    }

    const columns: ColumnsType<SyncTableRecord> = [
        ...createSyncResultColumns<SyncTableRecord>(setResultRecord),
        {
            title: 'Sync ล่าสุด',
            dataIndex: 'syncedAt',
            key: 'syncedAt',
            align: 'center',
            render: (value: string | null) => value ?? '-',
        },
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
                        onClick={() => handleSync(record)}
                    >
                        Sync
                    </Button>
                    {/* Study plans have no page of their own to open. */}
                    <Button
                        icon={<EyeOutlined />}
                        aria-label={record.key === 'study-plan'
                            ? 'ดูประวัติการ Sync แผนการเรียน'
                            : 'ดูข้อมูล ' + record.label}
                        loading={
                            record.key === 'study-plan' &&
                            !studyPlanHistoryOpen &&
                            studyPlanHistory.loading
                        }
                        style={{
                            borderColor: appColors.info,
                            color: appColors.info,
                        }}
                        onClick={() => {
                            if (record.key === 'study-plan') {
                                void openStudyPlanHistory()
                                return
                            }

                            navigate(record.key === 'academic-calendar'
                                ? '/central-data/academic-calendar'
                                : `/central-data/${record.key}`)
                        }}
                    />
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
                    loading={recordsLoading}
                    onClick={reloadRecords}
                />
            </div>

            <div className="table-card">
                <CustomTable<SyncTableRecord>
                    columns={columns}
                    dataSource={records}
                    loading={recordsLoading}
                    searchPlaceholder="ค้นหาประเภทข้อมูล..."
                    pagination={false}
                    locale={{ emptyText: 'ไม่พบข้อมูลสถานะ Sync' }}
                />
            </div>

            <SyncResultModal
                run={resultRecord}
                onClose={() => setResultRecord(null)}
            />
            <StudyPlanSyncHistoryModal
                open={studyPlanHistoryOpen}
                history={studyPlanHistory}
                onClose={() => setStudyPlanHistoryOpen(false)}
            />
        </div>
    )
}
