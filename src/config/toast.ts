import { notification } from 'antd'
import type { ReactNode } from 'react'
import { describeApiError } from '../utils/apiError'

export const toastConfig = {
    duration: 10,
    pauseOnHover: false,
}

type ToastType = 'success' | 'warning' | 'error' | 'info'

interface ToastOptions {
    /** A second line under the title. */
    description?: ReactNode
    /** Buttons such as "ลองใหม่". */
    actions?: ReactNode
    /** Showing a toast with the same key replaces it; see toast.close. */
    key?: string
}

function showToast(
    type: ToastType,
    title: string,
    options: ToastOptions = {},
): void {
    notification[type]({ title, closable: true, ...options })
}

export const toast = {
    success: (title: string, options?: ToastOptions) =>
        showToast('success', title, options),
    warning: (title: string, options?: ToastOptions) =>
        showToast('warning', title, options),
    error: (title: string, options?: ToastOptions) =>
        showToast('error', title, options),
    info: (title: string, options?: ToastOptions) =>
        showToast('info', title, options),
    /** Closes the toast shown with this key. */
    close: (key: string) => notification.destroy(key),
}

/**
 * The one way to report a failed request: "<action>: <server reason>", plus
 * the server's reference id for a server fault. `action` says what failed,
 * e.g. 'บันทึกข้อมูลนิสิตไม่สำเร็จ'.
 */
export function toastApiError(error: unknown, action: string): void {
    showToast('error', describeApiError(error, action))
}
