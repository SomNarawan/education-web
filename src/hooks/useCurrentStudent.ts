import { useAuth } from './useAuth'

export function useCurrentStudent() {
    const { currentRole, user } = useAuth()

    return {
        currentRole,
        user,
        studentCode: user?.studentCode?.trim() ?? '',
        studentId: user?.studentId ?? null,
        studyPlanId: user?.studyPlanId ?? null,
    }
}
