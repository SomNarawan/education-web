import { describe, expect, it } from 'vitest'
import { mockLoginRedirectUrl } from './mockLoginService'

describe('mockLoginRedirectUrl', () => {
    it('adds no query for a plain login', () => {
        expect(mockLoginRedirectUrl('fengame')).toMatch(/\/mock-login\/system-teacher\/fengame$/)
    })

    it('asks for each extra role by name', () => {
        expect(mockLoginRedirectUrl('a b', { admin: true })).toMatch(/\/a%20b\?admin=1$/)
        expect(mockLoginRedirectUrl('x', { departmentHead: true })).toMatch(/\/x\?department_head=1$/)
        expect(mockLoginRedirectUrl('x', { admin: true, departmentHead: true })).toMatch(/\/x\?admin=1&department_head=1$/)
    })
})
