export interface ApiResponse<T> {
    success: true
    message: string
    data: T
}

export interface ApiErrorResponse {
    success?: false
    /** A machine-readable reason, e.g. VALIDATION_FAILED. */
    code?: string
    message: string
    errors?: Record<string, string | string[]> | null
    /** Only on 5xx: the id of the request's lines in the API log. */
    request_id?: string
}
