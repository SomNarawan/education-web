import { useLocation } from 'react-router-dom'

export function useAdvisorStudentLink() {
    const { pathname } = useLocation()
    const studentListPath = pathname === '/department-dashboard' ? '/students/department' : '/students/advisor'

    return (id: number) => ({
        to: `${studentListPath}/detail/${id}`,
        state: { from: pathname },
    })
}
