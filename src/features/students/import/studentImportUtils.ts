import { AxiosHeaders } from 'axios'
import type { AxiosHeaderValue, AxiosResponse } from 'axios'
import type {
    StudentImportHistory,
    StudentImportSummary,
} from '../../../types/StudentImport'

interface SubmissionLock {
    current: boolean
}

function readHeader(
    headers: AxiosResponse['headers'],
    name: string,
): AxiosHeaderValue | undefined {
    if (headers instanceof AxiosHeaders) return headers.get(name)

    const key = Object.keys(headers).find((header) => header.toLowerCase() === name)
    return key === undefined ? undefined : headers[key]
}

function parseHeaderNumber(headers: AxiosResponse['headers'], name: string): number | null {
    const value = readHeader(headers, name)
    const text = typeof value === 'number' ? String(value) : value
    if (typeof text !== 'string' || !/^[0-9]+$/.test(text.trim())) return null

    const parsedValue = Number(text)
    return Number.isSafeInteger(parsedValue) ? parsedValue : null
}

export function parseStudentImportSummary(
    headers: AxiosResponse['headers'],
): StudentImportSummary | null {
    const importId = parseHeaderNumber(headers, 'x-import-id')
    const total = parseHeaderNumber(headers, 'x-import-total')
    const success = parseHeaderNumber(headers, 'x-import-success')
    const failed = parseHeaderNumber(headers, 'x-import-failed')
    // An older API does not send it.
    const moved = parseHeaderNumber(headers, 'x-import-moved') ?? 0

    if (
        importId === null ||
        importId === 0 ||
        total === null ||
        total === 0 ||
        success === null ||
        failed === null ||
        total !== success + failed
    ) {
        return null
    }

    return { importId, total, success, failed, moved }
}

export function studentImportSummaryMessage(summary: StudentImportSummary): string {
    const message = `นำเข้าทั้งหมด ${summary.total} รายการ สำเร็จ ${summary.success} รายการ และไม่สำเร็จ ${summary.failed} รายการ`

    return summary.moved > 0
        ? `${message} (ย้ายภาควิชา หลักสูตร หรือแผนการเรียนของนิสิตเดิม ${summary.moved} รายการ ดูรายละเอียดในไฟล์ผลลัพธ์)`
        : message
}

/** Started in the last 6 hours and still running: worth following. */
export function isStudentImportRunning(
    record: Pick<StudentImportHistory, 'status' | 'started_at'>,
    now = Date.now(),
): boolean {
    if (record.status !== 'processing') return false

    const startedAt = Date.parse(record.started_at)
    return !Number.isNaN(startedAt) && now - startedAt < 6 * 60 * 60 * 1000
}

export async function runStudentImportOnce<T>(
    lock: SubmissionLock,
    task: () => Promise<T>,
): Promise<T | undefined> {
    if (lock.current) return undefined

    lock.current = true

    try {
        return await task()
    } finally {
        lock.current = false
    }
}
