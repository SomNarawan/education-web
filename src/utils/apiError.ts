import axios from 'axios'
import type { FormInstance } from 'antd'
import type { ApiErrorResponse } from '../types/ApiResponse'

/** The API's error envelope, when the error is an Axios response error. */
export function getApiErrorBody(error: unknown): ApiErrorResponse | undefined {
    return axios.isAxiosError<ApiErrorResponse>(error)
        ? error.response?.data
        : undefined
}

/** The HTTP status of a failed request, or null when no response came back. */
export function getApiErrorStatus(error: unknown): number | null {
    return axios.isAxiosError(error) ? (error.response?.status ?? null) : null
}

/** A request that never got a response: the server or network is down. */
export function isNetworkError(error: unknown): boolean {
    return axios.isAxiosError(error) && !error.response
}

/** The field errors of a 422 response, each field's messages as a list. */
export function getApiFieldErrors(error: unknown): Record<string, string[]> {
    const errors = getApiErrorBody(error)?.errors

    if (getApiErrorStatus(error) !== 422 || !errors) return {}

    return Object.fromEntries(
        Object.entries(errors).map(([field, messages]) => [
            field,
            (Array.isArray(messages) ? messages : [messages]).filter(
                (message) => message.trim() !== '',
            ),
        ]),
    )
}

/**
 * The server-provided reason for a failed request, preferring the first field
 * validation message. Returns null when the server gave no usable message.
 */
function getApiErrorReason(error: unknown): string | null {
    const firstFieldMessage = Object.values(getApiFieldErrors(error)).flat()[0]

    return (
        firstFieldMessage?.trim() ||
        getApiErrorBody(error)?.message?.trim() ||
        null
    )
}

/**
 * A message a user can read and a developer can trace:
 * "<what failed>: <why>" plus the server's reference id for a server fault,
 * which matches the request's lines in the API log.
 */
export function describeApiError(error: unknown, action: string): string {
    if (isNetworkError(error)) {
        return `${action}: ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้ กรุณาตรวจสอบเครือข่ายแล้วลองใหม่อีกครั้ง`
    }

    const reason = getApiErrorReason(error)
    const status = getApiErrorStatus(error)
    const requestId = getApiErrorBody(error)?.request_id

    let message = action

    if (reason) {
        message = `${action}: ${reason}`
    } else if (status !== null) {
        message = `${action} (HTTP ${status})`
    }

    return requestId ? `${message} (รหัสอ้างอิง: ${requestId})` : message
}

/** "guardians.0.name" -> ['guardians', 0, 'name'], as Form names a field. */
function toNamePath(field: string): (string | number)[] {
    return field
        .split('.')
        .map((part) => (/^\d+$/.test(part) ? Number(part) : part))
}

function hasPath(values: unknown, path: (string | number)[]): boolean {
    let current: unknown = values

    for (const key of path) {
        if (current === null || typeof current !== 'object' || !(key in current)) {
            return false
        }

        current = (current as Record<string | number, unknown>)[key]
    }

    return true
}

/**
 * Shows a 422 response's messages under the matching form fields and scrolls
 * to the first one. `fieldNames` maps an API field to a differently named
 * form field. Fields the form does not have are skipped; returns whether any
 * message was placed.
 */
export function applyApiFieldErrors(
    form: FormInstance,
    error: unknown,
    fieldNames: Record<string, string | (string | number)[]> = {},
): boolean {
    const mountedValues: unknown = form.getFieldsValue()
    const fields = Object.entries(getApiFieldErrors(error)).flatMap(
        ([field, errors]) => {
            const mapped = fieldNames[field] ?? field
            const name = Array.isArray(mapped) ? mapped : toNamePath(mapped)

            return hasPath(mountedValues, name) ? [{ name, errors }] : []
        },
    )

    if (fields.length === 0) return false

    form.setFields(fields)
    form.scrollToField(fields[0].name)

    return true
}
