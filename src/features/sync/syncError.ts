import {
    getApiErrorBody,
    getApiErrorStatus,
    isNetworkError,
} from '../../utils/apiError'

// A 401 is handled by the Axios interceptor, which ends the session.
export function getSyncHistoryErrorMessage(error: unknown): string {
    if (isNetworkError(error)) {
        return 'ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้ กรุณาตรวจสอบเครือข่ายแล้วลองใหม่อีกครั้ง'
    }

    const status = getApiErrorStatus(error)

    if (status === null) {
        return 'เกิดข้อผิดพลาดที่ไม่คาดคิด กรุณาลองใหม่อีกครั้ง'
    }

    const body = getApiErrorBody(error)

    if (status === 422) {
        const validationMessages = Object.values(body?.errors ?? {}).flat()

        return (
            validationMessages.join(' ') ||
            body?.message ||
            'ตัวกรองสถานะ Sync ไม่ถูกต้อง'
        )
    }

    return body?.message ?? 'โหลดสถานะ Sync ล่าสุดไม่สำเร็จ'
}
