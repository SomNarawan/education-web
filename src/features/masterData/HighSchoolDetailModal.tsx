import { Button, Descriptions, Modal, Tag } from 'antd'
import type { HighSchool } from '../../types/MasterData'
import { formatThaiDateTime } from '../../utils/dateFormat'
import SchoolLocationMap from './SchoolLocationMap'

interface HighSchoolDetailModalProps {
    school: HighSchool | null
    onClose: () => void
}

function getSchoolAddress(school: HighSchool) {
    if (
        !school.subdistrict_name ||
        !school.district_name ||
        !school.province_name
    ) {
        return '-'
    }

    return `${school.subdistrict_name} ${school.district_name} ${school.province_name}`
}

export default function HighSchoolDetailModal({
    school,
    onClose,
}: HighSchoolDetailModalProps) {
    return (
        <Modal
            title="รายละเอียดโรงเรียนมัธยมปลาย"
            open={Boolean(school)}
            width={760}
            footer={<Button onClick={onClose}>ปิด</Button>}
            onCancel={onClose}
        >
            {school && (
                <>
                    <Descriptions
                        bordered
                        size="small"
                        column={1}
                        items={[
                            {
                                key: 'school_name',
                                label: 'ชื่อโรงเรียน',
                                children: school.school_name,
                            },
                            {
                                key: 'address',
                                label: 'ที่อยู่',
                                children: getSchoolAddress(school),
                            },
                            {
                                key: 'latitude',
                                label: 'ละติจูด',
                                children: school.latitude,
                            },
                            {
                                key: 'longitude',
                                label: 'ลองจิจูด',
                                children: school.longitude,
                            },
                            {
                                key: 'status',
                                label: 'สถานะ',
                                children: (
                                    <Tag
                                        color={
                                            school.status === 'active'
                                                ? 'success'
                                                : undefined
                                        }
                                    >
                                        {school.status === 'active'
                                            ? 'ใช้งาน'
                                            : 'ไม่ใช้งาน'}
                                    </Tag>
                                ),
                            },
                            {
                                key: 'created_at',
                                label: 'สร้างเมื่อ',
                                children: formatThaiDateTime(school.created_at),
                            },
                            {
                                key: 'created_by',
                                label: 'สร้างโดย',
                                children: school.created_by || '-',
                            },
                            {
                                key: 'updated_at',
                                label: 'แก้ไขล่าสุด',
                                children: formatThaiDateTime(school.updated_at),
                            },
                            {
                                key: 'updated_by',
                                label: 'แก้ไขโดย',
                                children: school.updated_by || '-',
                            },
                        ]}
                    />
                    <div className="school-location-detail">
                        <h3>ตำแหน่งโรงเรียน</h3>
                        <SchoolLocationMap
                            latitude={school.latitude}
                            longitude={school.longitude}
                        />
                    </div>
                </>
            )}
        </Modal>
    )
}
