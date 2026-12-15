import type {
    StudentSemesterPerformance,
    StudentSemesterPerformanceRow,
} from '../../../types/StudentSemesterPerformance'

// Summer closes the academic year: it comes after ภาคปลาย of the same year.
const semesterOrder: Record<string, number> = {
    ภาคต้น: 1,
    ภาคปลาย: 2,
    ภาคฤดูร้อน: 3,
}

export function buildSemesterRows(
    rows: StudentSemesterPerformance[],
): StudentSemesterPerformanceRow[] {
    return [...rows]
        .sort((first, second) => {
            if (first.semester_year_be !== second.semester_year_be) {
                return first.semester_year_be - second.semester_year_be
            }

            return (
                (semesterOrder[first.semester] ?? 99) -
                (semesterOrder[second.semester] ?? 99)
            )
        })
        .map((row, index) => ({
            ...row,
            key: `${row.semester_year_be}-${row.semester}-${index}`,
        }))
}
