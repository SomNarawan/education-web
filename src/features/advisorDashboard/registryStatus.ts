import type { AdvisorHistoryStudent, RegistryStatus } from '../../types/AdvisorSummary'

export const registryStatusLabels: Record<RegistryStatus, string> = {
    enrolled: 'กำลังศึกษา',
    graduated: 'จบการศึกษา',
    terminated: 'พ้นสภาพนิสิต',
    resigned: 'ลาออก',
    leave: 'ลาพักการศึกษา',
    unknown: 'ไม่ทราบสถานภาพ',
}

const registryGroups = {
    enrolled: 'studying',
    graduated: 'graduated',
    terminated: 'retired',
    resigned: 'retired',
    leave: 'leave',
    unknown: 'registry_unknown',
} as const

type RegistryStudent = Pick<AdvisorHistoryStudent, 'registry_status' | 'status'>

export function registryDisplayGroup(student: RegistryStudent) {
    if (student.registry_status) return registryGroups[student.registry_status]
    if (student.status && student.status !== 'other') return student.status
    return 'registry_unknown'
}

export function registryStatusCounts(students: RegistryStudent[]) {
    const counts = { studying: 0, graduated: 0, retired: 0, leave: 0, registry_unknown: 0 }
    for (const student of students) counts[registryDisplayGroup(student)]++
    return counts
}
