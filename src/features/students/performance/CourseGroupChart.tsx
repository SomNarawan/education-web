import type { DualAxesConfig } from '@ant-design/plots'
import { Spin } from 'antd'
import { Suspense, lazy } from 'react'
import type { StudentCourseGroupPerformanceRow } from '../../../types/StudentCourseGroupPerformance'
import { gradeRangeColors, gradeRanges } from '../../../utils/grade'
import {
    buildCourseGroupChartData,
    chartColors,
    wrapAxisLabel,
} from './courseGroupPerformance.utils'

const DualAxes = lazy(() =>
    import('@ant-design/plots').then((chartModule) => ({
        default: chartModule.DualAxes,
    })),
)


export default function CourseGroupChart({
    rows,
}: {
    rows: StudentCourseGroupPerformanceRow[]
}) {
    const { chartData, referenceRow } = buildCourseGroupChartData(rows)
    const chartConfig: DualAxesConfig = {
        data: chartData,
        height: 460,
        autoFit: true,
        transpose: true,
        xField: 'courseGroup',
        scale: {
            y: {
                domain: [0, 4],
                tickCount: 9,
                nice: false,
            },
            color: {
                domain: gradeRanges,
                range: gradeRangeColors,
            },
            x: {
                padding: 0.28,
            },
        },
        axis: {
            x: {
                title: false,
                line: true,
                lineStroke: chartColors.axis,
                lineStrokeOpacity: 1,
                tick: true,
                tickStroke: chartColors.axis,
                tickStrokeOpacity: 1,
                size: 120,
                labelFontSize: 11,
                labelFill: chartColors.text,
                labelFillOpacity: 1,
                labelFontWeight: 400,
                labelAutoHide: false,
                labelFormatter: (label: string) =>
                    wrapAxisLabel(label).join('\n'),
            },
            y: {
                title: false,
                line: true,
                lineStroke: chartColors.axis,
                lineStrokeOpacity: 1,
                tick: true,
                tickStroke: chartColors.axis,
                tickStrokeOpacity: 1,
                tickCount: 9,
                grid: true,
                gridStroke: chartColors.grid,
                labelFontSize: 11,
                labelFill: chartColors.text,
                labelFillOpacity: 1,
                labelFontWeight: 400,
                labelFormatter: (value: string) => {
                    const numericValue = Number(value)

                    return numericValue === 0
                        ? '0'
                        : numericValue.toFixed(1)
                },
            },
        },
        legend: false,
        interaction: {
            tooltip: {
                shared: false,
                series: false,
                mount: 'body',
            },
        },
        children: [
            {
                type: 'interval',
                yField: 'gpa',
                colorField: 'gradeRange',
                scale: {
                    y: {
                        domain: [0, 4],
                        key: 'courseGroupGradeScale',
                        independent: false,
                    },
                },
                style: {
                    fillOpacity: 0.78,
                },
                tooltip: {
                    title: 'courseGroup',
                    items: [
                        {
                            field: 'gpa',
                            name: 'GPA',
                            valueFormatter: (value: number) =>
                                value.toFixed(2),
                        },
                    ],
                },
            },
            {
                type: 'line',
                yField: 'referenceGpa',
                scale: {
                    y: {
                        domain: [0, 4],
                        key: 'courseGroupGradeScale',
                        independent: false,
                    },
                },
                style: {
                    stroke: chartColors.line,
                    lineWidth: 3,
                },
                tooltip: false,
            },
        ],
    }

    return (
        <div className="course-group-chart-scroll">
            <div className="grade-chart-legend">
                {gradeRanges.map((gradeRange, index) => (
                    <span
                        className="grade-legend-item"
                        key={gradeRange}
                        style={{ color: gradeRangeColors[index] }}
                    >
                        <span
                            className="grade-legend-dot"
                            style={{ background: gradeRangeColors[index] }}
                        />
                        {gradeRange}
                    </span>
                ))}
                {referenceRow && (
                    <span
                        className="grade-legend-item"
                        style={{ color: chartColors.line }}
                    >
                        <span className="grade-legend-line" />
                        {`${referenceRow.course_group} (${referenceRow.gpa.toFixed(2)})`}
                    </span>
                )}
            </div>

            <div
                className="course-group-performance-chart"
                role="img"
                aria-label="กราฟเส้น GPA ของข้อมูลรายการแรกและกราฟแท่งแนวนอนของข้อมูลรายการอื่น"
            >
                <Suspense
                    fallback={
                        <div className="chart-loading">
                            <Spin />
                        </div>
                    }
                >
                    <DualAxes {...chartConfig} />
                </Suspense>
            </div>
        </div>
    )
}
