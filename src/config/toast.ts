import { notification } from 'antd'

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
