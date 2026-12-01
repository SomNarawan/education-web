export type AuthProvider = 'mock' | 'portal'

// Anything but an explicit "mock" means the portal, so a build that forgets
// the variable cannot fall back to mock login.
export const authProvider: AuthProvider =
    import.meta.env.VITE_AUTH_PROVIDER === 'mock' ? 'mock' : 'portal'

// ENG Main, where staff pick this system and come back to /auth/portal/:role.
export const portalLoginUrl: string =
    import.meta.env.VITE_PORTAL_LOGIN_URL ||
    'https://office.eng.kps.ku.ac.th/eng-main/home'

export const portalLogoutUrl: string =
    import.meta.env.VITE_PORTAL_LOGOUT_URL || portalLoginUrl

// localStorage keys that hold the signed-in session.
export const authStorageKeys = {
    token: 'auth_token',
    user: 'auth_user',
    currentRole: 'current_role',
} as const

export function clearStoredAuth(): void {
    localStorage.removeItem(authStorageKeys.token)
    localStorage.removeItem(authStorageKeys.user)
    localStorage.removeItem(authStorageKeys.currentRole)
}
