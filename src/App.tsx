import { Suspense, lazy } from 'react'
import type { ReactElement } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { Spin } from 'antd'
import MainLayout from './layouts/MainLayout'
import CloseDialogsOnNavigate from './components/CloseDialogsOnNavigate'
import RoleRedirect from './components/RoleRedirect'
import StudentAuthenticatedRoute from './components/StudentAuthenticatedRoute'
import StudentRouteGuard from './features/students/StudentRouteGuard'
import ProtectedRoute from './components/ProtectedRoute'
import { appMode, type AppMode } from './config/appMode'
import { authProvider } from './config/auth'

const StudentList = lazy(
    () => import('./features/students/list/StudentListPage'),
)
const StudentDetail = lazy(
    () => import('./features/students/detail/StudentDetailPage'),
)
const AuthCallback = lazy(() => import('./pages/AuthCallback'))
const MockLogin = lazy(() => import('./pages/MockLogin'))
const PortalLogin = lazy(() => import('./pages/PortalLogin'))
const SyncData = lazy(() => import('./features/sync/SyncDataPage'))
const AcademicCalendar = lazy(
    () => import('./features/academicCalendar/AcademicCalendarPage'),
)
const AdvisorDashboard = lazy(
    () => import('./features/advisorDashboard/AdvisorDashboardPage'),
)
const DepartmentDashboard = lazy(
    () => import('./features/advisorDashboard/AdvisorDashboardPage').then(({ DepartmentDashboardPage }) => ({ default: DepartmentDashboardPage })),
)
const StudentAcademicPeriodSync = lazy(
    () => import('./features/academicPeriod/AcademicPeriodChangePage'),
)
const SystemMasterDataDetail = lazy(
    () => import('./features/masterData/SystemMasterDataDetailPage'),
)
const StudentImport = lazy(() => import('./features/students/import/StudentImportPage'))
const GradeImport = lazy(() => import('./features/gradeImport/GradeImportPage'))
const AdvisorAssignment = lazy(
    () => import('./features/advisorAssignments/AdvisorAssignmentPage'),
)
const MasterDataManagement = lazy(
    () => import('./features/masterData/MasterDataManagementPage'),
)
const StudentSubStatuses = lazy(
    () => import('./features/masterData/StudentSubStatusPage'),
)
const HighSchoolManagement = lazy(
    () => import('./features/masterData/HighSchoolManagementPage'),
)
const GradeCalculator = lazy(
    () => import('./features/gradeCalculator/GradeCalculatorPage'),
)
const StudentHomePage = lazy(() => import('./pages/student/StudentHomePage'))
const StudentProfilePage = lazy(
    () => import('./pages/student/StudentProfilePage'),
)
const StudentGradesPage = lazy(
    () => import('./pages/student/StudentGradesPage'),
)
const StudentMockLoginPage = lazy(
    () => import('./pages/student/StudentMockLoginPage'),
)

function normalizeBasePath(value?: string): string | undefined {
    if (!value) return undefined

    const trimmed = value.trim()

    if (!trimmed) return undefined

    const withLeadingSlash = trimmed.startsWith('/')
        ? trimmed
        : `/${trimmed}`

    return withLeadingSlash.replace(/\/+$/, '') || undefined
}

const basename = normalizeBasePath(import.meta.env.VITE_BASE_PATH)

function PageLoading() {
    return (
        <div className="page-loading">
            <Spin size="large" />
        </div>
    )
}

interface AppModeRouteProps {
    mode: AppMode
    children: ReactElement
}

function AppModeRoute({ mode, children }: AppModeRouteProps) {
    return appMode === mode ? children : <Navigate to="/" replace />
}

interface MockAuthRouteProps {
    children: ReactElement
}

// Entry points that take a ready-made token: closed when staff sign in
// through the portal.
function MockAuthRoute({ children }: MockAuthRouteProps) {
    return authProvider === 'mock' ? children : <Navigate to="/" replace />
}

