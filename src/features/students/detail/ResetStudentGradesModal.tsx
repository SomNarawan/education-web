import {
    Alert,
    Col,
    Form,
    Radio,
    Row,
    Select,
    Space,
    Typography,
} from 'antd'
import { ExclamationCircleOutlined } from '@ant-design/icons'
import { useMemo, useState } from 'react'
import ConfirmModal from '../../../components/custom/ConfirmModal'
import type { StudentGrade } from '../../../types/StudentGrade'
import { describeGrade, getGradeKey } from './studentGradeUtils'
import type { ResetStudentGradesSelection } from './studentGradeUtils'

const { Paragraph, Text } = Typography

const semesterLabels: Record<number, string> = {
    1: 'ภาคต้น',
    2: 'ภาคปลาย',
    3: 'ภาคฤดูร้อน',
}

interface ResetTargetFormValues {
    studyYear: number
    semester: number
    gradeKey: string
}

type ResetScope = ResetStudentGradesSelection['scope']

interface ResetStudentGradesModalProps {
    open: boolean
    studentCode: string
    studentName: string
    currentStudyYear: number
    currentStudySemester: number
    grades: StudentGrade[]
    loading?: boolean
    onCancel: () => void
    onConfirm: (selection: ResetStudentGradesSelection) => Promise<boolean>
}

function describeTarget(
    scope: ResetScope,
    studyYear: number | undefined,
    semester: number | undefined,
    grade: StudentGrade | undefined,
): string {
    switch (scope) {
        case 'all':
            return 'ผลการเรียนทั้งหมดของนิสิตรายนี้'
        case 'semester':
            return studyYear !== undefined && semester !== undefined
                ? `ปีที่ ${studyYear} ${semesterLabels[semester]}`
                : 'ปีและภาคเรียนที่เลือก'
        case 'course':
            return grade ? describeGrade(grade) : 'รายวิชาที่เลือก'
    }
}

