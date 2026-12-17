import type { ReactElement } from 'react'
import { Navigate } from 'react-router-dom'
import { appMode } from '../config/appMode'
import { useAuth } from '../hooks/useAuth'

interface StudentAuthenticatedRouteProps {
    children: ReactElement
}

export default function StudentAuthenticatedRoute({
    children,
}: StudentAuthenticatedRouteProps) {
    const { token, currentRole, user } = useAuth()

    if (appMode !== 'student') {
        return <Navigate to="/" replace />
    }

    if (
        currentRole !== 'student' ||
        !user ||
        !user.roles.includes('student')
    ) {
        // Signed in but not as a student: RoleRedirect says why.
        return (
            <Navigate to={token ? '/' : '/student/mock-login'} replace />
        )
    }

    return children
}
