import { useState } from 'react'
import { Navigate } from 'react-router-dom'
import { Button, Card, Input, Tag, Typography } from 'antd'
import MockLoginResultList from '../components/MockLoginResultList'
import { toastApiError } from '../config/toast'
import {
    mockLoginRedirectUrl,
    searchMockLoginUsers,
    type MockLoginExtraRoles,
} from '../services/mockLoginService'
import type { MockLoginUser } from '../types/MockLogin'
import { logError } from '../utils/logger'

export default function MockLoginPage() {
    const [query, setQuery] = useState('')
    const [results, setResults] = useState<MockLoginUser[]>([])
    const [loading, setLoading] = useState(false)

    // เฉพาะ dev/staging — ต้อง build ด้วย VITE_MOCK_LOGIN_ENABLED=true เท่านั้น ห้ามใช้ในโปรดักชัน
    if (import.meta.env.VITE_MOCK_LOGIN_ENABLED !== 'true') {
        return <Navigate to="/" replace />
    }

    const handleSearch = async (value: string) => {
        const q = value.trim()

        if (!q) {
            setResults([])
            return
        }

        setLoading(true)

        try {
            setResults(await searchMockLoginUsers(q))
        } catch (err) {
            logError(err)
            toastApiError(err, 'ค้นหาผู้ใช้ไม่สำเร็จ')
        } finally {
            setLoading(false)
        }
    }

    const loginAs = (user: MockLoginUser, extraRoles: MockLoginExtraRoles = {}) => {
        window.location.assign(mockLoginRedirectUrl(user.nontri_id, extraRoles))
    }

    return (
        <div style={{ maxWidth: 520, margin: '60px auto', padding: 24 }}>
            <Card title="Mock Login (Dev)">
                <Typography.Paragraph type="secondary">
                    ค้นหาผู้ใช้ด้วยรหัสนนทรีหรือชื่อ แล้วเลือกเข้าสู่ระบบด้วยบัญชีนั้น
                </Typography.Paragraph>

                <Input.Search
                    placeholder="รหัสนนทรี หรือ ชื่อ"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    onSearch={handleSearch}
                    loading={loading}
                    allowClear
                />

                <MockLoginResultList
                    emptyText="ไม่พบผู้ใช้"
                    results={results.map((user) => ({
                        key: user.nontri_id,
                        title: (
                            <>
                                {user.full_name_th}{' '}
                                {user.is_admin && <Tag color="gold">admin</Tag>}
                                {user.is_department_head && (
                                    <Tag color="blue">department_head</Tag>
                                )}
                            </>
                        ),
                        description: `รหัสนนทรี: ${user.nontri_id} · ภาควิชา: ${
                            user.department_id ?? '-'
                        }`,
                        actions: (
                            <>
                                <Button
                                    type="link"
                                    onClick={() => loginAs(user)}
                                >
                                    เข้าสู่ระบบ
                                </Button>
                                {!user.is_admin && (
                                    <Button
                                        type="link"
                                        onClick={() => loginAs(user, { admin: true })}
                                    >
                                        เข้าสู่ระบบ (+admin)
                                    </Button>
                                )}
                                {!user.is_department_head && (
                                    <Button
                                        type="link"
                                        onClick={() => loginAs(user, {
                                            admin: user.is_admin,
                                            departmentHead: true,
                                        })}
                                    >
                                        เข้าสู่ระบบ (+department_head)
                                    </Button>
                                )}
                            </>
                        ),
                    }))}
                />
            </Card>
        </div>
    )
}
