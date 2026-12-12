import { SearchOutlined } from '@ant-design/icons'
import { Button, Form, Input, Typography } from 'antd'
import type { FormInstance } from 'antd'
import { renderRequiredFormMark } from '../../../components/custom/RequiredFormMark'

const { Text } = Typography

export interface FacultyStudentSearchFormValues {
    searchText: string
}

interface StudentFacultySearchProps {
    form: FormInstance<FacultyStudentSearchFormValues>
    onSearch: () => Promise<void>
    onClear: () => void
}

export default function StudentFacultySearch({
    form,
    onSearch,
    onClear,
}: StudentFacultySearchProps) {
    return (
        <div className="student-search-card">
            <div className="student-search-title">
                <Text strong>
                    {renderRequiredFormMark(
                        'ค้นหานิสิตในคณะจากรหัสนิสิต / ชื่อ-นามสกุล / เลขบัตรประชาชน',
                        { required: true },
                    )}
                </Text>
            </div>

            <Form form={form} component={false}>
                <Form.Item
                    name="searchText"
                    rules={[
                        {
                            required: true,
                            whitespace: true,
                            message: 'กรุณากรอกคำค้นหา',
                        },
                    ]}
                    className="student-search-faculty-input"
                >
                    <Input
                        allowClear
                        size="large"
                        aria-label="คำค้นหานิสิตในคณะ"
                        placeholder="ค้นหาจากรหัสนิสิต / ชื่อ-นามสกุล / เลขบัตรประชาชน"
                        maxLength={255}
                        onPressEnter={() => void onSearch()}
                    />
                </Form.Item>
            </Form>

            <div className="student-search-actions">
                <Button
                    type="primary"
                    icon={<SearchOutlined />}
                    size="large"
                    onClick={() => void onSearch()}
                >
                    ค้นหา
                </Button>
                <Button size="large" onClick={onClear}>
                    ล้างค่า
                </Button>
            </div>
        </div>
    )
}
