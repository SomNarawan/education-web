import {
    Button,
    Card,
    Col,
    DatePicker,
    Form,
    Input,
    Modal,
    Row,
} from 'antd'
import type { FormInstance } from 'antd'
import { toast } from '../../../config/toast'
import dayjs from 'dayjs'
import { useEffect, useMemo } from 'react'
import type { StudentFormValues } from '../../../types/StudentFormValues'
import type { StudentDetailResponse } from '../../../types/StudentDetailResponse'
import { useStudentFormOptions } from './useStudentFormOptions'
import type { StudentCreateFormOptionsState } from './useStudentCreateFormOptions'
import { toBuddhistYear } from '../../../utils/academicYear'
import { getSubStatusOptions } from '../../../utils/studentSubStatus'
import OptionListSelect from './OptionListSelect'
import {
    editPhoneRules,
    phoneRules,
    toStudentFormFields,
    toStudentPayload,
    type StudentFormFieldValues,
} from './studentFormValues'

interface StudentFormModalProps {
    open: boolean
    loading: boolean
    editingStudent: StudentDetailResponse | null
    createFormOptions: StudentCreateFormOptionsState
    onCancel: () => void
    onSave: (
        values: StudentFormValues,
        form: FormInstance,
    ) => void | Promise<void>
}

const sectionStyle = { marginBottom: 16 }
const dropdownErrorToastKey = 'student-form-dropdown-load-error'
const baseDropdownLabels = [
    'คำนำหน้า',
    'ภาควิชา',
    'หลักสูตร',
    'ช่องทางรับเข้า',
    'โรงเรียน',
    'ความสัมพันธ์ผู้ปกครอง',
    'สถานภาพนิสิต',
]

