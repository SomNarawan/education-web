import { SearchOutlined } from '@ant-design/icons'
import { Input, Table, Typography } from 'antd'
import type { ColumnsType } from 'antd/es/table'
import type { DragEvent } from 'react'
import type { AdvisorAssignmentStudent } from '../../types/AdvisorAssignment'

const { Text } = Typography

const studentColumns: ColumnsType<AdvisorAssignmentStudent> = [
    {
        title: 'รหัสนิสิต',
        dataIndex: 'student_code',
        key: 'student_code',
        width: 140,
    },
    {
        title: 'ชื่อ - สกุล',
        dataIndex: 'full_name_th',
        key: 'full_name_th',
    },
]

interface AdvisorStudentPanelProps {
    title: string
    summary: string
    students: AdvisorAssignmentStudent[]
    searchText: string
    searchDisabled?: boolean
    selectedIds: number[]
    loading: boolean
    /** Rows can be dragged and selected only once a teacher is chosen. */
    teacherSelected: boolean
    onSearchTextChange: (value: string) => void
    onSelectedIdsChange: (ids: number[]) => void
    onRowDragStart: (event: DragEvent<HTMLElement>, studentId: number) => void
    onRowDragEnd: () => void
    onDrop: (event: DragEvent<HTMLDivElement>) => void
}

export default function AdvisorStudentPanel({
    title,
    summary,
    students,
    searchText,
    searchDisabled,
    selectedIds,
    loading,
    teacherSelected,
    onSearchTextChange,
    onSelectedIdsChange,
    onRowDragStart,
    onRowDragEnd,
    onDrop,
}: AdvisorStudentPanelProps) {
    return (
        <section className="advisor-student-panel">
            <div className="advisor-panel-heading">
                <div>
                    <h2>{title}</h2>
                    <Text type="secondary">{summary}</Text>
                </div>
            </div>
            <Input
                allowClear
                prefix={<SearchOutlined />}
                placeholder="ค้นหารหัสนิสิต หรือชื่อ-สกุล"
                value={searchText}
                disabled={searchDisabled}
                onChange={(event) => onSearchTextChange(event.target.value)}
            />
            <div
                className="advisor-table-drop-zone"
                onDragOver={(event) => event.preventDefault()}
                onDrop={onDrop}
            >
                <Table<AdvisorAssignmentStudent>
                    className="advisor-assignment-table"
                    columns={studentColumns}
                    dataSource={students}
                    rowKey="id"
                    loading={loading}
                    size="small"
                    scroll={{ x: 440, y: 585 }}
                    locale={{
                        emptyText: teacherSelected
                            ? 'ไม่พบข้อมูลนิสิต'
                            : 'กรุณาเลือกอาจารย์ที่ปรึกษา',
                    }}
                    pagination={{
                        pageSize: 15,
                        showSizeChanger: false,
                        size: 'small',
                        showTotal: (total) => `ทั้งหมด ${total} คน`,
                    }}
                    rowSelection={{
                        selectedRowKeys: selectedIds,
                        preserveSelectedRowKeys: true,
                        onChange: (keys) =>
                            onSelectedIdsChange(keys.map(Number)),
                    }}
                    onRow={(student) => ({
                        draggable: teacherSelected,
                        onDragStart: (event) =>
                            onRowDragStart(event, student.id),
                        onDragEnd: onRowDragEnd,
                    })}
                />
            </div>
        </section>
    )
}
