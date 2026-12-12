import { Card, Empty, Table } from 'antd'
import type { ColumnsType } from 'antd/es/table'
import { useMemo } from 'react'
import type { StudentCourseGroupPerformanceRow } from '../../../types/StudentCourseGroupPerformance'
import type { StudentCourseGroupPerformanceSectionProps } from './StudentCourseGroupPerformanceSection.types'
import CourseGroupChart from './CourseGroupChart'
import CourseGroupCreditCharts from './CourseGroupCreditCharts'
import { sortCourseGroupRowsByGpa } from './courseGroupPerformance.utils'

export default function StudentCourseGroupPerformanceSection({
    datasets,
    loading = false,
    display = 'all',
}: StudentCourseGroupPerformanceSectionProps) {
    const showChart = display !== 'table'
    const showTable = display !== 'chart'

    const columns = useMemo<
        ColumnsType<StudentCourseGroupPerformanceRow>
    >(
        () => [
            {
                title: 'หมวดวิชา',
                dataIndex: 'course_group',
                key: 'course_group',
            },
            {
                title: 'เกรดเฉลี่ย',
                dataIndex: 'gpa',
                key: 'gpa',
                align: 'center',
                render: (value: number) => value.toFixed(2),
            },
            {
                title: 'จำนวนหน่วยกิต',
                key: 'credit_summary',
                children: [
                    {
                        title: 'ทั้งหมด',
                        dataIndex: 'credits',
                        key: 'credits',
                        align: 'center',
                    },
                    {
                        title: (
                            <span className="course-group-completed-heading">
                                เรียนไปแล้ว
                            </span>
                        ),
                        dataIndex: 'completed_credits',
                        key: 'completed_credits',
                        align: 'center',
                        render: (value: number) => (
                            <span className="course-group-completed-value">
                                {value}
                            </span>
                        ),
                    },
                    {
                        title: (
                            <span className="course-group-remaining-heading">
                                ยังไม่เรียน
                            </span>
                        ),
                        dataIndex: 'remaining_credits',
                        key: 'remaining_credits',
                        align: 'center',
                        render: (value: number) => (
                            <span className="course-group-remaining-value">
                                {value}
                            </span>
                        ),
                    },
                    {
                        title: (
                            <span className="course-group-over-heading">
                                เรียนเกิน
                            </span>
                        ),
                        dataIndex: 'overed_credits',
                        key: 'overed_credits',
                        align: 'center',
                        render: (value: number | null | undefined) => (
                            <span className="course-group-over-value">
                                {value ?? '-'}
                            </span>
                        ),
                    },
                ],
            },
        ],
        [],
    )
    if (datasets.length === 0) {
        return (
            <Card
                title="ผลการเรียนในแต่ละหมวดวิชา"
                size="small"
                loading={loading}
            >
                {!loading && (
                    <Empty description="ไม่พบข้อมูลผลการเรียนแยกตามหมวดวิชา" />
                )}
            </Card>
        )
    }

    return (
        <div className="course-group-performance-list">
            {datasets.map((dataset, index) => (
                <Card
                    key={dataset.id}
                    title={
                        dataset.rows[0]?.course_group
                            ? `ผลการเรียนในแต่ละหมวดวิชา: ${dataset.rows[0].course_group}`
                            : datasets.length > 1
                              ? `ผลการเรียนในแต่ละหมวดวิชา: ชุดที่ ${index + 1}`
                              : 'ผลการเรียนในแต่ละหมวดวิชา'
                    }
                    size="small"
                    loading={loading}
                >
                    <div
                        className={`performance-chart-table-layout${
                            display !== 'all'
                                ? ' performance-chart-table-layout--single'
                                : dataset.rows.length === 1
                                ? ' performance-chart-table-layout--credit-table'
                                : ''
                        }`}
                    >
                        {showChart &&
                            (dataset.rows.length === 1 ? (
                                <CourseGroupCreditCharts rows={dataset.rows} />
                            ) : (
                                <CourseGroupChart rows={dataset.rows} />
                            ))}
                        {showTable && (
                            <section
                                className="performance-table-panel"
                                aria-label="ตารางผลการเรียนในแต่ละหมวดวิชา"
                            >
                                <Table<StudentCourseGroupPerformanceRow>
                                    className="course-group-performance-table"
                                    rowKey="key"
                                    columns={columns}
                                    dataSource={sortCourseGroupRowsByGpa(
                                        dataset.rows,
                                    )}
                                    rowClassName={(_, rowIndex) =>
                                        rowIndex === 0
                                            ? 'course-group-reference-row'
                                            : ''
                                    }
                                    bordered
                                    pagination={false}
                                    size="small"
                                    tableLayout="fixed"
                                />
                            </section>
                        )}
                    </div>
                    {showChart && dataset.rows.length > 1 && (
                        <CourseGroupCreditCharts rows={dataset.rows} />
                    )}
                </Card>
            ))}
        </div>
    )
}
