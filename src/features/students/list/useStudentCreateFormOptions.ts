import { useAsyncData } from '../../../hooks/useAsyncData'
import { getStudentCreateFormOptions } from '../../../services/studentService'
import type { StudentCreateFormOptions } from '../../../types/StudentCreateFormOptions'
import { logError } from '../../../utils/logger'

export interface StudentCreateFormOptionsState {
    options: StudentCreateFormOptions | null
    loading: boolean
    error: string | null
    retry: () => void
}

// The student form reports these failures itself, naming the lists that
// could not load and offering a retry.
function handleLoadError(error: unknown) {
    logError('Unable to preload student form options', error)
}

export function useStudentCreateFormOptions(
    enabled: boolean,
): StudentCreateFormOptionsState {
    const { data, loading, error, reload } =
        useAsyncData<StudentCreateFormOptions | null>(
            getStudentCreateFormOptions,
            { initialData: null, enabled, onError: handleLoadError },
        )

    return {
        options: enabled ? data : null,
        loading,
        error:
            enabled && error
                ? 'โหลดข้อมูลตัวเลือกสำหรับแบบฟอร์มไม่สำเร็จ'
                : null,
        retry: reload,
    }
}
