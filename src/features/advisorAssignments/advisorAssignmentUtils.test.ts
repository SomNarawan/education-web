import { describe, expect, it } from 'vitest'
import type { AdvisorAssignmentStudent } from '../../types/AdvisorAssignment'
import { visibleIds } from './advisorAssignmentUtils'

function student(id: number): AdvisorAssignmentStudent {
    return { id } as AdvisorAssignmentStudent
}

describe('visibleIds', () => {
    it('keeps only the ticked students the search still shows', () => {
        expect(visibleIds([1, 2, 3], [student(3), student(1)])).toEqual([3, 1])
    })

    it('drops a ticked student hidden by the search', () => {
        expect(visibleIds([2], [student(1)])).toEqual([])
    })
})
