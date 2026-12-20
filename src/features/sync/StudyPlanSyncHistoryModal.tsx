import { Modal, Table } from 'antd'
import type { ColumnsType } from 'antd/es/table'
import { useMemo, useState } from 'react'
import type { SyncRunRow } from '../../types/SyncData'
import {
    getStudyPlanSyncTarget,
    mapSyncHistoryRow,
    type SyncHistoryRow,
} from './syncData'
import {
    createSyncDetailColumn,
    createSyncStatusColumn,
} from './syncResultColumns'
import SyncResultModal from './SyncResultModal'
import type { StudyPlanSyncHistoryState } from './useStudyPlanSyncHistory'

interface StudyPlanSyncHistoryModalProps {
    open: boolean
    history: StudyPlanSyncHistoryState
    onClose: () => void
}

/** Past study plan syncs, with the curriculum and plan each one was for. */
export default function StudyPlanSyncHistoryModal({
    open,
    history,
    onClose,
}: StudyPlanSyncHistoryModalProps) {
    const [selectedRun, setSelectedRun] = useState<SyncRunRow | null>(null)
    const rows = useMemo(
        () => history.runs.map(mapSyncHistoryRow),
        [history.runs],
    )
    const columns: ColumnsType<SyncHistoryRow> = [
        {
            title: 'วันที่ Sync',
            dataIndex: 'syncedAt',
            key: 'syncedAt',
        },
        {
            title: 'หลักสูตร',
            key: 'curriculum',
            render: (_, row) =>
                getStudyPlanSyncTarget(row.result).curriculum ?? '-',
        },
        {
            title: 'แผนการเรียน',
            key: 'studyPlan',
            render: (_, row) =>
                getStudyPlanSyncTarget(row.result).studyPlan ?? '-',
        },
        createSyncStatusColumn<SyncHistoryRow>(),
        createSyncDetailColumn<SyncHistoryRow>(setSelectedRun),
        {
            title: 'ดำเนินการโดย',
            dataIndex: 'syncedBy',
            key: 'syncedBy',
            render: (value: string | null) => value || '-',
        },
    ]

    return (
        <Modal
            open={open}
            title="ประวัติการ Sync แผนการเรียน"
            footer={null}
            width={1100}
            destroyOnHidden
            onCancel={onClose}
        >
            <Table<SyncHistoryRow>
                columns={columns}
                dataSource={rows}
                loading={history.loading}
                scroll={{ x: 900 }}
                locale={{ emptyText: 'ยังไม่มีประวัติการ Sync แผนการเรียน' }}
                pagination={{
                    current: history.page,
                    pageSize: history.pageSize,
                    total: history.total,
                    showSizeChanger: true,
                    pageSizeOptions: ['10', '20', '50', '100'],
                    showTotal: (total) =>
                        `จำนวนรายการทั้งหมด ${total} รายการ`,
                    onChange: (page, pageSize) =>
                        void history.load(
                            pageSize === history.pageSize ? page : 1,
                            pageSize,
                        ),
                }}
            />
            {/* Inside this modal so that it opens on top of it. */}
            <SyncResultModal
                run={selectedRun}
                onClose={() => setSelectedRun(null)}
            />
        </Modal>
    )
}
