import type { StudentCourseGroupPerformanceRow } from '../../../types/StudentCourseGroupPerformance'
import { getGradeRange } from '../../../utils/grade'

export const chartColors = {
    line: '#4b5563',
    grid: '#d9dce3',
    axis: '#8c8c8c',
    text: '#262626',
}

export function wrapAxisLabel(label: string, maxCharactersPerLine = 20) {
    const characters = Array.from(label.trim())
    const lines: string[] = []

    for (
        let startIndex = 0;
        startIndex < characters.length;
        startIndex += maxCharactersPerLine
    ) {
        lines.push(
            characters
                .slice(startIndex, startIndex + maxCharactersPerLine)
                .join(''),
        )
    }

    return lines.length > 0 ? lines : ['']
}

export function buildCourseGroupChartData(
    rows: StudentCourseGroupPerformanceRow[],
) {
    const [referenceRow, ...remainingRows] = sortCourseGroupRowsByGpa(rows)
    const chartData = remainingRows.map((row) => ({
        courseGroup: row.course_group,
        gpa: row.gpa,
        referenceGpa: referenceRow?.gpa ?? 0,
        gradeRange: getGradeRange(row.gpa),
    }))

    return { chartData, referenceRow }
}

export function sortCourseGroupRowsByGpa(
    rows: StudentCourseGroupPerformanceRow[],
) {
    const [referenceRow, ...remainingRows] = rows

    if (!referenceRow) {
        return []
    }

    return [
        referenceRow,
        ...remainingRows.sort((first, second) => second.gpa - first.gpa),
    ]
}