export default function App() {
    return (
        <BrowserRouter basename={basename}>
            <CloseDialogsOnNavigate />
            <Suspense fallback={<PageLoading />}>
                <Routes>
                    {/* Outside MainLayout/ProtectedRoute: their redirect to /
                        would drop the tokens in the query string. */}
                    <Route
                        path="/auth/portal/:role"
                        element={
                            <AppModeRoute mode="staff">
                                <PortalLogin />
                            </AppModeRoute>
                        }
                    />
                    <Route
                        path="/auth/callback"
                        element={
                            <MockAuthRoute>
                                <AuthCallback />
                            </MockAuthRoute>
                        }
                    />
                    <Route
                        path="/mock-login"
                        element={
                            <AppModeRoute mode="staff">
                                <MockAuthRoute>
                                    <MockLogin />
                                </MockAuthRoute>
                            </AppModeRoute>
                        }
                    />
                    <Route
                        path="/student/mock-login"
                        element={
                            <AppModeRoute mode="student">
                                <StudentMockLoginPage />
                            </AppModeRoute>
                        }
                    />

                    <Route path="/" element={<MainLayout />}>
                        <Route index element={<RoleRedirect />} />

                        <Route
                            path="student/home"
                            element={
                                <StudentAuthenticatedRoute>
                                    <StudentHomePage />
                                </StudentAuthenticatedRoute>
                            }
                        />

                        <Route
                            path="student/profile"
                            element={
                                <StudentAuthenticatedRoute>
                                    <StudentProfilePage />
                                </StudentAuthenticatedRoute>
                            }
                        />

                        <Route
                            path="student/grades"
                            element={
                                <StudentAuthenticatedRoute>
                                    <StudentGradesPage />
                                </StudentAuthenticatedRoute>
                            }
                        />

                        <Route
                            path="student/grade-calculator"
                            element={
                                <StudentAuthenticatedRoute>
                                    <GradeCalculator />
                                </StudentAuthenticatedRoute>
                            }
                        />

                        <Route
                            path="students/:studentGroup"
                            element={
                                <StudentRouteGuard>
                                    <StudentList />
                                </StudentRouteGuard>
                            }
                        />

                        <Route
                            path="students/:studentGroup/:studentStatus"
                            element={
                                <StudentRouteGuard>
                                    <StudentList />
                                </StudentRouteGuard>
                            }
                        />

                        <Route
                            path="students/:studentGroup/detail/:id"
                            element={
                                <StudentRouteGuard>
                                    <StudentDetail />
                                </StudentRouteGuard>
                            }
                        />

                        <Route
                            path="advisor-dashboard"
                            element={
                                <ProtectedRoute allowedRoles={['teacher']}>
                                    <AdvisorDashboard />
                                </ProtectedRoute>
                            }
                        />

                        <Route
                            path="department-dashboard"
                            element={
                                <ProtectedRoute allowedRoles={['teacher']}>
                                    <DepartmentDashboard />
                                </ProtectedRoute>
                            }
                        />

                        <Route
                            path="advisor-assignments"
                            element={
                                <ProtectedRoute allowedRoles={['admin']}>
                                    <AdvisorAssignment />
                                </ProtectedRoute>
                            }
                        />

                        <Route
                            path="student-imports"
                            element={
                                <ProtectedRoute allowedRoles={['admin']}>
                                    <StudentImport />
                                </ProtectedRoute>
                            }
                        />

                        <Route
                            path="grade-imports"
                            element={
                                <ProtectedRoute allowedRoles={['admin']}>
                                    <GradeImport />
                                </ProtectedRoute>
                            }
                        />

                        <Route
                            path="sync"
                            element={
                                <ProtectedRoute allowedRoles={['admin']}>
                                    <SyncData />
                                </ProtectedRoute>
                            }
                        />

                        <Route
                            path="central-data/academic-calendar"
                            element={
                                <ProtectedRoute allowedRoles={['admin']}>
                                    <AcademicCalendar />
                                </ProtectedRoute>
                            }
                        />

                        <Route
                            path="academic-calendar"
                            element={
                                <Navigate
                                    to="/central-data/academic-calendar"
                                    replace
                                />
                            }
                        />

                        <Route
                            path="student-academic-period-sync"
                            element={
                                <ProtectedRoute allowedRoles={['admin']}>
                                    <StudentAcademicPeriodSync />
                                </ProtectedRoute>
                            }
                        />

                        <Route
                            path="academic-period-change"
                            element={
                                <Navigate
                                    to="/student-academic-period-sync"
                                    replace
                                />
                            }
                        />

                        <Route
                            path="sync/details/:dataType"
                            element={
                                <ProtectedRoute allowedRoles={['admin']}>
                                    <SystemMasterDataDetail />
                                </ProtectedRoute>
                            }
                        />

                        <Route
                            path="master-data/system/:dataType"
                            element={
                                <ProtectedRoute allowedRoles={['admin']}>
                                    <SystemMasterDataDetail />
                                </ProtectedRoute>
                            }
                        />

                        <Route
                            path="central-data/:dataType"
                            element={
                                <ProtectedRoute allowedRoles={['admin']}>
                                    <SystemMasterDataDetail />
                                </ProtectedRoute>
                            }
                        />

                        <Route
                            path="grade-calculator"
                            element={
                                <ProtectedRoute
                                    allowedRoles={['teacher', 'admin']}
                                >
                                    <GradeCalculator />
                                </ProtectedRoute>
                            }
                        />

                        <Route
                            path="master-data/high-schools"
                            element={
                                <ProtectedRoute allowedRoles={['admin']}>
                                    <HighSchoolManagement />
                                </ProtectedRoute>
                            }
                        />

                        <Route
                            path="master-data/student-statuses/:statusId/sub-statuses"
                            element={
                                <ProtectedRoute allowedRoles={['admin']}>
                                    <StudentSubStatuses />
                                </ProtectedRoute>
                            }
                        />

                        <Route
                            path="master-data/:masterDataType"
                            element={
                                <ProtectedRoute allowedRoles={['admin']}>
                                    <MasterDataManagement />
                                </ProtectedRoute>
                            }
                        />
                    </Route>

                    {/* Unknown URL: back to the home page of the role. */}
                    <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
            </Suspense>
        </BrowserRouter>
    )
}
