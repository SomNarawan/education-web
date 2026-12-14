const MAX_IMPORT_FILE_SIZE = 20 * 1024 * 1024

interface FileMetadata {
    name: string
    size: number
}

interface ImportResultRecord {
    status: string
    total_count: number
}

function readHeader(headers: unknown, name: string): unknown {
    if (!headers || typeof headers !== 'object') return undefined

    const headerContainer = headers as {
        get?: (headerName: string) => unknown
        [key: string]: unknown
    }
    const getterValue = headerContainer.get?.(name)

    if (getterValue !== undefined && getterValue !== null) {
        return getterValue
    }

    return (
        headerContainer[name] ??
        headerContainer[name.toLowerCase()] ??
        headerContainer[name.toUpperCase()]
    )
}

function sanitizeFileName(fileName: string): string {
    return fileName.split(/[\\/]/).pop()?.trim() || ''
}

/**
 * Joins the parts into a file name that every OS accepts: characters that
 * Windows forbids become "-", runs of spaces collapse to one.
 */
export function buildFileName(parts: string[], extension: string): string {
    const name = parts
        .map((part) =>
            part
                .replace(/[\\/:*?"<>|]/g, '-')
                .replace(/\s+/g, ' ')
                .trim(),
        )
        .filter(Boolean)
        .join(' - ')

    return `${name}.${extension}`
}

export function validateXlsxImportFile(
    file: FileMetadata | null | undefined,
    missingFileMessage: string,
): string | null {
    if (!file) return missingFileMessage

    if (!file.name.toLowerCase().endsWith('.xlsx')) {
        return 'รองรับเฉพาะไฟล์นามสกุล .xlsx เท่านั้น'
    }

    if (file.size > MAX_IMPORT_FILE_SIZE) {
        return 'ไฟล์ต้องมีขนาดไม่เกิน 20 MB'
    }

    return null
}

/**
 * Request options for downloading an import file. The file can change at
 * the same URL (a new template), so the browser must not answer from its
 * cache.
 */
export const fileDownloadRequest = {
    responseType: 'blob',
    headers: { 'Cache-Control': 'no-cache' },
} as const

export function getDownloadFileName(
    headers: unknown,
    fallbackFileName: string,
): string {
    const contentDisposition = readHeader(headers, 'content-disposition')

    if (typeof contentDisposition !== 'string') {
        return fallbackFileName
    }

    const encodedMatch = contentDisposition.match(
        /filename\*\s*=\s*UTF-8''([^;]+)/i,
    )

    if (encodedMatch?.[1]) {
        try {
            const decodedName = sanitizeFileName(
                decodeURIComponent(encodedMatch[1].trim()),
            )
            if (decodedName) return decodedName
        } catch {
            // Fall through to the regular filename or fallback.
        }
    }

    const regularMatch = contentDisposition.match(
        /filename\s*=\s*(?:"([^"]+)"|([^;]+))/i,
    )
    const regularName = sanitizeFileName(
        regularMatch?.[1] ?? regularMatch?.[2] ?? '',
    )

    return regularName || fallbackFileName
}

export function downloadBlob(blob: Blob, fileName: string) {
    const objectUrl = URL.createObjectURL(blob)
    const link = document.createElement('a')

    try {
        link.href = objectUrl
        link.download = fileName
        document.body.appendChild(link)
        link.click()
    } finally {
        link.remove()
        URL.revokeObjectURL(objectUrl)
    }
}

export function canDownloadImportResult(record: ImportResultRecord) {
    return (
        record.total_count > 0 &&
        ['completed', 'completed_with_errors', 'failed'].includes(
            record.status,
        )
    )
}
