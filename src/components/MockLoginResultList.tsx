import { Empty, Flex, Typography } from 'antd'
import type { ReactNode } from 'react'

export interface MockLoginResult {
    key: string
    title: ReactNode
    description: string
    actions: ReactNode
}

interface MockLoginResultListProps {
    results: MockLoginResult[]
    emptyText: string
}

/** The accounts found on a mock login page, each with its login buttons. */
export default function MockLoginResultList({
    results,
    emptyText,
}: MockLoginResultListProps) {
    if (results.length === 0) {
        return (
            <Empty
                image={Empty.PRESENTED_IMAGE_SIMPLE}
                description={emptyText}
            />
        )
    }

    return (
        <ul className="mock-login-results">
            {results.map(({ key, title, description, actions }) => (
                <li key={key}>
                    <div>
                        <div>{title}</div>
                        <Typography.Text type="secondary">
                            {description}
                        </Typography.Text>
                    </div>
                    <Flex wrap justify="end">
                        {actions}
                    </Flex>
                </li>
            ))}
        </ul>
    )
}
