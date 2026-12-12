import { AxiosError, AxiosHeaders } from 'axios'
import { describe, expect, it } from 'vitest'
import type { ApiErrorResponse } from '../types/ApiResponse'
import { describeApiError, getApiFieldErrors } from './apiError'

function responseError(status: number, data: ApiErrorResponse): AxiosError {
    const config = { headers: new AxiosHeaders() }

    return new AxiosError('Request failed', 'ERR_BAD_RESPONSE', config, null, {
        status,
        statusText: '',
        headers: {},
        config,
        data,
    })
}

describe('describeApiError', () => {
    it('puts the first field message after what failed', () => {
        const error = responseError(422, {
            success: false,
            message: 'กรุณาระบุข้อมูล รหัสนิสิต',
            errors: { student_code: ['กรุณาระบุข้อมูล รหัสนิสิต'] },
        })

        expect(describeApiError(error, 'บันทึกไม่สำเร็จ')).toBe(
            'บันทึกไม่สำเร็จ: กรุณาระบุข้อมูล รหัสนิสิต',
        )
    })

    it('adds the reference id of a server fault', () => {
        const error = responseError(500, {
            success: false,
            message: 'เกิดข้อผิดพลาดภายในระบบ',
            request_id: 'abc123',
        })

        expect(describeApiError(error, 'โหลดไม่สำเร็จ')).toBe(
            'โหลดไม่สำเร็จ: เกิดข้อผิดพลาดภายในระบบ (รหัสอ้างอิง: abc123)',
        )
    })

    it('names the status when the server gave no message', () => {
        const error = responseError(502, { message: '' })

        expect(describeApiError(error, 'โหลดไม่สำเร็จ')).toBe(
            'โหลดไม่สำเร็จ (HTTP 502)',
        )
    })

    it('explains a request that got no response', () => {
        const error = new AxiosError('Network Error', 'ERR_NETWORK')

        expect(describeApiError(error, 'โหลดไม่สำเร็จ')).toMatch(
            /^โหลดไม่สำเร็จ: ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้/,
        )
    })

    it('keeps code errors out of the message', () => {
        expect(
            describeApiError(
                new TypeError("Cannot read properties of undefined"),
                'โหลดไม่สำเร็จ',
            ),
        ).toBe('โหลดไม่สำเร็จ')
    })
})

describe('getApiFieldErrors', () => {
    it('lists each field of a 422 as an array', () => {
        const error = responseError(422, {
            message: 'x',
            errors: { phone: 'ไม่ถูกต้อง', email: ['ซ้ำ', ' '] },
        })

        expect(getApiFieldErrors(error)).toEqual({
            phone: ['ไม่ถูกต้อง'],
            email: ['ซ้ำ'],
        })
    })

    it('has none for other statuses', () => {
        const error = responseError(500, {
            message: 'x',
            errors: { phone: ['ไม่ถูกต้อง'] },
        })

        expect(getApiFieldErrors(error)).toEqual({})
    })
})
