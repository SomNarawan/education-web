import type { AdvisorAssignmentStudent } from '../../types/AdvisorAssignment'

export type StudentListSide = 'unassigned' | 'assigned'

export interface AdvisorStudentLists {
    unassigned: AdvisorAssignmentStudent[]
    assigned: AdvisorAssignmentStudent[]
    /** Who was assigned when the lists loaded; the save sends the difference. */
    initialAssignedIds: number[]
}

export const emptyStudentLists: AdvisorStudentLists = {
    unassigned: [],
    assigned: [],
    initialAssignedIds: [],
}

export function sortStudents(students: AdvisorAssignmentStudent[]) {
    return [...students].sort((first, second) =>
        (first.student_code ?? '').localeCompare(
            second.student_code ?? '',
            'th',
        ),
    )
}

export function filterStudents(
    students: AdvisorAssignmentStudent[],
    searchText: string,
) {
    const keyword = searchText.trim().toLocaleLowerCase('th')

    if (!keyword) return students

    return students.filter(
        (student) =>
            (student.student_code ?? '')
                .toLocaleLowerCase('th')
                .includes(keyword) ||
            student.full_name_th.toLocaleLowerCase('th').includes(keyword),
    )
}

/** Only real student ids can be saved. */
export function getValidStudentIds(students: AdvisorAssignmentStudent[]) {
    return students
        .map((student) => student.id)
        .filter((id) => Number.isInteger(id) && id > 0)
}

export function getAssignmentChanges(lists: AdvisorStudentLists) {
    const initialIdSet = new Set(lists.initialAssignedIds)
    const currentAssignedIds = getValidStudentIds(lists.assigned)
    const currentIdSet = new Set(currentAssignedIds)

    return {
        currentAssignedIds,
        assignStudentIds: currentAssignedIds.filter(
            (id) => !initialIdSet.has(id),
        ),
        removeStudentIds: lists.initialAssignedIds.filter(
            (id) => !currentIdSet.has(id),
        ),
    }
}

/** Moves the given students from `sourceSide` to the other list. */
export function moveStudentsBetweenLists(
    lists: AdvisorStudentLists,
    sourceSide: StudentListSide,
    studentIds: number[],
): AdvisorStudentLists {
    const idSet = new Set(studentIds)
    const targetSide: StudentListSide =
        sourceSide === 'unassigned' ? 'assigned' : 'unassigned'
    const moving = lists[sourceSide].filter((student) => idSet.has(student.id))

    return {
        ...lists,
        [sourceSide]: lists[sourceSide].filter(
            (student) => !idSet.has(student.id),
        ),
        [targetSide]: sortStudents([
            ...lists[targetSide].filter((student) => !idSet.has(student.id)),
            ...moving,
        ]),
    }
}

/** The ticked ids among the rows the search shows, in their order. */
export function visibleIds(
    selectedIds: number[],
    visibleStudents: AdvisorAssignmentStudent[],
) {
    const selected = new Set(selectedIds)

    return visibleStudents
        .map((student) => student.id)
        .filter((id) => selected.has(id))
}
