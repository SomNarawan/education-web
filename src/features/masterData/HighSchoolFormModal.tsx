import { Form, Input, InputNumber, Modal, type FormInstance } from 'antd'
import { toast } from '../../config/toast'
import ListOfValueSelect from '../../components/custom/ListOfValueSelect'
import { renderRequiredFormMark } from '../../components/custom/RequiredFormMark'
import { useAddressMasterData } from '../../hooks/useAddressMasterData'
import { toListOfValueOptions } from '../../utils/listOfValue'
import { logError } from '../../utils/logger'
import type {
    HighSchoolEditState,
    HighSchoolFormValues,
} from './highSchool.types'
import SchoolLocationMap from './SchoolLocationMap'

interface HighSchoolFormModalProps {
    form: FormInstance<HighSchoolFormValues>
    editState: HighSchoolEditState | null
    saving: boolean
    onSubmit: (values: HighSchoolFormValues) => void
    onCancel: () => void
}

export default function HighSchoolFormModal({
    form,
    editState,
    saving,
    onSubmit,
    onCancel,
}: HighSchoolFormModalProps) {
    const latitude = Form.useWatch('latitude', form)
    const longitude = Form.useWatch('longitude', form)
    const provinceId = Form.useWatch('province_id', form)
    const districtId = Form.useWatch('district_id', form)
    const {
        provinces,
        districtsByProvince,
        subdistrictsByDistrict,
        loadingDistrictsByProvince,
        loadingSubdistrictsByDistrict,
        loadingProvinces,
        provincesError,
        districtErrorsByProvince,
        subdistrictErrorsByDistrict,
        loadDistricts,
        loadSubdistricts,
    } = useAddressMasterData()
    const districts = provinceId
        ? (districtsByProvince[provinceId] ?? [])
        : []
    const subdistricts = districtId
        ? (subdistrictsByDistrict[districtId] ?? [])
        : []
    const loadingDistricts = provinceId
        ? (loadingDistrictsByProvince[provinceId] ?? false)
        : false
    const loadingSubdistricts = districtId
        ? (loadingSubdistrictsByDistrict[districtId] ?? false)
        : false
    const districtsError = provinceId
        ? (districtErrorsByProvince[provinceId] ?? null)
        : null
    const subdistrictsError = districtId
        ? (subdistrictErrorsByDistrict[districtId] ?? null)
        : null
    const school = editState?.school

    async function loadDistrictOptions(nextProvinceId: number) {
        try {
            await loadDistricts(nextProvinceId)
        } catch (error) {
            logError('Unable to load districts', error)
            toast.error('ไม่สามารถโหลดข้อมูลอำเภอได้')
        }
    }

    async function loadSubdistrictOptions(nextDistrictId: number) {
        try {
            await loadSubdistricts(nextDistrictId)
        } catch (error) {
            logError('Unable to load subdistricts', error)
            toast.error('ไม่สามารถโหลดข้อมูลตำบลได้')
        }
    }

    // The page loads the address options before opening this modal.
    const open = Boolean(editState)

    async function handleProvinceChange(nextProvinceId?: number) {
        form.setFieldsValue({
            district_id: undefined,
            subdistrict_id: undefined,
        })

        if (!nextProvinceId) return

        await loadDistrictOptions(nextProvinceId)
    }

    async function handleDistrictChange(nextDistrictId?: number) {
        form.setFieldValue('subdistrict_id', undefined)

        if (!nextDistrictId) return

        await loadSubdistrictOptions(nextDistrictId)
    }

    // Keep the saved subdistrict selectable before its district has loaded.
    const subdistrictOptions = [
        ...toListOfValueOptions(subdistricts),
        ...(school &&
        !subdistricts.some(
            (subdistrict) => subdistrict.id === school.subdistrict_id,
        )
            ? [
                  {
                      label: school.subdistrict_name ?? 'ตำบลปัจจุบัน',
                      value: school.subdistrict_id,
                  },
              ]
            : []),
    ]

    return (
        <Modal
            title={
                editState?.mode === 'edit'
                    ? 'แก้ไขโรงเรียนมัธยมปลาย'
                    : 'เพิ่มโรงเรียนมัธยมปลาย'
            }
            open={open}
            okText="บันทึก"
            cancelText="ยกเลิก"
            confirmLoading={saving}
            onOk={() => form.submit()}
            onCancel={onCancel}
            afterClose={() => form.resetFields()}
            destroyOnHidden
            width={760}
        >
            <Form<HighSchoolFormValues>
                form={form}
                layout="vertical"
                requiredMark={renderRequiredFormMark}
                onFinish={onSubmit}
            >
                <Form.Item
                    name="school_name"
                    label="ชื่อโรงเรียน"
                    rules={[
                        {
                            required: true,
                            whitespace: true,
                            message: 'กรุณากรอกชื่อโรงเรียน',
                        },
                        {
                            max: 150,
                            message: 'ชื่อโรงเรียนต้องไม่เกิน 150 ตัวอักษร',
                        },
                    ]}
                >
                    <Input placeholder="กรอกชื่อโรงเรียน" maxLength={150} />
                </Form.Item>

                <Form.Item
                    name="province_id"
                    label="จังหวัด"
                    rules={[
                        {
                            required: editState?.mode === 'create',
                            message: 'กรุณาเลือกจังหวัด',
                        },
                    ]}
                >
                    <ListOfValueSelect
                        showSearch
                        allowClear
                        optionFilterProp="label"
                        placeholder="เลือกจังหวัด"
                        loading={loadingProvinces}
                        error={provincesError}
                        options={toListOfValueOptions(provinces)}
                        onChange={(value) => void handleProvinceChange(value)}
                    />
                </Form.Item>

                <Form.Item
                    name="district_id"
                    label="อำเภอ/เขต"
                    rules={[
                        {
                            required: editState?.mode === 'create',
                            message: 'กรุณาเลือกอำเภอ/เขต',
                        },
                    ]}
                >
                    <ListOfValueSelect
                        showSearch
                        allowClear
                        optionFilterProp="label"
                        placeholder="เลือกอำเภอ/เขต"
                        disabled={!provinceId}
                        loading={loadingDistricts}
                        error={districtsError}
                        options={toListOfValueOptions(districts)}
                        onChange={(value) => void handleDistrictChange(value)}
                    />
                </Form.Item>

                <Form.Item
                    name="subdistrict_id"
                    label="ตำบล/แขวง"
                    rules={[
                        {
                            required: true,
                            message: 'กรุณาเลือกตำบล/แขวง',
                        },
                    ]}
                >
                    <ListOfValueSelect
                        showSearch
                        allowClear
                        optionFilterProp="label"
                        placeholder="เลือกตำบล/แขวง"
                        disabled={!districtId}
                        loading={loadingSubdistricts}
                        error={subdistrictsError}
                        options={subdistrictOptions}
                    />
                </Form.Item>

                <Form.Item
                    name="latitude"
                    label="ละติจูด"
                    rules={[
                        { required: true, message: 'กรุณากรอกละติจูด' },
                        {
                            type: 'number',
                            min: -90,
                            max: 90,
                            message: 'ละติจูดต้องอยู่ระหว่าง -90 ถึง 90',
                        },
                    ]}
                >
                    <InputNumber
                        placeholder="เช่น 13.36110000"
                        min={-90}
                        max={90}
                        precision={8}
                        step={0.00000001}
                        style={{ width: '100%' }}
                    />
                </Form.Item>

                <Form.Item
                    name="longitude"
                    label="ลองจิจูด"
                    rules={[
                        { required: true, message: 'กรุณากรอกลองจิจูด' },
                        {
                            type: 'number',
                            min: -180,
                            max: 180,
                            message: 'ลองจิจูดต้องอยู่ระหว่าง -180 ถึง 180',
                        },
                    ]}
                >
                    <InputNumber
                        placeholder="เช่น 100.98470000"
                        min={-180}
                        max={180}
                        precision={8}
                        step={0.00000001}
                        style={{ width: '100%' }}
                    />
                </Form.Item>

                <div className="school-location-form-field">
                    <strong>ระบุตำแหน่งบนแผนที่</strong>
                    <p>
                        คลิกบนแผนที่เพื่อปักหมุด
                        หรือลากหมุดเพื่อปรับตำแหน่ง
                    </p>
                    <SchoolLocationMap
                        editable
                        latitude={latitude}
                        longitude={longitude}
                        onPositionChange={(nextLatitude, nextLongitude) =>
                            form.setFieldsValue({
                                latitude: Number(nextLatitude.toFixed(8)),
                                longitude: Number(nextLongitude.toFixed(8)),
                            })
                        }
                    />
                </div>
            </Form>
        </Modal>
    )
}
