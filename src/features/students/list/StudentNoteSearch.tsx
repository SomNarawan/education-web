import { SearchOutlined } from '@ant-design/icons'
import { Button, Form, Input, Typography } from 'antd'
import type { FormInstance } from 'antd'
import ListOfValueSelect from '../../../components/custom/ListOfValueSelect'
import type { ListOfValue } from '../../../types/ListOfValue'
import type { SelectOption } from '../../../types/MasterData'
import { renderRequiredFormMark } from '../../../components/custom/RequiredFormMark'
import { toListOfValueOptions } from '../../../utils/listOfValue'

const { Text } = Typography

export interface NoteSearchFormValues {
    departmentId?: number
    noteText?: string
}

interface StudentNoteSearchProps {
    form: FormInstance<NoteSearchFormValues>
    showDepartment: boolean
    departmentOptions: SelectOption[]
    studentStatusOptions: SelectOption[]
    lookupLoading: boolean
    lookupError: string | null
    studentStatusId?: number
    noteTypes: ListOfValue[]
    noteTypesLoading: boolean
    noteTypesError: string | null
    noteTypeId?: number
    showNoteText: boolean
    onDepartmentChange: (departmentId?: number) => void
    onStudentStatusChange: (studentStatusId?: number) => void
    onNoteTypeChange: (noteTypeId?: number) => void
    onSearch: () => Promise<void>
    onClear: () => void
}

export default function StudentNoteSearch({
    form,
    showDepartment,
    departmentOptions,
    studentStatusOptions,
    lookupLoading,
    lookupError,
    studentStatusId,
    noteTypes,
    noteTypesLoading,
    noteTypesError,
    noteTypeId,
    showNoteText,
    onDepartmentChange,
    onStudentStatusChange,
    onNoteTypeChange,
    onSearch,
    onClear,
}: StudentNoteSearchProps) {
    return (
        <div className="student-search-card student-search-card-centered">
            <Form form={form} component={false}>
                <div className="student-search-fields">
                    <div className="student-search-title student-search-title-compact">
                        <Text strong>ค้นหาข้อมูลนิสิต</Text>
                    </div>

                    {showDepartment && (
                        <div>
                            <Text strong>
                                {renderRequiredFormMark('ภาควิชา', {
                                    required: true,
                                })}
                            </Text>
                            <Form.Item
                                name="departmentId"
                                rules={[
                                    {
                                        required: true,
                                        message: 'กรุณาเลือกภาควิชา',
                                    },
                                ]}
                                className="student-search-field"
                            >
                                <ListOfValueSelect<number>
                                    allowClear
                                    showSearch
                                    aria-label="ภาควิชา"
                                    loading={lookupLoading}
                                    error={lookupError}
                                    placeholder="เลือกภาควิชา"
                                    options={departmentOptions}
                                    optionFilterProp="label"
                                    onChange={onDepartmentChange}
                                />
                            </Form.Item>
                        </div>
                    )}

                    <div>
                        <Text strong>สถานะนิสิต</Text>
                        <ListOfValueSelect
                            allowClear
                            showSearch
                            aria-label="สถานะนิสิต"
                            className="student-search-field"
                            loading={lookupLoading}
                            error={lookupError}
                            placeholder="เลือกสถานะนิสิต"
                            value={studentStatusId}
                            options={studentStatusOptions}
                            optionFilterProp="label"
                            onChange={onStudentStatusChange}
                        />
                    </div>

                    <div>
                        <Text strong>ประเภท Note</Text>
                        <ListOfValueSelect
                            allowClear
                            showSearch
                            aria-label="ประเภท Note"
                            className="student-search-field"
                            loading={noteTypesLoading}
                            error={noteTypesError}
                            placeholder="เลือกประเภท Note"
                            value={noteTypeId}
                            options={toListOfValueOptions(noteTypes)}
                            optionFilterProp="label"
                            onChange={onNoteTypeChange}
                        />
                    </div>

                    {showNoteText && (
                        <div>
                            <Text strong>
                                {renderRequiredFormMark('รายละเอียด Note', {
                                    required: true,
                                })}
                            </Text>
                            <Form.Item
                                name="noteText"
                                rules={[
                                    {
                                        required: true,
                                        whitespace: true,
                                        message: 'กรุณากรอกรายละเอียด Note',
                                    },
                                ]}
                                className="student-search-field"
                            >
                                <Input
                                    allowClear
                                    aria-label="รายละเอียด Note"
                                    placeholder="กรอกรายละเอียด Note"
                                    maxLength={255}
                                    onPressEnter={() => void onSearch()}
                                />
                            </Form.Item>
                        </div>
                    )}

                    <div className="student-search-actions student-search-actions-spaced">
                        <Button
                            type="primary"
                            icon={<SearchOutlined />}
                            onClick={() => void onSearch()}
                        >
                            ค้นหา
                        </Button>
                        <Button onClick={onClear}>ล้างค่า</Button>
                    </div>
                </div>
            </Form>
        </div>
    )
}
