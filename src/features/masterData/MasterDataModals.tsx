import {
    Button,
    Descriptions,
    Form,
    Input,
    Modal,
    Tag,
    type FormInstance,
} from 'antd'
import type { ManagedMasterDataRecord } from '../../types/MasterData'
import { formatThaiDateTime } from '../../utils/dateFormat'
import { thaiPhrase } from '../../utils/thaiText'
import type { MasterDataDefinition } from './masterDataConfig'
import type { MasterDataFormValues } from './masterDataRecord'

interface MasterDataDetailModalProps {
    definition: MasterDataDefinition
    record: ManagedMasterDataRecord | null
    onClose: () => void
}

export function MasterDataDetailModal({
    definition,
    record,
    onClose,
}: MasterDataDetailModalProps) {
    return (
        <Modal
            title={`รายละเอียด${definition.itemLabel}`}
            open={Boolean(record)}
            width={680}
            footer={<Button onClick={onClose}>ปิด</Button>}
            onCancel={onClose}
        >
            {record && (
                <Descriptions
                    bordered
                    size="small"
                    column={1}
                    items={[
                        ...definition.fields.map((field) => ({
                            key: field.key,
                            label: field.label,
                            children: record[field.key] || '-',
                        })),
                        {
                            key: 'created_by',
                            label: 'สร้างโดย',
                            children: record.created_by || '-',
                        },
                        {
                            key: 'created_at',
                            label: 'วันเวลาสร้าง',
                            children: formatThaiDateTime(record.created_at),
                        },
                        {
                            key: 'updated_by',
                            label: 'แก้ไขโดย',
                            children: record.updated_by || '-',
                        },
                        {
                            key: 'updated_at',
                            label: 'วันที่แก้ไข',
                            children: formatThaiDateTime(record.updated_at),
                        },
                        {
                            key: 'status',
                            label: 'สถานะ',
                            children: (
                                <Tag
                                    color={
                                        record.status === 'active'
                                            ? 'success'
                                            : undefined
                                    }
                                >
                                    {record.status === 'active'
                                        ? 'ใช้งาน'
                                        : 'ไม่ใช้งาน'}
                                </Tag>
                            ),
                        },
                    ]}
                />
            )}
        </Modal>
    )
}

interface MasterDataFormModalProps {
    definition: MasterDataDefinition
    form: FormInstance<MasterDataFormValues>
    mode: 'create' | 'edit' | null
    saving: boolean
    onSubmit: (values: MasterDataFormValues) => void
    onCancel: () => void
}

export function MasterDataFormModal({
    definition,
    form,
    mode,
    saving,
    onSubmit,
    onCancel,
}: MasterDataFormModalProps) {
    return (
        <Modal
            title={
                mode === 'edit'
                    ? `แก้ไข${definition.itemLabel}`
                    : `เพิ่ม${definition.itemLabel}`
            }
            open={mode !== null}
            okText="บันทึก"
            cancelText="ยกเลิก"
            confirmLoading={saving}
            mask={{ closable: !saving }}
            closable={!saving}
            onOk={() => form.submit()}
            onCancel={onCancel}
            afterClose={() => form.resetFields()}
            // Kept mounted so the page can fill and reset the form before
            // it opens.
            forceRender
        >
            <Form<MasterDataFormValues>
                form={form}
                layout="vertical"
                onFinish={onSubmit}
            >
                {definition.fields.map((field) => (
                    <Form.Item
                        key={field.key}
                        name={field.key}
                        label={field.label}
                        rules={[
                            {
                                required: true,
                                whitespace: true,
                                message: `กรุณากรอก${field.label}`,
                            },
                            {
                                max: field.maxLength,
                                message: thaiPhrase(
                                    field.label,
                                    `ต้องไม่เกิน ${field.maxLength} ตัวอักษร`,
                                ),
                            },
                        ]}
                    >
                        <Input
                            placeholder={field.placeholder}
                            maxLength={field.maxLength}
                            disabled={saving}
                        />
                    </Form.Item>
                ))}
            </Form>
        </Modal>
    )
}
