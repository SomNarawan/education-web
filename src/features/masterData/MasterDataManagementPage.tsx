import { ArrowLeftOutlined, PlusOutlined } from '@ant-design/icons'
import { Button, Empty, Form, Space } from 'antd'
import { toast, toastApiError } from '../../config/toast'
import { useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import CustomTable from '../../components/custom/CustomTable'
import RefreshButton from '../../components/custom/RefreshButton'
import { showConfirmModal } from '../../components/custom/confirmModalHelpers'
import {
    createManagedMasterData,
    getManagedMasterData,
    updateManagedMasterData,
} from '../../services/masterDataService'
import type {
    ManagedMasterDataPayload,
    ManagedMasterDataRecord,
    ManagedMasterDataResource,
} from '../../types/MasterData'
import { applyApiFieldErrors } from '../../utils/apiError'
import { logError } from '../../utils/logger'
import { thaiPhrase } from '../../utils/thaiText'
import { createMasterDataColumns, getTableFields } from './masterDataColumns'
import { isMasterDataType, masterDataDefinitions } from './masterDataConfig'
import { MasterDataDetailModal, MasterDataFormModal } from './MasterDataModals'
import { getRecordLabel, type MasterDataFormValues } from './masterDataRecord'
import { useManagedMasterData } from './useManagedMasterData'

interface EditState {
    mode: 'create' | 'edit'
    record?: ManagedMasterDataRecord
}

/** The record whose children a page inside it manages. */
interface MasterDataParent {
    /** The child's field with the parent's id. */
    key: string
    id: number
    /** Null until it has loaded. */
    name: string | null
    listPath: string
    reload: () => void
}

interface MasterDataManagementContentProps {
    resource: ManagedMasterDataResource
    parent?: MasterDataParent
}

export function MasterDataManagementContent({
    resource,
    parent,
}: MasterDataManagementContentProps) {
    const definition = masterDataDefinitions[resource]
    const navigate = useNavigate()
    const [form] = Form.useForm<MasterDataFormValues>()
    const {
        records: allRecords,
        loading,
        reload,
        updatingStatusId,
        replaceRecord,
        applySavedRecord,
        toggleStatus,
    } = useManagedMasterData(resource)
    const records = parent
        ? allRecords.filter((record) => record[parent.key] === parent.id)
        : allRecords
    const [saving, setSaving] = useState(false)
    const [loadingViewId, setLoadingViewId] = useState<number | null>(null)
    const [loadingEditId, setLoadingEditId] = useState<number | null>(null)
    const [editState, setEditState] = useState<EditState | null>(null)
    const [viewingRecord, setViewingRecord] =
        useState<ManagedMasterDataRecord | null>(null)

    function handleOpenCreate() {
        form.resetFields()
        setEditState({ mode: 'create' })
    }

    function openEditForm(record: ManagedMasterDataRecord) {
        form.setFieldsValue(
            Object.fromEntries(
                definition.fields.map((field) => [
                    field.key,
                    String(record[field.key] ?? ''),
                ]),
            ),
        )
        setEditState({ mode: 'edit', record })
    }

    async function handleOpenEdit(record: ManagedMasterDataRecord) {
        setLoadingEditId(record.id)

        try {
            const detail = await getManagedMasterData(resource, record.id)
            replaceRecord(detail)
            openEditForm(detail)
        } catch (error) {
            logError(`Unable to load ${resource} for editing`, error)
            toastApiError(
                error,
                thaiPhrase('โหลดข้อมูล', definition.itemLabel, 'ไม่สำเร็จ'),
            )
        } finally {
            setLoadingEditId(null)
        }
    }

    async function handleOpenDetail(record: ManagedMasterDataRecord) {
        setLoadingViewId(record.id)

        try {
            const detail = await getManagedMasterData(resource, record.id)
            replaceRecord(detail)
            setViewingRecord(detail)
        } catch (error) {
            logError(`Unable to load ${resource} detail`, error)
            toastApiError(
                error,
                thaiPhrase('โหลดรายละเอียด', definition.itemLabel, 'ไม่สำเร็จ'),
            )
        } finally {
            setLoadingViewId(null)
        }
    }

    async function handleSubmit(values: MasterDataFormValues) {
        const payload: ManagedMasterDataPayload = Object.fromEntries(
            definition.fields.map((field) => [
                field.key,
                values[field.key].trim(),
            ]),
        )

        if (parent && editState?.mode === 'create') {
            payload[parent.key] = parent.id
        }

        setSaving(true)

        try {
            if (editState?.mode === 'edit' && editState.record) {
                applySavedRecord(
                    await updateManagedMasterData(
                        resource,
                        editState.record.id,
                        payload,
                    ),
                    false,
                )
                toast.success(
                    thaiPhrase('แก้ไข', definition.itemLabel, 'เรียบร้อยแล้ว'),
                )
            } else {
                applySavedRecord(
                    await createManagedMasterData(resource, payload),
                    true,
                )
                toast.success(
                    thaiPhrase('เพิ่ม', definition.itemLabel, 'เรียบร้อยแล้ว'),
                )
            }

            setEditState(null)
            form.resetFields()
        } catch (error) {
            logError(`Unable to save ${resource}`, error)
            applyApiFieldErrors(form, error)
            toastApiError(
                error,
                thaiPhrase('บันทึก', definition.itemLabel, 'ไม่สำเร็จ'),
            )
        } finally {
            setSaving(false)
        }
    }

    function showStatusChangeConfirm(record: ManagedMasterDataRecord) {
        const nextStatusLabel =
            record.status === 'active' ? 'ปิดใช้งาน' : 'เปิดใช้งาน'
        const recordLabel = getRecordLabel(
            record,
            definition.displayField,
            definition.itemLabel,
        )

        showConfirmModal({
            title: `ยืนยันการ${nextStatusLabel}${definition.itemLabel}`,
            content: `ต้องการ${nextStatusLabel} ${recordLabel} ใช่หรือไม่`,
            okText: 'ยืนยัน',
            okButtonProps:
                record.status === 'active' ? { danger: true } : undefined,
            onOk: () => toggleStatus(record),
        })
    }

    const columns = createMasterDataColumns({
        resource,
        definition,
        updatingStatusId,
        loadingViewId,
        loadingEditId,
        onToggleStatus: showStatusChangeConfirm,
        onView: (record) => void handleOpenDetail(record),
        onEdit: (record) => void handleOpenEdit(record),
        onOpenChildPage: (record) => {
            if (definition.childPage) {
                void navigate(definition.childPage.path(record.id))
            }
        },
    })
    const fullTableWidth = getTableFields(definition).length > 1 ? 1250 : 1050
    const tableScrollWidth = definition.readOnly ? undefined : fullTableWidth

    return (
        <div className="student-page master-data-page">
            <div className="page-title-section">
                <div>
                    {parent && (
                        <Button
                            type="link"
                            icon={<ArrowLeftOutlined />}
                            style={{ padding: 0 }}
                            onClick={() => void navigate(parent.listPath)}
                        >
                            กลับ
                        </Button>
                    )}
                    <h1>
                        {definition.title}
                        {parent?.name && `ของ${parent.name}`}
                    </h1>
                    <p>{definition.description}</p>
                </div>
                <Space>
                    <RefreshButton
                        size="large"
                        loading={loading}
                        onClick={() => {
                            reload()
                            parent?.reload()
                        }}
                    />
                    {!definition.readOnly && (
                        <Button
                            type="primary"
                            size="large"
                            icon={<PlusOutlined />}
                            disabled={loading}
                            onClick={handleOpenCreate}
                        >
                            เพิ่ม{definition.itemLabel}
                        </Button>
                    )}
                </Space>
            </div>

            <div className="table-card master-data-table-card">
                <div className="master-data-table-heading">
                    <div>
                        <h2>รายการ{definition.itemLabel}</h2>
                    </div>
                </div>

                <CustomTable<ManagedMasterDataRecord>
                    rowKey="id"
                    showNo={false}
                    columns={columns}
                    dataSource={records}
                    loading={loading}
                    locale={{
                        emptyText: (
                            <Empty
                                image={Empty.PRESENTED_IMAGE_SIMPLE}
                                description={`ยังไม่มีข้อมูล${definition.itemLabel}`}
                            />
                        ),
                    }}
                    searchPlaceholder={definition.searchPlaceholder}
                    tableLayout="fixed"
                    size="small"
                    scroll={{ x: tableScrollWidth }}
                />
            </div>

            <MasterDataDetailModal
                definition={definition}
                record={viewingRecord}
                onClose={() => setViewingRecord(null)}
            />

            <MasterDataFormModal
                definition={definition}
                form={form}
                mode={editState?.mode ?? null}
                saving={saving}
                onSubmit={(values) => void handleSubmit(values)}
                onCancel={() => setEditState(null)}
            />
        </div>
    )
}

export default function MasterDataManagementPage() {
    const { masterDataType } = useParams()

    if (!isMasterDataType(masterDataType)) {
        return <Navigate to="/master-data/high-schools" replace />
    }

    // Managed inside their main status.
    if (masterDataType === 'student-sub-statuses') {
        return <Navigate to="/master-data/student-statuses" replace />
    }

    return (
        <MasterDataManagementContent
            key={masterDataType}
            resource={masterDataType}
        />
    )
}
