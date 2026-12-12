import { PlusOutlined } from '@ant-design/icons'
import { Button, Form, Space } from 'antd'
import { toast, toastApiError } from '../../config/toast'
import { useEffect, useState } from 'react'
import CustomTable from '../../components/custom/CustomTable'
import RefreshButton from '../../components/custom/RefreshButton'
import { showConfirmModal } from '../../components/custom/confirmModalHelpers'
import {
    createHighSchool,
    getHighSchool,
    updateHighSchool,
} from '../../services/masterDataService'
import type {
    HighSchool,
    HighSchoolListItem,
    HighSchoolPayload,
} from '../../types/MasterData'
import { useAddressMasterData } from '../../hooks/useAddressMasterData'
import { applyApiFieldErrors } from '../../utils/apiError'
import { logError } from '../../utils/logger'
import type {
    HighSchoolEditState,
    HighSchoolFormValues,
} from './highSchool.types'
import { createHighSchoolColumns } from './highSchoolColumns'
import HighSchoolDetailModal from './HighSchoolDetailModal'
import HighSchoolFormModal from './HighSchoolFormModal'
import { useHighSchools } from './useHighSchools'

export default function HighSchoolManagementPage() {
    const [form] = Form.useForm<HighSchoolFormValues>()
    const {
        schools,
        loading,
        reload,
        updatingStatusId,
        replaceSchool,
        addSchool,
        toggleStatus,
    } = useHighSchools()
    const [saving, setSaving] = useState(false)
    const [loadingViewId, setLoadingViewId] = useState<number | null>(null)
    const [loadingEditId, setLoadingEditId] = useState<number | null>(null)
    const [editState, setEditState] = useState<HighSchoolEditState | null>(
        null,
    )
    const [viewingSchool, setViewingSchool] = useState<HighSchool | null>(null)
    const [openingCreate, setOpeningCreate] = useState(false)
    const { loadProvinces, loadDistricts, loadSubdistricts } =
        useAddressMasterData()

    // Load the provinces with the page so the form is ready when opened.
    useEffect(() => {
        loadProvinces().catch((error: unknown) => {
            logError('Unable to load provinces', error)
        })
    }, [loadProvinces])

    async function handleOpenCreate() {
        setOpeningCreate(true)

        // Already loaded with the page; this waits only if still in flight.
        // A failure shows in the province select.
        await loadProvinces().catch(() => undefined)

        setOpeningCreate(false)
        form.resetFields()
        setEditState({ mode: 'create' })
    }

    /** Loads the school's district and subdistrict options for the form. */
    async function loadSchoolAddressOptions(school: HighSchool) {
        const results = await Promise.allSettled([
            loadProvinces(),
            school.province_id ? loadDistricts(school.province_id) : null,
            school.district_id ? loadSubdistricts(school.district_id) : null,
        ])

        for (const result of results) {
            if (result.status === 'rejected') {
                logError('Unable to load high school address options', result.reason)
            }
        }
    }

    function openEditForm(school: HighSchool) {
        form.setFieldsValue({
            school_name: school.school_name,
            province_id: school.province_id ?? undefined,
            district_id: school.district_id ?? undefined,
            subdistrict_id: school.subdistrict_id,
            latitude: Number(school.latitude),
            longitude: Number(school.longitude),
        })
        setEditState({ mode: 'edit', school })
    }

    async function handleOpenView(school: HighSchoolListItem) {
        setLoadingViewId(school.id)

        try {
            const detail = await getHighSchool(school.id)
            replaceSchool(detail)
            setViewingSchool(detail)
        } catch (error) {
            logError('Unable to load high school detail', error)
            toastApiError(error, 'โหลดรายละเอียดโรงเรียนไม่สำเร็จ')
        } finally {
            setLoadingViewId(null)
        }
    }

    async function handleOpenEdit(school: HighSchoolListItem) {
        setLoadingEditId(school.id)

        try {
            const detail = await getHighSchool(school.id)
            await loadSchoolAddressOptions(detail)
            replaceSchool(detail)
            openEditForm(detail)
        } catch (error) {
            logError('Unable to load high school for editing', error)
            toastApiError(error, 'โหลดข้อมูลโรงเรียนไม่สำเร็จ')
        } finally {
            setLoadingEditId(null)
        }
    }

    async function handleSubmit(values: HighSchoolFormValues) {
        const payload: HighSchoolPayload = {
            school_name: values.school_name.trim(),
            subdistrict_id: values.subdistrict_id,
            latitude: values.latitude,
            longitude: values.longitude,
        }

        setSaving(true)

        try {
            if (editState?.mode === 'edit' && editState.school) {
                replaceSchool(
                    await updateHighSchool(editState.school.id, payload),
                )
                toast.success('แก้ไขโรงเรียนเรียบร้อยแล้ว')
            } else {
                addSchool(await createHighSchool(payload))
                toast.success('เพิ่มโรงเรียนเรียบร้อยแล้ว')
            }

            setEditState(null)
            form.resetFields()
        } catch (error) {
            logError('Unable to save high school', error)
            applyApiFieldErrors(form, error)
            toastApiError(error, 'บันทึกโรงเรียนไม่สำเร็จ')
        } finally {
            setSaving(false)
        }
    }

    function showStatusChangeConfirm(school: HighSchoolListItem) {
        const nextStatusLabel =
            school.status === 'active' ? 'ปิดใช้งาน' : 'เปิดใช้งาน'

        showConfirmModal({
            title: `ยืนยันการ${nextStatusLabel}โรงเรียน`,
            content: `ต้องการ${nextStatusLabel} ${school.school_name} ใช่หรือไม่`,
            okText: 'ยืนยัน',
            okButtonProps:
                school.status === 'active' ? { danger: true } : undefined,
            onOk: () => toggleStatus(school),
        })
    }

    const columns = createHighSchoolColumns({
        updatingStatusId,
        loadingViewId,
        loadingEditId,
        onToggleStatus: showStatusChangeConfirm,
        onView: (school) => void handleOpenView(school),
        onEdit: (school) => void handleOpenEdit(school),
    })

    return (
        <div className="student-page master-data-page">
            <div className="page-title-section">
                <div>
                    <h1>จัดการโรงเรียนมัธยมปลาย</h1>
                    <p>จัดการข้อมูลและสถานะโรงเรียนมัธยมปลาย</p>
                </div>
                <Space>
                    <RefreshButton
                        size="large"
                        loading={loading}
                        onClick={reload}
                    />
                    <Button
                        type="primary"
                        size="large"
                        icon={<PlusOutlined />}
                        disabled={loading}
                        loading={openingCreate}
                        onClick={() => void handleOpenCreate()}
                    >
                        เพิ่มโรงเรียนมัธยมปลาย
                    </Button>
                </Space>
            </div>

            <div className="table-card master-data-table-card">
                <div className="master-data-table-heading">
                    <div>
                        <h2>รายการโรงเรียนมัธยมปลาย</h2>
                    </div>
                </div>

                <CustomTable<HighSchoolListItem>
                    rowKey="id"
                    showNo={false}
                    columns={columns}
                    dataSource={schools}
                    loading={loading}
                    searchPlaceholder="ค้นหาชื่อโรงเรียน..."
                    tableLayout="fixed"
                    size="small"
                    scroll={{ x: 1100 }}
                />
            </div>

            <HighSchoolDetailModal
                school={viewingSchool}
                onClose={() => setViewingSchool(null)}
            />

            <HighSchoolFormModal
                form={form}
                editState={editState}
                saving={saving}
                onSubmit={(values) => void handleSubmit(values)}
                onCancel={() => setEditState(null)}
            />
        </div>
    )
}
