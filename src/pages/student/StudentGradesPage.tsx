import { Alert } from 'antd'
import { useState } from 'react'
import RefreshButton from '../../components/custom/RefreshButton'
import StudentCurriculumDetailSection from '../../features/students/curriculum/StudentCurriculumDetailSection'
import StudentFailedPlannedCoursesSection from '../../features/students/curriculum/StudentFailedPlannedCoursesSection'
import { useCurrentStudent } from '../../hooks/useCurrentStudent'

export default function StudentGradesPage() {
    const { studentId, studyPlanId } = useCurrentStudent()
    // The sections load their own data; a new key remounts them to load again.
    const [refreshKey, setRefreshKey] = useState(0)

    return (
        <div className="student-page student-performance-page">
            <div className="page-title-section">
                <div>
                    <h1>ผลการเรียน</h1>
                    <p>รายละเอียดผลการเรียนรายภาคการศึกษาและรายหมวดวิชา</p>
                </div>
                <RefreshButton
                    disabled={!studentId}
                    onClick={() => setRefreshKey((key) => key + 1)}
                />
            </div>

            <StudentFailedPlannedCoursesSection
                key={`failed-${refreshKey}`}
                studentId={studentId}
            />
            {studyPlanId ? (
                <StudentCurriculumDetailSection
                    key={`curriculum-${refreshKey}`}
                    studentId={studentId}
                    studyPlanId={studyPlanId}
                />
            ) : (
                <Alert
                    type="warning"
                    showIcon
                    title="ไม่พบข้อมูลแผนการศึกษาของนิสิต"
                />
            )}
        </div>
    )
}
