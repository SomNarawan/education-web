import axios from 'axios'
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

function getFirstValidationMessage(
    errors: ApiErrorResponse['errors'],
): string | null {
    for (const value of Object.values(errors ?? {})) {
        const firstMessage = Array.isArray(value) ? value[0] : value

        if (firstMessage?.trim()) return firstMessage.trim()
    }

    return null
}

/**
 * The server-provided reason for a failed request, preferring the first field
 * validation message. Returns null when the server gave no usable message.
 */
export function getApiErrorReason(error: unknown): string | null {
    const body = getApiErrorBody(error)

    return (
        getFirstValidationMessage(body?.errors) ?? (body?.message?.trim() || null)
    )
}

export function getApiErrorMessage(
    error: unknown,
    fallback = 'ไม่ทราบสาเหตุ',
): string {
    if (axios.isAxiosError<ApiErrorResponse>(error)) {
        return error.response?.data?.message?.trim() || error.message || fallback
    }

    return error instanceof Error ? error.message : fallback
}
