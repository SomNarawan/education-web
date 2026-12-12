import type { AppRole, AuthUser, ProfileRole } from '../types/Auth'

export type AppMode = 'staff' | 'student'

export const appMode: AppMode =
    import.meta.env.VITE_APP_MODE === 'student' ||
    import.meta.env.MODE === 'public'
        ? 'student'
        : 'staff'

export const appAllowedRoles: AppRole[] =
    appMode === 'student' ? ['student'] : ['admin', 'teacher']

export function isRoleAllowedInApp(role: ProfileRole): role is AppRole {
    return appAllowedRoles.some(allowedRole => allowedRole === role)
}

export function canViewDepartmentDashboard(user: AuthUser | null | undefined): boolean {
    return (user?.departmentId ?? 0) > 0 && user?.roles.includes('department_head') === true
}

export function getDefaultRouteForRole(role: AppRole): string {
    if (role === 'student') return '/student/home'
    if (role === 'teacher') return '/advisor-dashboard'
    return '/students/department'
}
