import { useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { Input, Space, Table } from 'antd'
import type { TableProps } from 'antd'
import type { ColumnsType, ColumnType } from 'antd/es/table'

const { Search } = Input

interface CustomTableProps<T> extends TableProps<T> {
    searchPlaceholder?: string
    showNo?: boolean
    noColumnTitle?: string
    noColumnWidth?: number
    /** Text the search matches; defaults to every field of the record. */
    searchText?: (record: T) => string
    /** Go back to the first page whenever this value changes. */
    resetPageKey?: unknown
}

function getSearchText(value: unknown): string {
    if (value === null || value === undefined) {
        return ''
    }

    if (typeof value === 'string' || typeof value === 'number') {
        return String(value)
    }

    if (Array.isArray(value)) {
        return value.map(getSearchText).join(' ')
    }

    if (typeof value === 'object') {
        return Object.values(value).map(getSearchText).join(' ')
    }

    return ''
}

function formatEmptyCell(value: unknown): ReactNode {
    if (value === null || value === undefined) {
        return '-'
    }

    if (typeof value === 'string' && value.trim() === '') {
        return '-'
    }

    return value as ReactNode
}

function addEmptyCellFallback<T>(columns: ColumnsType<T>): ColumnsType<T> {
    return columns.map((column) => {
        if ('children' in column && column.children) {
            return {
                ...column,
                children: addEmptyCellFallback(column.children),
            }
        }

        if ('render' in column && column.render) {
            return column
        }

        if (!('dataIndex' in column) || column.dataIndex === undefined) {
            return column
        }

        return {
            ...column,
            render: formatEmptyCell,
        } as ColumnType<T>
    })
}

export default function CustomTable<T extends object>({
    searchPlaceholder = 'ค้นหา...',
    showNo = true,
    noColumnTitle = 'No.',
    noColumnWidth = 70,
    searchText,
    resetPageKey,
    dataSource = [],
    pagination,
    columns = [],
    locale,
    ...props
}: CustomTableProps<T>) {
    const [keyword, setKeyword] = useState('')
    const [currentPage, setCurrentPage] = useState(1)
    const [pageSize, setPageSize] = useState(10)
    const [lastResetPageKey, setLastResetPageKey] = useState(resetPageKey)

    if (resetPageKey !== lastResetPageKey) {
        setLastResetPageKey(resetPageKey)
        setCurrentPage(1)
    }

    const trimmedKeyword = keyword.trim().toLowerCase()

    const filteredData = useMemo(() => {
        if (!trimmedKeyword) {
            return dataSource
        }

        return dataSource.filter((record) =>
            (searchText ? searchText(record) : getSearchText(record))
                .toLowerCase()
                .includes(trimmedKeyword),
        )
    }, [dataSource, searchText, trimmedKeyword])

    // Number rows by their place in the original data, so the number stays
    // the same on every page and while searching.
    const rowNumbers = useMemo(
        () => new Map<T, number>(dataSource.map((record, index) => [record, index + 1])),
        [dataSource],
    )

    const noColumn: ColumnsType<T>[number] = {
        title: noColumnTitle,
        width: noColumnWidth,
        align: 'center',
        render: (_, record) => rowNumbers.get(record) ?? '-',
    }

    const columnsWithFallback = addEmptyCellFallback(columns as ColumnsType<T>)

    const customColumns: ColumnsType<T> = showNo
        ? [noColumn, ...columnsWithFallback]
        : columnsWithFallback

    return (
        <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
            <Search
                placeholder={searchPlaceholder}
                allowClear
                onChange={(e) => {
                    setKeyword(e.target.value)
                    setCurrentPage(1)
                }}
                style={{ maxWidth: 360 }}
            />

            <Table
                {...props}
                columns={customColumns}
                dataSource={filteredData}
                locale={
                    trimmedKeyword && filteredData.length === 0
                        ? { ...locale, emptyText: 'ไม่พบข้อมูลที่ตรงกับคำค้นหา' }
                        : locale
                }
                pagination={
                    pagination === false
                        ? false
                        : {
                              showSizeChanger: true,
                              pageSizeOptions: ['10', '20', '50', '100'],
                              showTotal: (total) =>
                                  `จำนวนรายการทั้งหมด ${total} รายการ`,
                              ...pagination,
                              current: currentPage,
                              pageSize,
                              onChange: (page, size) => {
                                  setCurrentPage(size === pageSize ? page : 1)
                                  setPageSize(size)
                                  pagination?.onChange?.(page, size)
                              },
                          }
                }
            />
        </Space>
    )
}
