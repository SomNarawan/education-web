import { toast, toastApiError } from '../../../config/toast'
import { useCallback, useState } from 'react'
import { deleteNote, getNotes } from '../../../services/noteService'
import type { NoteListResponse } from '../../../types/NoteListResponse'

import { logError } from '../../../utils/logger'
export function useStudentNotes(studentId?: number) {
    const [notes, setNotes] = useState<NoteListResponse[]>([])
    const [loading, setLoading] = useState(false)

    /** Resolves to whether the notes loaded. */
    const loadNotes = useCallback(async (requestedStudentId?: number) => {
        const targetStudentId = requestedStudentId ?? studentId

        if (!targetStudentId) {
            setNotes([])
            return false
        }

        try {
            setLoading(true)
            setNotes(await getNotes(targetStudentId))
            return true
        } catch (error) {
            logError(error)
            toastApiError(error, 'โหลดประวัติ Note ไม่สำเร็จ')
            return false
        } finally {
            setLoading(false)
        }
    }, [studentId])

    const removeNote = useCallback(
        async (noteId: number) => {
            try {
                await deleteNote(noteId)
                toast.success('ลบ Note สำเร็จ')
                await loadNotes()
            } catch (error) {
                logError(error)
                toastApiError(error, 'ลบ Note ไม่สำเร็จ')
            }
        },
        [loadNotes],
    )

    return { notes, loading, loadNotes, removeNote }
}
