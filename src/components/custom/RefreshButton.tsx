import { ReloadOutlined } from '@ant-design/icons'
import { Button } from 'antd'
import type { ButtonProps } from 'antd'

interface RefreshButtonProps {
    /** Reloads the page's data; also the way to retry after a failed load. */
    onClick: () => void
    loading?: boolean
    disabled?: boolean
    size?: ButtonProps['size']
}

/** The refresh button every page that shows server data puts in its header. */
export default function RefreshButton({
    onClick,
    loading = false,
    disabled = false,
    size,
}: RefreshButtonProps) {
    return (
        <Button
            icon={<ReloadOutlined />}
            loading={loading}
            disabled={disabled}
            size={size}
            onClick={onClick}
        >
            รีเฟรช
        </Button>
    )
}
