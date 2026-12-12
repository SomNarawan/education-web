import { notification } from 'antd'
import { describeApiError } from '../utils/apiError'

export const toastConfig = {
    duration: 30,
    pauseOnHover: false,
}

type ToastType = 'success' | 'warning' | 'error' | 'info'

function showToast(type: ToastType, title: string): void {
    notification[type]({ title, closable: true })
}

export const toast = {
    success: (title: string) => showToast('success', title),
    warning: (title: string) => showToast('warning', title),
    error: (title: string) => showToast('error', title),
    info: (title: string) => showToast('info', title),
}

/**
 * The one way to report a failed request: "<action>: <server reason>", plus
 * the server's reference id for a server fault. `action` says what failed,
 * e.g. 'บันทึกข้อมูลนิสิตไม่สำเร็จ'.
 */
export function toastApiError(error: unknown, action: string): void {
    showToast('error', describeApiError(error, action))
}
