import { Alert, Descriptions, Modal, Space, Typography } from 'antd'
import type { SyncRunRow } from '../../types/SyncData'
import { syncStatusDisplay } from './syncStatus'

interface ResultGroupProps {
    title: string
    type?: 'success' | 'danger'
    lines: string[]
}

function ResultGroup({ title, type, lines }: ResultGroupProps) {
    if (lines.length === 0) return null

    return (
        <div>
            <Typography.Text strong type={type}>
                {title}
            </Typography.Text>
            <ul style={{ margin: '4px 0 0', paddingInlineStart: 20 }}>
                {lines.map((line) => (
                    <li key={line} style={{ overflowWrap: 'anywhere' }}>
                        {line}
                    </li>
                ))}
            </ul>
        </div>
    )
}

interface SyncResultModalProps {
    run: SyncRunRow | null
    onClose: () => void
}

/** What one sync updated, what it did not and why, and what failed. */
export default function SyncResultModal({ run, onClose }: SyncResultModalProps) {
    const result = run?.result

    return (
        <Modal
            open={run !== null}
            title="รายละเอียดผลการ Sync"
            footer={null}
            destroyOnHidden
            onCancel={onClose}
        >
            {run && result && (
                <Space
                    orientation="vertical"
                    size="middle"
                    style={{ width: '100%' }}
                >
                    <Alert
                        showIcon
                        type={syncStatusDisplay[run.status].alertType}
                        title={syncStatusDisplay[run.status].description}
                    />
                    <Descriptions
                        size="small"
                        column={1}
                        items={[
                            {
                                key: 'label',
                                label: 'ประเภทข้อมูล',
                                children: run.label,
                            },
                            {
                                key: 'syncedAt',
                                label: 'วันที่ Sync',
                                children: run.syncedAt ?? '-',
                            },
                            {
                                key: 'syncedBy',
                                label: 'ดำเนินการโดย',
                                children: run.syncedBy || '-',
                            },
                        ]}
                    />
                    {result.notes.map((note) => (
                        <Typography.Text key={note}>{note}</Typography.Text>
                    ))}
                    <ResultGroup
                        title="อัปเดตแล้ว"
                        type="success"
                        lines={result.updated}
                    />
                    <ResultGroup
                        title="ไม่ได้ update"
                        lines={result.not_updated}
                    />
                    <ResultGroup
                        title="ไม่สำเร็จ"
                        type="danger"
                        lines={result.failed}
                    />
                </Space>
            )}
        </Modal>
    )
}