export default function StudentFormModal({
    open,
    loading,
    editingStudent,
    createFormOptions,
    onCancel,
    onSave,
}: StudentFormModalProps) {
    const [form] = Form.useForm<StudentFormFieldValues>()
    const selectedCurriculumId = Form.useWatch('curriculum_id', form)
    const selectedStatusId = Form.useWatch('student_status_id', form)
    const dropdownData = useStudentFormOptions(
        createFormOptions.options,
        open ? selectedCurriculumId : undefined,
        open ? editingStudent : null,
    )
    const optionLists = Object.values(dropdownData)
    const optionsLoading = optionLists.some((list) => list.loading)
    const {
        error: baseOptionsError,
        loading: baseOptionsLoading,
        retry: retryBaseOptions,
    } = createFormOptions
    // Lists that start from the shared create-form options.
    const base = { loading: baseOptionsLoading, error: baseOptionsError }
    const isEditing = Boolean(editingStudent)
    const subStatusOptions = getSubStatusOptions(
        createFormOptions.options?.student_sub_statuses,
        selectedStatusId,
        editingStudent,
    )
    const failedDropdownLabels = useMemo(() => {
        const labels = baseOptionsError ? [...baseDropdownLabels] : []
        const dropdownErrors = [
            ['คำนำหน้า', dropdownData.titles.error],
            ['ภาควิชา', dropdownData.systemDepartments.error],
            ['หลักสูตร', dropdownData.curriculums.error],
            ['แผนการเรียน', dropdownData.studyPlans.error],
            ['อาจารย์ที่ปรึกษา', dropdownData.systemTeachers.error],
            ['ช่องทางรับเข้า', dropdownData.admissionChannels.error],
            ['โรงเรียน', dropdownData.highSchools.error],
            ['ความสัมพันธ์ผู้ปกครอง', dropdownData.guardianRelationships.error],
            ['สถานภาพนิสิต', dropdownData.studentStatuses.error],
        ] as const

        dropdownErrors.forEach(([label, error]) => {
            if (error) labels.push(label)
        })

        return [...new Set(labels)]
    }, [
        baseOptionsError,
        dropdownData.admissionChannels.error,
        dropdownData.curriculums.error,
        dropdownData.guardianRelationships.error,
        dropdownData.highSchools.error,
        dropdownData.studentStatuses.error,
        dropdownData.studyPlans.error,
        dropdownData.systemDepartments.error,
        dropdownData.systemTeachers.error,
        dropdownData.titles.error,
    ])

    useEffect(() => {
        if (!open || failedDropdownLabels.length === 0) return

        toast.error('เชื่อมต่อระบบ Education API ไม่สำเร็จ', {
            key: dropdownErrorToastKey,
            description: `จึงไม่สามารถดึงข้อมูล Dropdown ได้: ${failedDropdownLabels.join(', ')}`,
            actions: baseOptionsError ? (
                <Button
                    size="small"
                    onClick={() => {
                        toast.close(dropdownErrorToastKey)
                        retryBaseOptions()
                    }}
                >
                    ลองใหม่
                </Button>
            ) : undefined,
        })
        return () => toast.close(dropdownErrorToastKey)
    }, [
        baseOptionsError,
        failedDropdownLabels,
        open,
        retryBaseOptions,
    ])

    useEffect(() => {
        if (!open) return

        if (editingStudent) {
            form.setFieldsValue(toStudentFormFields(editingStudent))
        } else {
            form.resetFields()
        }
    }, [open, editingStudent, form])

    const handleCurriculumChange = (curriculumId?: number) => {
        form.setFieldsValue({
            curriculum_id: curriculumId,
            study_plan_id: undefined,
            teacher_id: undefined,
        })
    }

    const handleStatusChange = () => {
        form.setFieldValue('student_sub_status_id', undefined)
    }

    const handleOk = async () => {
        if (loading || baseOptionsLoading || optionsLoading || baseOptionsError) {
            return
        }

        let values: StudentFormFieldValues

        try {
            values = await form.validateFields()
        } catch {
            return
        }

        const curriculum = dropdownData.curriculums.options.find(
            (item) => item.id === values.curriculum_id,
        )
        const studyPlan = dropdownData.studyPlans.options.find(
            (item) => item.id === values.study_plan_id,
        )

        if (!curriculum || !studyPlan) {
            toast.warning('ไม่พบหลักสูตรหรือแผนการเรียนที่เลือก กรุณาเลือกใหม่')
            return
        }

        await onSave(
            toStudentPayload(values, {
                curriculum,
                studyPlan,
                teachers: dropdownData.systemTeachers.options,
            }),
            form,
        )
    }

    const curriculumPlaceholder = (chosen: string) =>
        selectedCurriculumId ? chosen : 'กรุณาเลือกหลักสูตรก่อน'

    return (
        <Modal
            title={isEditing ? 'แก้ไขข้อมูลนิสิต' : 'เพิ่มข้อมูลนิสิต'}
            open={open}
            afterClose={form.resetFields}
            onOk={handleOk}
            onCancel={onCancel}
            okText="บันทึก"
            cancelText="ยกเลิก"
            width={1000}
            okButtonProps={{ disabled: !!baseOptionsError }}
            confirmLoading={loading || baseOptionsLoading || optionsLoading}
        >
            <Form layout="vertical" form={form}>
                <Card title="1. รหัสนิสิต" size="small" style={sectionStyle}>
                    <Form.Item
                        label="รหัสนิสิต"
                        name="student_code"
                        rules={[
                            { required: true, message: 'กรุณากรอกรหัสนิสิต' },
                            {
                                pattern: /^\d+$/,
                                message: 'รหัสนิสิตต้องเป็นตัวเลขเท่านั้น',
                            },
                        ]}
                    >
                        <Input maxLength={10} inputMode="numeric" />
                    </Form.Item>
                </Card>

                <Card title="2. ข้อมูลส่วนตัว" size="small" style={sectionStyle}>
                    <Row gutter={16}>
                        <Col xs={24} md={24}>
                            <Form.Item label="เลขบัตรประชาชน" name="student_id_card">
                                <Input maxLength={13} />
                            </Form.Item>
                        </Col>
                        <Col xs={24} md={6}>
                            <Form.Item
                                label="คำนำหน้า"
                                name="title_id"
                                rules={[{ required: true, message: 'กรุณาเลือกคำนำหน้า' }]}
                            >
                                <OptionListSelect
                                    list={dropdownData.titles}
                                    base={base}
                                    placeholder="เลือกคำนำหน้า"
                                />
                            </Form.Item>
                        </Col>
                        <Col xs={24} md={9}>
                            <Form.Item
                                label="ชื่อภาษาไทย"
                                name="first_name_th"
                                rules={[
                                    {
                                        required: true,
                                        whitespace: true,
                                        message: 'กรุณากรอกชื่อภาษาไทย',
                                    },
                                ]}
                            >
                                <Input maxLength={50} />
                            </Form.Item>
                        </Col>
                        <Col xs={24} md={9}>
                            <Form.Item
                                label="นามสกุลภาษาไทย"
                                name="last_name_th"
                                rules={[
                                    {
                                        required: true,
                                        whitespace: true,
                                        message: 'กรุณากรอกนามสกุลภาษาไทย',
                                    },
                                ]}
                            >
                                <Input maxLength={50} />
                            </Form.Item>
                        </Col>
                        <Col xs={24} md={12}>
                            <Form.Item label="ชื่อภาษาอังกฤษ" name="first_name_en">
                                <Input maxLength={50} />
                            </Form.Item>
                        </Col>
                        <Col xs={24} md={12}>
                            <Form.Item label="นามสกุลภาษาอังกฤษ" name="last_name_en">
                                <Input maxLength={50} />
                            </Form.Item>
                        </Col>
                        <Col xs={24} md={12}>
                            <Form.Item
                                label="เบอร์โทร"
                                name="phone"
                                rules={isEditing ? editPhoneRules : phoneRules}
                                validateTrigger={[]}
                            >
                                <Input
                                    inputMode="numeric"
                                    maxLength={isEditing ? 10 : undefined}
                                />
                            </Form.Item>
                        </Col>
                        <Col xs={24} md={12}>
                            <Form.Item
                                label="อีเมล"
                                name="email"
                                rules={[{ type: 'email', message: 'รูปแบบอีเมลไม่ถูกต้อง' }]}
                            >
                                <Input maxLength={50} />
                            </Form.Item>
                        </Col>
                    </Row>
                </Card>

                <Card title="3. หลักสูตรและแผนการเรียน" size="small" style={sectionStyle}>
                    <Row gutter={16}>
                        <Col xs={24} md={8}>
                            <Form.Item
                                label="ปีการศึกษาที่เข้าเรียน"
                                name="entry_year"
                                rules={[
                                    {
                                        required: true,
                                        message: 'กรุณากรอกปีการศึกษาที่เข้าเรียน',
                                    },
                                ]}
                            >
                                <DatePicker
                                    picker="year"
                                    format="YYYY"
                                    style={{ width: '100%' }}
                                    defaultPickerValue={dayjs().year(
                                        toBuddhistYear(dayjs().year()),
                                    )}
                                    minDate={dayjs('2444-01-01')}
                                    maxDate={dayjs('2698-12-31')}
                                />
                            </Form.Item>
                        </Col>
                        <Col xs={24} md={16}>
                            <Form.Item
                                label="ภาควิชา"
                                name="system_department_id"
                                rules={[{ required: true, message: 'กรุณาเลือกภาควิชา' }]}
                            >
                                <OptionListSelect
                                    list={dropdownData.systemDepartments}
                                    base={base}
                                    placeholder="เลือกภาควิชา"
                                />
                            </Form.Item>
                        </Col>
                    </Row>
                    <Row gutter={16}>
                        <Col xs={24} md={12}>
                            <Form.Item
                                label="หลักสูตร"
                                name="curriculum_id"
                                rules={[{ required: true, message: 'กรุณาเลือกหลักสูตร' }]}
                            >
                                <OptionListSelect
                                    list={dropdownData.curriculums}
                                    base={base}
                                    placeholder="เลือกหลักสูตร"
                                    onChange={handleCurriculumChange}
                                />
                            </Form.Item>
                        </Col>
                        <Col xs={24} md={12}>
                            <Form.Item
                                label="แผนการเรียน"
                                name="study_plan_id"
                                rules={[{ required: true, message: 'กรุณาเลือกแผนการเรียน' }]}
                            >
                                <OptionListSelect
                                    list={dropdownData.studyPlans}
                                    disabled={!selectedCurriculumId}
                                    placeholder={curriculumPlaceholder('เลือกแผนการเรียน')}
                                />
                            </Form.Item>
                        </Col>
                    </Row>
                </Card>

                <Card title="4. อาจารย์ที่ปรึกษา" size="small" style={sectionStyle}>
                    <Form.Item label="อาจารย์ที่ปรึกษา" name="teacher_id">
                        <OptionListSelect
                            list={dropdownData.systemTeachers}
                            disabled={!selectedCurriculumId}
                            placeholder={curriculumPlaceholder('เลือกอาจารย์ที่ปรึกษา')}
                        />
                    </Form.Item>
                </Card>

                <Card title="5. ช่องทางรับเข้า" size="small" style={sectionStyle}>
                    <Form.Item
                        label="ช่องทางรับเข้า"
                        name="admission_channel_id"
                        rules={[{ required: true, message: 'กรุณาเลือกช่องทางรับเข้า' }]}
                    >
                        <OptionListSelect
                            list={dropdownData.admissionChannels}
                            base={base}
                            placeholder="เลือกช่องทางรับเข้า"
                        />
                    </Form.Item>
                </Card>

                <Card title="6. โรงเรียน ม.ปลาย" size="small" style={sectionStyle}>
                    <Form.Item label="ชื่อโรงเรียน" name="high_school_id">
                        <OptionListSelect
                            list={dropdownData.highSchools}
                            base={base}
                            placeholder="เลือกโรงเรียน"
                        />
                    </Form.Item>
                </Card>

                <Card title="7. ผู้ปกครอง" size="small" style={sectionStyle}>
                    <Row gutter={16}>
                        <Col xs={24} md={6}>
                            <Form.Item label="คำนำหน้าผู้ปกครอง" name="guardian_title_id">
                                <OptionListSelect
                                    list={dropdownData.titles}
                                    base={base}
                                    placeholder="เลือกคำนำหน้า"
                                />
                            </Form.Item>
                        </Col>
                        <Col xs={24} md={9}>
                            <Form.Item label="ชื่อผู้ปกครอง" name="guardian_first_name_th">
                                <Input maxLength={50} />
                            </Form.Item>
                        </Col>
                        <Col xs={24} md={9}>
                            <Form.Item label="นามสกุลผู้ปกครอง" name="guardian_last_name_th">
                                <Input maxLength={50} />
                            </Form.Item>
                        </Col>
                        <Col xs={24} md={12}>
                            <Form.Item label="ความสัมพันธ์" name="guardian_relationship_id">
                                <OptionListSelect
                                    list={dropdownData.guardianRelationships}
                                    base={base}
                                    placeholder="เลือกความสัมพันธ์"
                                />
                            </Form.Item>
                        </Col>
                        <Col xs={24} md={12}>
                            <Form.Item
                                label="เบอร์โทรผู้ปกครอง"
                                name="guardian_phone"
                                rules={isEditing ? editPhoneRules : phoneRules}
                                validateTrigger={[]}
                            >
                                <Input
                                    inputMode="numeric"
                                    maxLength={isEditing ? 10 : undefined}
                                />
                            </Form.Item>
                        </Col>
                    </Row>
                </Card>

                <Card title="8. สถานะปัจจุบัน" size="small" style={sectionStyle}>
                    <Form.Item
                        label="สถานะ"
                        name="student_status_id"
                        rules={[{ required: true, message: 'กรุณาเลือกสถานะ' }]}
                    >
                        <OptionListSelect
                            list={dropdownData.studentStatuses}
                            base={base}
                            placeholder="เลือกสถานะ"
                            onChange={handleStatusChange}
                        />
                    </Form.Item>
                    {subStatusOptions.length > 0 && (
                        <Form.Item
                            label="สถานะย่อย"
                            name="student_sub_status_id"
                            rules={[{ required: true, message: 'กรุณาเลือกสถานะย่อย' }]}
                        >
                            <OptionListSelect
                                list={{
                                    options: subStatusOptions,
                                    loading: false,
                                    error: null,
                                }}
                                placeholder="เลือกสถานะย่อย"
                            />
                        </Form.Item>
                    )}
                </Card>
            </Form>
        </Modal>
    )
}
