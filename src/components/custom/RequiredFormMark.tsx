import type { ReactNode } from 'react'

interface RequiredMarkInfo {
    required: boolean
}

export function renderRequiredFormMark(
    label: ReactNode,
    { required }: RequiredMarkInfo,
) {
    // A span, not a fragment: tables clone column titles with a ref, which a
    // fragment cannot take.
    return (
        <span>
            {label}
            {required && (
                <span className="form-required-mark" aria-hidden="true">
                    *
                </span>
            )}
        </span>
    )
}
