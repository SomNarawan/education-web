import type { PieConfig } from '@ant-design/plots'
import { Popover } from 'antd'
import { Suspense, lazy, useLayoutEffect, useRef, useState } from 'react'
import type { StudentCourseGroupPerformanceRow } from '../../../types/StudentCourseGroupPerformance'
import { getGradeColor } from '../../../utils/grade'

const Pie = lazy(() =>
    import('@ant-design/plots').then((chartModule) => ({
        default: chartModule.Pie,
    })),
)

export default function CourseGroupCreditCharts({
    rows,
}: {
    rows: StudentCourseGroupPerformanceRow[]
}) {
    const gridRef = useRef<HTMLDivElement>(null)
    const [labelHeight, setLabelHeight] = useState(0)

    useLayoutEffect(() => {
        const grid = gridRef.current

        if (!grid) {
            return
        }

        const labels = Array.from(
            grid.querySelectorAll<HTMLElement>(
                '.course-group-credit-chart-label-content',
            ),
        )

        const syncLabelHeight = () => {
            const tallestLabelHeight = Math.ceil(
                Math.max(
                    0,
                    ...labels.map(
                        (label) => label.getBoundingClientRect().height,
                    ),
                ),
            )

            setLabelHeight((currentHeight) =>
                currentHeight === tallestLabelHeight
                    ? currentHeight
                    : tallestLabelHeight,
            )
        }

        syncLabelHeight()

        const resizeObserver = new ResizeObserver(syncLabelHeight)
        labels.forEach((label) => resizeObserver.observe(label))

        return () => resizeObserver.disconnect()
    }, [rows])

    return (
        <div
            className="course-group-credit-chart-section"
            aria-label="สรุปจำนวนหน่วยกิตแยกตามหมวดวิชา"
        >
            <div className="course-group-credit-chart-title">
                จำนวนหน่วยกิตการเรียน
            </div>
            <div
                className="course-group-credit-chart-grid"
                ref={gridRef}
                style={{
                    gridTemplateColumns: `repeat(${rows.length}, minmax(0, 1fr))`,
                }}
            >
                {rows.map((row) => {
                    const totalCredits = Math.max(row.credits, 0)
                    const completedCredits = Math.min(
                        Math.max(row.completed_credits, 0),
                        totalCredits,
                    )
                    const percentage =
                        totalCredits > 0
                            ? (completedCredits / totalCredits) * 100
                            : 0
                    const gradeColor = getGradeColor(row.gpa)
                    const remainingCredits = Math.max(
                        totalCredits - completedCredits,
                        0,
                    )
                    const pieData = [
                        {
                            status: 'เรียนแล้ว',
                            chartCredits: completedCredits,
                            credits: completedCredits,
                        },
                        {
                            status: 'คงเหลือ',
                            chartCredits:
                                totalCredits > 0 ? remainingCredits : 1,
                            credits: remainingCredits,
                        },
                    ]
                    const pieConfig: PieConfig = {
                        data: pieData,
                        height: 150,
                        autoFit: true,
                        angleField: 'chartCredits',
                        colorField: 'status',
                        innerRadius: 0.58,
                        radius: 0.92,
                        scale: {
                            color: {
                                domain: ['เรียนแล้ว', 'คงเหลือ'],
                                range: [gradeColor, '#d9d9d9'],
                            },
                        },
                        legend: false,
                        label: false,
                        tooltip: {
                            items: [
                                {
                                    field: 'credits',
                                    name: 'หน่วยกิต',
                                    valueFormatter: (value: number) =>
                                        value.toString(),
                                },
                            ],
                        },
                        interaction: {
                            tooltip: {
                                mount: 'body',
                                css: {
                                    '.g2-tooltip': {
                                        'z-index': 1000,
                                    },
                                },
                            },
                        },
                    }

                    return (
                        <div
                            className="course-group-credit-chart-card"
                            key={`credit-${row.key}`}
                        >
                            <div
                                className="course-group-credit-chart-label"
                                style={{
                                    height: labelHeight || undefined,
                                }}
                            >
                                <div className="course-group-credit-chart-label-content">
                                    <span>หน่วยกิตการเรียน</span>
                                    <strong>{row.course_group}</strong>
                                </div>
                            </div>
                            <Popover
                                trigger="click"
                                title={row.course_group}
                                content={
                                    <div className="course-group-credit-popover">
                                        <span>
                                            หน่วยกิตทั้งหมด{' '}
                                            <strong>{totalCredits}</strong>
                                        </span>
                                        <span>
                                            เรียนแล้ว{' '}
                                            <strong>{completedCredits}</strong>
                                        </span>
                                        <span>
                                            คงเหลือ{' '}
                                            <strong>
                                                {Math.max(
                                                    totalCredits -
                                                        completedCredits,
                                                    0,
                                                )}
                                            </strong>
                                        </span>
                                    </div>
                                }
                            >
                                <button
                                    className="course-group-credit-donut"
                                    type="button"
                                    aria-label={`${row.course_group} เรียนแล้ว ${completedCredits} จาก ${totalCredits} หน่วยกิต กดเพื่อดูรายละเอียด`}
                                >
                                    <Suspense fallback={null}>
                                        <Pie {...pieConfig} />
                                    </Suspense>
                                    <span className="course-group-credit-donut-center">
                                        <strong>
                                            {Number.isInteger(percentage)
                                                ? percentage.toFixed(0)
                                                : percentage.toFixed(2)}
                                            %
                                        </strong>
                                        <span>{row.gpa.toFixed(2)}</span>
                                    </span>
                                </button>
                            </Popover>
                            <div className="course-group-credit-chart-caption">
                                {completedCredits}/{totalCredits} หน่วยกิต
                            </div>
                        </div>
                    )
                })}
            </div>
        </div>
    )
}

