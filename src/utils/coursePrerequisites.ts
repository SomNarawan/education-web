import type {
    CoursePrerequisite,
    CoursePrerequisites,
} from '../types/CoursePrerequisite'

function formatCourse(course: CoursePrerequisite): string {
    return [
        course.course_code,
        course.course_name_th,
        course.concurrent_allowed ? '(เรียนพร้อมกันได้)' : null,
    ]
        .filter(Boolean)
        .join(' ')
}

/** The courses to take before, in one line; null when there are none. */
export function formatPrerequisites(
    prerequisites: CoursePrerequisites | undefined,
): string | null {
    const groups = (prerequisites ?? []).filter((group) => group.length > 0)

    if (groups.length === 0) return null

    return groups
        .map((group) => {
            const text = group.map(formatCourse).join(' และ ')

            return groups.length > 1 && group.length > 1 ? `(${text})` : text
        })
        .join(' หรือ ')
}
