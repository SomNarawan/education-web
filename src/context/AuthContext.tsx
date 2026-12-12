import React, {
    useCallback,
    createContext,
    useEffect,
    useState,
    useRef,
} from 'react'
import { toastApiError } from '../config/toast'
import type {
    AppRole,
    AuthUser,
} from '../types/Auth'
import {
    appAllowedRoles,
    isRoleAllowedInApp,
} from '../config/appMode'
import {
    authProvider,
    authStorageKeys,
    clearStoredAuth,
    portalLogoutUrl,
} from '../config/auth'
import { getMe, logout as logoutRequest } from '../services/authService'
import { logError } from '../utils/logger'

type AuthContextType = {
    token: string | null
    user: AuthUser | null
    currentRole: AppRole | null
    loginWithToken: (token: string) => Promise<void>
    // The user signs out: ends the session on the server too.
    logout: () => Promise<void>
    // The server already ended the session (401): forget it locally.
    clearSession: () => void
    setCurrentRole: (role: AppRole) => void
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

function parseStoredUser(value: string | null): AuthUser | null {
    if (!value) {
        return null
    }

    try {
        const parsed: unknown = JSON.parse(value)

        if (
            typeof parsed !== 'object' ||
            parsed === null ||
            !('roles' in parsed) ||
            !Array.isArray(parsed.roles)
        ) {
            return null
        }

        const storedUser = parsed as AuthUser

        if (
            storedUser.roles.includes('student') &&
            !storedUser.studentCode
        ) {
            return {
                ...storedUser,
                studentCode: storedUser.teacherId,
            }
        }

        return storedUser
    } catch {
        return null
    }
}

function getStoredRole(): AppRole | null {
    const role = localStorage.getItem(authStorageKeys.currentRole)
    if (role !== 'admin' && role !== 'teacher' && role !== 'student') {
        return null
    }

    return isRoleAllowedInApp(role) ? role : null
}

export const AuthProvider: React.FC<React.PropsWithChildren> = ({
    children,
}) => {
    const [token, setToken] = useState<string | null>(() => {
        return localStorage.getItem(authStorageKeys.token)
    })

    const [user, setUser] = useState<AuthUser | null>(() =>
        parseStoredUser(localStorage.getItem(authStorageKeys.user)),
    )

    const [currentRole, setCurrentRoleState] = useState<AppRole | null>(
        getStoredRole,
    )

    const fetchingRef = useRef(false)

    useEffect(() => {
        if (!token || fetchingRef.current) return

        let cancelled = false
        fetchingRef.current = true

        getMe()
            .then((payload) => {
                if (cancelled) return

                const roles = payload.role
                const availableRoles = roles.filter(isRoleAllowedInApp)
                const teacherId = payload.nontri_id
                const name = payload.name ?? undefined
                const studentCode = roles.includes('student')
                    ? payload.nontri_id
                    : null
                const studentId =
                    roles.includes('student') && payload.student_id
                        ? Number(payload.student_id)
                        : null
                const studyPlanId =
                    payload.study_plan_id === null
                        ? null
                        : Number(payload.study_plan_id)

                const departmentId = payload.department_id ?? null

                const facultyId = payload.faculty_id ?? null

                const authUser: AuthUser = {
                    teacherId,
                    studentCode,
                    studentId,
                    studyPlanId,
                    name,
                    roles,
                    departmentId: departmentId ? Number(departmentId) : null,
                    facultyId: facultyId ? Number(facultyId) : null,
                }

                setUser(authUser)
                localStorage.setItem(authStorageKeys.user, JSON.stringify(authUser))

                const storedRole = getStoredRole()
                const responseRole = payload.current_role

                // A role picked in the header menu wins; right after login there
                // is none, so the role the user clicked in ENG Main (current_role)
                // applies.
                const roleToSet =
                    (storedRole && availableRoles.includes(storedRole)
                        ? storedRole
                        : null) ??
                    (responseRole && availableRoles.includes(responseRole)
                        ? responseRole
                        : null) ??
                    (availableRoles.includes('admin') ? 'admin' : null) ??
                    availableRoles[0]

                if (roleToSet) {
                    setCurrentRoleState(roleToSet)
                    localStorage.setItem(authStorageKeys.currentRole, roleToSet)
                } else {
                    setCurrentRoleState(null)
                    localStorage.removeItem(authStorageKeys.currentRole)
                }
            })
            .catch((err) => {
                if (cancelled) return

                logError('Unable to load the signed-in user', err)
                toastApiError(err, 'โหลดข้อมูลผู้ใช้ไม่สำเร็จ')

                setToken(null)
                setUser(null)
                setCurrentRoleState(null)

                clearStoredAuth()
            })
            .finally(() => {
                fetchingRef.current = false
            })

        return () => {
            cancelled = true
            fetchingRef.current = false
        }
    }, [token])

    const loginWithToken = useCallback(async (t: string) => {
        setUser(null)
        setCurrentRoleState(null)
        localStorage.removeItem(authStorageKeys.user)
        localStorage.removeItem(authStorageKeys.currentRole)

        setToken(t)
        localStorage.setItem(authStorageKeys.token, t)
    }, [])

    const clearSession = useCallback(() => {
        setToken(null)
        setUser(null)
        setCurrentRoleState(null)

        clearStoredAuth()
    }, [])

    const logout = useCallback(async () => {
        // Sent while auth_token is still stored; failing is fine, the session
        // will not be used again either way.
        await logoutRequest().catch(() => undefined)

        if (authProvider === 'portal') {
            // Leaving the app, so only storage is cleared: clearing the state
            // would let RoleRedirect send the page to the login URL instead.
            clearStoredAuth()
            window.location.assign(portalLogoutUrl)
            return
        }

        clearSession()
    }, [clearSession])

    const setCurrentRole = useCallback((role: AppRole) => {
        if (!appAllowedRoles.includes(role)) return

        setCurrentRoleState(role)
        localStorage.setItem(authStorageKeys.currentRole, role)
    }, [])

    return (
        <AuthContext.Provider
            value={{
                token,
                user,
                currentRole,
                loginWithToken,
                logout,
                clearSession,
                setCurrentRole,
            }}
        >
            {children}
        </AuthContext.Provider>
    )
}

export default AuthContext
