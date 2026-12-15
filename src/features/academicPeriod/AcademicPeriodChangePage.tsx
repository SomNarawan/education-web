import { HistoryOutlined, SyncOutlined, TeamOutlined } from '@ant-design/icons'
import { Button, Space, Spin, Tabs, Tooltip } from 'antd'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import RefreshButton from '../../components/custom/RefreshButton'
import type { StudentAcademicPeriodPreview } from '../../types/StudentAcademicPeriodSync'
import AcademicPeriodHistory from './AcademicPeriodHistory'
import AcademicPeriodOverview from './AcademicPeriodOverview'
import {
    AcademicPeriodConfirmModal,
    AcademicPeriodHistoryModal,
} from './AcademicPeriodModals'
import AcademicPeriodPreview from './AcademicPeriodPreview'
import './academicPeriodChange.css'
import { useAcademicPeriodSync } from './useAcademicPeriodSync'

type TabKey = 'preview' | 'history'

/** Why the sync button is disabled, or null when it can be pressed. */
function syncBlockedReason(preview: StudentAcademicPeriodPreview | null) {
    if (!preview) return 'ยังไม่มีข้อมูลสำหรับตรวจสอบ'

    const readyGroups = preview.groups.filter(
        (group) => group.calendar_status === 'ready',
    )
    if (readyGroups.length === 0) {
        return 'ยังไม่มีปฏิทินการศึกษารองรับ กรุณาตรวจสอบปฏิทินการศึกษาก่อน'
    }
    if (readyGroups.every((group) => group.ready_students === 0)) {
        return 'ไม่มีนิสิตที่พร้อม Sync'
    }

    return null
}

export default function AcademicPeriodChangePage() {
    const navigate = useNavigate()
    const [activeTab, setActiveTab] = useState<TabKey>('preview')
    const {
        preview,
        history,
        selectedHistory,
        loading,
        syncing,
        confirmOpen,
        loadData,
        syncAcademicPeriods,
        setConfirmOpen,
        setSelectedHistory,
    } = useAcademicPeriodSync()

    // Only the first load replaces the tabs with a spinner; a refresh keeps
    // the current tab and data on screen.
    const initialLoading = loading && preview === null
    const blockedReason = syncBlockedReason(preview)

    return (
        <div className="student-page academic-period-page">
            <div className="page-title-section academic-period-title">
                <div>
                    <h1>ซิงค์ชั้นปีและภาคการศึกษานิสิต</h1>
                    <p>
                        เลื่อนชั้นปีและภาคการศึกษาของนิสิตที่กำลังศึกษาให้ตรงกับปฏิทินการศึกษา
                        ควรกดหลังเปิดภาคการศึกษาใหม่
                    </p>
                </div>
                <Space wrap>
                    <RefreshButton
                        loading={loading}
                        disabled={syncing}
                        onClick={loadData}
                    />
                    <Tooltip title={loading ? undefined : blockedReason}>
                        <span className="academic-period-sync-trigger">
                            <Button
                                type="primary"
                                icon={<SyncOutlined />}
                                loading={syncing}
                                disabled={loading || blockedReason !== null}
                                onClick={() => setConfirmOpen(true)}
                            >
                                เริ่ม Sync
                            </Button>
                        </span>
                    </Tooltip>
                </Space>
            </div>

            {initialLoading ? (
                <div
                    className="page-loading"
                    role="status"
                    aria-label="กำลังโหลดข้อมูล"
                >
                    <Spin size="large" />
                </div>
            ) : (
                <>
                    {preview && (
                        <Spin spinning={loading}>
                            <AcademicPeriodOverview
                                preview={preview}
                                history={history}
                                onOpenCalendar={() => {
                                    navigate('/central-data/academic-calendar')
                                }}
                            />
                        </Spin>
                    )}
                <Tabs
                    activeKey={activeTab}
                    onChange={(key) => setActiveTab(key as TabKey)}
                    items={[
                        {
                            key: 'preview',
                            label: (
                                <span>
                                    <TeamOutlined /> แยกตามปีที่เข้า
                                </span>
                            ),
                            children: (
                                <Spin spinning={loading}>
                                    <AcademicPeriodPreview preview={preview} />
                                </Spin>
                            ),
                        },
                        {
                            key: 'history',
                            label: (
                                <span>
                                    <HistoryOutlined /> ประวัติการ Sync
                                </span>
                            ),
                            children: (
                                <AcademicPeriodHistory
                                    history={history}
                                    loading={loading}
                                    onSelectHistory={setSelectedHistory}
                                />
                            ),
                        },
                    ]}
                />
                </>
            )}

            <AcademicPeriodConfirmModal
                open={confirmOpen}
                syncing={syncing}
                preview={preview}
                onConfirm={() => void syncAcademicPeriods()}
                onCancel={() => setConfirmOpen(false)}
            />
            <AcademicPeriodHistoryModal
                history={selectedHistory}
                onClose={() => setSelectedHistory(null)}
            />
        </div>
    )
}
