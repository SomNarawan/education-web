import type { RegistryStatus } from '../../types/AdvisorSummary'

export const registryStatusLabels: Record<RegistryStatus, string> = {
    enrolled: 'กำลังศึกษา',
    graduated: 'จบการศึกษา',
    terminated: 'พ้นสภาพนิสิต',
    resigned: 'ลาออก',
    leave: 'ลาพักการศึกษา',
    unknown: 'ไม่ทราบสถานภาพ',
}
