import { useEffect, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { Alert, Button, Spin, Typography } from 'antd'
import { useAuth } from '../hooks/useAuth'
import { checkBackendConnectivity } from '../utils/backendConnectivity'
import { appMode } from '../config/appMode'
import { authProvider, portalLoginUrl } from '../config/auth'

export default function RoleRedirect() {
    const { token, user, currentRole, logout } = useAuth()
    const [connectionError, setConnectionError] = useState<string | null>(
        null,
    )
    const goToPortal =
        appMode !== 'student' && !token && authProvider === 'portal'

    // ยังไม่ login และใช้ Portal — ไปเลือกระบบที่ ENG Main แล้วจะถูกส่งกลับมาที่ /auth/portal/:role
    useEffect(() => {
        if (goToPortal) {
            window.location.assign(portalLoginUrl)
        }
    }, [goToPortal])

    // เช็คว่า FE คุยกับ BE รอดหรือไม่ ก่อนให้ผู้ใช้กด login — log ผลลง console เสมอ
    // และถ้าเชื่อมต่อไม่ได้จะโชว์เหตุผลบนหน้าจอด้วย
    useEffect(() => {
        if (appMode === 'student' || token || goToPortal) return

        let cancelled = false

        checkBackendConnectivity().then((result) => {
            if (cancelled) return
            setConnectionError(result.ok ? null : result.message)
        })

        return () => {
            cancelled = true
        }
    }, [token, goToPortal])

    if (appMode === 'student') {
        if (currentRole === 'student' && user?.roles.includes('student')) {
            return <Navigate to="/student/home" replace />
        }

        // บัญชีที่ไม่ใช่นิสิต เช่น อาจารย์ — ให้ออกจากระบบเพื่อเปลี่ยนบัญชีได้
        if (token && user && !user.roles.includes('student')) {
            return (
                <div style={{ padding: 60 }}>
                    <Alert
                        type="warning"
                        showIcon
                        title="บัญชีนี้ไม่มีสิทธิ์ใช้งานระบบส่วนนี้"
                        action={
                            <Button size="small" onClick={() => void logout()}>
                                ออกจากระบบ
                            </Button>
                        }
                    />
                </div>
            )
        }

        // รอให้ /me โหลดข้อมูลและกำหนด role
        if (token) {
            return (
                <div
                    style={{
                        display: 'flex',
                        justifyContent: 'center',
                        padding: 60,
                    }}
                >
                    <Spin size="large" />
                </div>
            )
        }

        return <Navigate to="/student/mock-login" replace />
    }

    if (goToPortal) {
        return (
            <div style={{ textAlign: 'center', padding: 60 }}>
                <Spin size="large" />
                <Typography.Paragraph style={{ marginTop: 16 }}>
                    กำลังไปยังหน้าเข้าสู่ระบบ ENG Main…
                </Typography.Paragraph>
            </div>
        )
    }

    // ยังไม่ login (mock) — แสดงข้อความแทนการ navigate วนไปมากับ /auth/callback
    if (!token) {
        if (import.meta.env.VITE_MOCK_LOGIN_ENABLED === 'true') {
            return <Navigate to="/mock-login" replace />
        }

        return (
            <div style={{ textAlign: 'center', padding: 60 }}>
                {connectionError && (
                    <Alert
                        type="error"
                        showIcon
                        title="เชื่อมต่อกับ backend ไม่สำเร็จ"
                        description={connectionError}
                        style={{
                            maxWidth: 640,
                            margin: '0 auto 24px',
                            textAlign: 'left',
                        }}
                    />
                )}

                <Typography.Paragraph>
                    ยังไม่ได้เข้าสู่ระบบ กรุณาเข้าสู่ระบบผ่านระบบ SSO
                </Typography.Paragraph>

                <Link to="/mock-login">
                    <Button type="primary" disabled>
                        Mock Login ไม่ได้เปิดใช้งาน
                    </Button>
                </Link>
            </div>
        )
    }

    // รอให้ /me โหลดข้อมูลและกำหนด role ก่อน redirect
    if (!currentRole) {
        if (user) {
            return (
                <div style={{ padding: 60 }}>
                    <Alert
                        type="warning"
                        showIcon
                        title="บัญชีนี้ไม่มีสิทธิ์ใช้งานระบบส่วนนี้"
                    />
                </div>
            )
        }

        return (
            <div
                style={{
                    display: 'flex',
                    justifyContent: 'center',
                    padding: 60,
                }}
            >
                <Spin size="large" />
            </div>
        )
    }

    // teacher
    if (currentRole === 'teacher') {
        return <Navigate to="/students/advisor" replace />
    }

    // admin
    if (currentRole === 'admin') {
        return <Navigate to="/students/department" replace />
    }

    if (currentRole === 'student') {
        return <Navigate to="/student/home" replace />
    }

    // role ที่ระบบไม่รองรับ
    return null
}
