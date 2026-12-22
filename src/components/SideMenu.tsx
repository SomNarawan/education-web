import React, { useState } from 'react'
import {
    BarChartOutlined,
    BankOutlined,
    CalendarOutlined,
    CalculatorOutlined,
    DatabaseOutlined,
    FileExcelOutlined,
    FileTextOutlined,
    HomeOutlined,
    IdcardOutlined,
    LoginOutlined,
    SolutionOutlined,
    SyncOutlined,
    TeamOutlined,
    UserOutlined,
    UserSwitchOutlined,
} from '@ant-design/icons'
import { Menu, Tooltip } from 'antd'
import type { MenuProps } from 'antd'
import { useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import type { AppRole } from '../types/Auth'
import { appMode, canViewDepartmentDashboard } from '../config/appMode'
import { appCommit, appVersion } from '../config/appVersion'

interface SideMenuProps {
    collapsed: boolean
}

interface LocationState {
    from?: string
}

type AppMenuItem = {
    key: string
    icon?: React.ReactNode
    label: string
    allowedRoles: AppRole[]
    children?: AppMenuItem[]
}

export default function SideMenu({ collapsed }: SideMenuProps) {
    const navigate = useNavigate()
    const location = useLocation()
    const { currentRole, user } = useAuth()
    const activeRole: AppRole | null =
        appMode === 'student' ? 'student' : currentRole
    const [openKeys, setOpenKeys] = useState<string[]>([])

    const state = location.state as LocationState | null

    const selectedKey = location.pathname.includes('/detail/')
        ? state?.from ?? '/students/advisor'
        : // A page inside a main status keeps that menu item selected.
          location.pathname.replace(/\/\d+\/sub-statuses$/, '')
    const activeParentKey = location.pathname.startsWith('/master-data')
        ? '/master-data'
        : location.pathname.startsWith('/central-data')
          ? '/central-data'
          : null
    const activeOpenKeys = activeParentKey
        ? Array.from(new Set([...openKeys, activeParentKey]))
        : openKeys

    const departmentMenuItems: AppMenuItem[] = canViewDepartmentDashboard(user)
        ? [{
            key: '/department-dashboard',
            icon: <BankOutlined />,
            label: 'ภาพรวมภาควิชา',
            allowedRoles: ['teacher'],
        }]
        : []

    const menuItems: AppMenuItem[] = [
        {
            key: '/student/home',
            icon: <HomeOutlined />,
            label: 'หน้าหลัก',
            allowedRoles: ['student'],
        },
        {
            key: '/student/profile',
            icon: <UserOutlined />,
            label: 'ข้อมูลส่วนตัว',
            allowedRoles: ['student'],
        },
        {
            key: '/student/grades',
            icon: <BarChartOutlined />,
            label: 'ผลการเรียน',
            allowedRoles: ['student'],
        },
        {
            key: '/student/grade-calculator',
            icon: <CalculatorOutlined />,
            label: 'คำนวณผลการเรียน',
            allowedRoles: ['student'],
        },
        {
            key: '/advisor-dashboard',
            icon: <BarChartOutlined />,
            label: 'ภาพรวมนิสิตในที่ปรึกษา',
            allowedRoles: ['teacher'],
        },
        ...departmentMenuItems,
        {
            key: '/students/advisor',
            icon: <TeamOutlined />,
            label: 'รายชื่อนิสิตในที่ปรึกษา',
            allowedRoles: ['teacher'],
        },
        {
            key: '/students/department',
            icon: <TeamOutlined />,
            label: 'รายชื่อนิสิตภาควิชา',
            allowedRoles: ['teacher', 'admin'],
        },
        {
            key: '/students/faculty',
            icon: <TeamOutlined />,
            label: 'รายชื่อนิสิตในคณะ',
            allowedRoles: ['teacher', 'admin'],
        },
        {
            key: '/advisor-assignments',
            icon: <SolutionOutlined />,
            label: 'กำหนดอาจารย์ที่ปรึกษา',
            allowedRoles: ['admin'],
        },
        {
            key: '/grade-calculator',
            icon: <CalculatorOutlined />,
            label: 'คำนวณผลการเรียน',
            allowedRoles: ['teacher', 'admin'],
        },
        {
            key: '/student-imports',
            icon: <FileExcelOutlined />,
            label: 'นำเข้านิสิต',
            allowedRoles: ['admin'],
        },
        {
            key: '/grade-imports',
            icon: <FileExcelOutlined />,
            label: 'นำเข้าเกรด',
            allowedRoles: ['admin'],
        },
        {
            key: '/sync',
            icon: <SyncOutlined />,
            label: 'ซิงค์ข้อมูล',
            allowedRoles: ['admin'],
        },
        {
            key: '/student-academic-period-sync',
            icon: <CalendarOutlined />,
            label: 'ซิงค์ชั้นปีและภาคการศึกษานิสิต',
            allowedRoles: ['admin'],
        },
        {
            key: '/central-data',
            icon: <DatabaseOutlined />,
            label: 'ข้อมูลจากระบบกลาง',
            allowedRoles: ['admin'],
            children: [
                {
                    key: '/central-data/faculty',
                    icon: <BankOutlined />,
                    label: 'คณะ',
                    allowedRoles: ['admin'],
                },
                {
                    key: '/central-data/department',
                    icon: <TeamOutlined />,
                    label: 'ภาควิชา',
                    allowedRoles: ['admin'],
                },
                {
                    key: '/central-data/academic-calendar',
                    icon: <CalendarOutlined />,
                    label: 'ปฏิทินการศึกษา',
                    allowedRoles: ['admin'],
                },
            ],
        },
        {
            key: '/master-data',
            icon: <TeamOutlined />,
            label: 'จัดการข้อมูลพื้นฐาน',
            allowedRoles: ['admin'],
            children: [
                {
                    key: '/master-data/high-schools',
                    icon: <BankOutlined />,
                    label: 'โรงเรียนมัธยมปลาย',
                    allowedRoles: ['admin'],
                },
                {
                    key: '/master-data/titles',
                    icon: <IdcardOutlined />,
                    label: 'คำนำหน้าชื่อ',
                    allowedRoles: ['admin'],
                },
                {
                    key: '/master-data/student-statuses',
                    icon: <UserSwitchOutlined />,
                    label: 'สถานภาพนิสิต',
                    allowedRoles: ['admin'],
                },
                {
                    key: '/master-data/admission-channels',
                    icon: <LoginOutlined />,
                    label: 'ช่องทางการรับเข้า',
                    allowedRoles: ['admin'],
                },
                {
                    key: '/master-data/relationships',
                    icon: <TeamOutlined />,
                    label: 'ความสัมพันธ์ผู้ปกครอง',
                    allowedRoles: ['admin'],
                },
                {
                    key: '/master-data/note-types',
                    icon: <FileTextOutlined />,
                    label: 'ประเภท Note',
                    allowedRoles: ['admin'],
                },
            ],
        },
    ]

    const items: MenuProps['items'] = menuItems
        .filter((item) => {
            if (!activeRole) return false
            return item.allowedRoles.includes(activeRole)
        })
        .map(({ key, icon, label, children }) => ({
            key,
            icon,
            label,
            children: children
                ?.filter(
                    (item) =>
                        activeRole !== null &&
                        item.allowedRoles.includes(activeRole),
                )
                .map((item) => ({
                    key: item.key,
                    icon: item.icon,
                    label: item.label,
                })),
        }))

    return (
        <>
            <div className="sidebar-logo">
                <DatabaseOutlined />
                {!collapsed && <span>ฐานข้อมูลนิสิต</span>}
            </div>

            <Menu
                theme="dark"
                mode="inline"
                selectedKeys={[selectedKey]}
                openKeys={activeOpenKeys}
                onOpenChange={setOpenKeys}
                onClick={({ key }) => navigate(key)}
                items={items}
            />

            {!collapsed && (
                <div className="sidebar-version">
                    <Tooltip title={appCommit && `commit ${appCommit}`}>
                        <span>v{appVersion}</span>
                    </Tooltip>
                </div>
            )}
        </>
    )
}