export default function ResetStudentGradesModal({
    open,
    studentCode,
    studentName,
    currentStudyYear,
    currentStudySemester,
    grades,
    loading = false,
    onCancel,
    onConfirm,
}: ResetStudentGradesModalProps) {
    const [scope, setScope] = useState<ResetScope>('all')
    const [targetForm] = Form.useForm<ResetTargetFormValues>()
    const studyYear = Form.useWatch('studyYear', targetForm)
    const semester = Form.useWatch('semester', targetForm)
    const gradeKey = Form.useWatch('gradeKey', targetForm)
    const selectedGrade = grades.find(
        (grade) => getGradeKey(grade) === gradeKey,
    )

    const hasValidCurrentStudyPeriod =
        currentStudyYear >= 1 &&
        currentStudySemester >= 1 &&
        currentStudySemester <= 3

    const latestSelectableStudyYear = hasValidCurrentStudyPeriod
        ? currentStudySemester > 1
            ? currentStudyYear
            : currentStudyYear - 1
        : 0

    const studyYearOptions = useMemo(
        () =>
            Array.from(
                { length: Math.max(0, latestSelectableStudyYear) },
                (_, index) => {
                    const year = index + 1

                    return {
                        label: year,
                        value: year,
                    }
                },
            ),
        [latestSelectableStudyYear],
    )

    const semesterOptions = useMemo(() => {
        if (studyYear === undefined) return []

        const lastSemester =
            studyYear < currentStudyYear ? 3 : currentStudySemester - 1

        return Array.from({ length: lastSemester }, (_, index) => {
            const semesterOrder = index + 1

            return {
                label:
                    semesterLabels[semesterOrder] ??
                    `ภาคเรียนที่ ${semesterOrder}`,
                value: semesterOrder,
            }
        })
    }, [currentStudySemester, currentStudyYear, studyYear])

    const changeScope = (nextScope: ResetScope) => {
        setScope(nextScope)
        targetForm.resetFields()
    }

    const resetSelection = () => changeScope('all')

    const handleCancel = () => {
        resetSelection()
        onCancel()
    }

    /** The validated choice, or null while a field is missing. */
    const getSelection =
        async (): Promise<ResetStudentGradesSelection | null> => {
            if (scope === 'all') return { scope }

            let values: ResetTargetFormValues

            try {
                values = await targetForm.validateFields()
            } catch {
                return null
            }

            if (scope === 'semester') {
                return {
                    scope,
                    studyYear: values.studyYear,
                    semester: values.semester,
                }
            }

            return selectedGrade ? { scope, grade: selectedGrade } : null
        }

    const handleConfirm = async () => {
        const selection = await getSelection()

        if (selection && (await onConfirm(selection))) resetSelection()
    }

    return (
        <ConfirmModal
            open={open}
            title={
                <Space>
                    <ExclamationCircleOutlined style={{ color: '#d4380d' }} />
                    ยืนยันการรีเซ็ตผลการเรียน
                </Space>
            }
            okText="ยืนยันการรีเซ็ต"
            cancelText="ยกเลิก"
            okButtonProps={{ danger: true }}
            confirmLoading={loading}
            mask={{ closable: !loading }}
            closable={!loading}
            onOk={handleConfirm}
            onCancel={handleCancel}
            destroyOnHidden
        >
            <Alert
                type="warning"
                showIcon
                title="ข้อมูลที่รีเซ็ตจะไม่แสดงในผลการเรียนและกราฟวิเคราะห์"
                description="การดำเนินการนี้จะลบข้อมูลผลการเรียนตามขอบเขตที่เลือก และต้องนำเข้าข้อมูลใหม่หากต้องการกู้คืน"
                style={{ marginBottom: 20 }}
            />

            <Paragraph style={{ marginBottom: 4 }}>
                <Text type="secondary">นิสิต</Text>
            </Paragraph>
            <Paragraph strong style={{ marginTop: 0, marginBottom: 20 }}>
                {studentCode} {studentName}
            </Paragraph>

            <Form form={targetForm} layout="vertical">
                <Form.Item label="ขอบเขตที่ต้องการรีเซ็ต" required>
                    <Radio.Group
                        value={scope}
                        onChange={(event) =>
                            changeScope(event.target.value as ResetScope)
                        }
                    >
                        <Space orientation="vertical" size={12}>
                            <Radio value="all">
                                <Space orientation="vertical" size={0}>
                                    <Text strong>ผลการเรียนทั้งหมด</Text>
                                    <Text type="secondary">
                                        ล้างผลการเรียนทุกชั้นปีและทุกภาคเรียน
                                    </Text>
                                </Space>
                            </Radio>
                            <Radio
                                value="semester"
                                disabled={studyYearOptions.length === 0}
                            >
                                <Space orientation="vertical" size={0}>
                                    <Text strong>
                                        ระบุปีและภาคเรียน
                                    </Text>
                                    <Text type="secondary">
                                        ล้างเฉพาะผลการเรียนในช่วงเวลาที่เลือก
                                    </Text>
                                </Space>
                            </Radio>
                            <Radio
                                value="course"
                                disabled={grades.length === 0}
                            >
                                <Space orientation="vertical" size={0}>
                                    <Text strong>ระบุรายวิชา</Text>
                                    <Text type="secondary">
                                        ล้างเฉพาะเกรดของวิชาที่นำเข้าผิด
                                        วิชาอื่นในเทอมเดียวกันยังอยู่
                                    </Text>
                                </Space>
                            </Radio>
                        </Space>
                    </Radio.Group>
                </Form.Item>

                {scope === 'semester' && (
                    <Row gutter={12}>
                        <Col xs={24} sm={12}>
                            <Form.Item
                                label="ปีที่"
                                name="studyYear"
                                rules={[
                                    {
                                        required: true,
                                        message: 'กรุณาเลือกปีที่',
                                    },
                                ]}
                            >
                                <Select
                                    placeholder="เลือกปี"
                                    options={studyYearOptions}
                                    onChange={() =>
                                        targetForm.resetFields(['semester'])
                                    }
                                />
                            </Form.Item>
                        </Col>
                        <Col xs={24} sm={12}>
                            <Form.Item
                                label="เทอม"
                                name="semester"
                                rules={[
                                    {
                                        required: true,
                                        message: 'กรุณาเลือกเทอม',
                                    },
                                ]}
                            >
                                <Select
                                    placeholder="เลือกเทอม"
                                    options={semesterOptions}
                                    disabled={studyYear === undefined}
                                />
                            </Form.Item>
                        </Col>
                    </Row>
                )}

                {scope === 'course' && (
                    <Form.Item
                        label="รายวิชา"
                        name="gradeKey"
                        rules={[
                            {
                                required: true,
                                message: 'กรุณาเลือกรายวิชา',
                            },
                        ]}
                    >
                        <Select
                            showSearch
                            optionFilterProp="label"
                            placeholder="ค้นหาด้วยรหัสหรือชื่อวิชา"
                            options={grades.map((grade) => ({
                                label: describeGrade(grade),
                                value: getGradeKey(grade),
                            }))}
                        />
                    </Form.Item>
                )}
            </Form>

            <Paragraph style={{ marginBottom: 0 }}>
                ระบบจะรีเซ็ต{' '}
                <Text strong>
                    {describeTarget(scope, studyYear, semester, selectedGrade)}
                </Text>
            </Paragraph>
        </ConfirmModal>
    )
}
