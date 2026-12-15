import { useAdvisorStudentLink } from './useAdvisorStudentLink'
import { useEffect, useMemo, useState } from 'react'
import { Button, Empty, Modal, Table } from 'antd'
import type { ColumnsType } from 'antd/es/table'
import { Link } from 'react-router-dom'
import type { AdvisorHistory, AdvisorHistoryStudent, AdvisorPrerequisiteSubject, AdvisorSourceStatus, AdvisorSummary } from '../../types/AdvisorSummary'
import { getAdvisorPrerequisites } from '../../services/advisorSummaryService'

type Reason = 'F' | 'W' | 'N'
interface Member {
    student: AdvisorHistoryStudent
    year?: number
    reasons: Set<Reason>
}
interface Course {
    key: string
    code: string
    name: string
    members: Map<number, Member>
    subjects: Map<number, number | null>
}

function collectCourses(summary: AdvisorSummary) {
    const years = new Map<number, number>()
    for (const cohort of summary.by_entry_year) {
        for (const student of cohort.students) years.set(student.id, cohort.entry_year)
    }
    const courses = new Map<string, Course>()
    let missingLists = 0
    for (const student of summary.off_plan_students) {
        if (!student.pending_courses) missingLists++
        for (const item of student.pending_courses ?? []) {
            const code = item.course_code?.trim() ?? ''
            const isGroup = !code || code === '-' || code.toUpperCase() === 'FREE' || /x/i.test(code)
            const name = item.course_name?.trim()
            const groupName = [name, item.course_group, item.course_sub_category, item.course_category]
                .map(label => label?.trim()).find(label => label && label !== '-')
                ?? (code.toUpperCase() === 'FREE' ? 'วิชาเลือกเสรี' : /x/i.test(code) ? `กลุ่มวิชา ${code}` : 'ไม่ระบุชื่อกลุ่มวิชา')
            const key = isGroup ? `group:${groupName}` : code
            const course = courses.get(key) ?? { key, code: isGroup ? '' : code, name: isGroup ? groupName : '', members: new Map<number, Member>(), subjects: new Map() }
            if (!course.name && name && name !== '-') course.name = name
            if (!isGroup && item.subject_id) {
                course.subjects.set(item.subject_id, item.subject_version ?? course.subjects.get(item.subject_id) ?? null)
            }
            const member = course.members.get(student.id) ?? { student, year: years.get(student.id), reasons: new Set<Reason>() }
            // A due course with no failed or withdrawn grade has never been registered: the API lists only failing letters.
            const letters = (item.grade_letter ?? '').toUpperCase().split(',').map(grade => grade.trim())
            const reasons = letters.filter((value): value is Reason => value === 'F' || value === 'W' || value === 'N')
            for (const reason of letters.some(Boolean) ? reasons : ['N' as const]) member.reasons.add(reason)
            course.members.set(student.id, member)
            courses.set(key, course)
        }
    }
    return { courses: [...courses.values()].sort((a, b) => b.members.size - a.members.size || a.key.localeCompare(b.key, 'th')), missingLists }
}

function breakdown(members: Member[]) {
    if (!members.length) return '-'
    const counts = { F: 0, W: 0, N: 0 }
    let unknown = 0
    for (const member of members) {
        for (const reason of member.reasons) counts[reason]++
        if (!member.reasons.size) unknown++
    }
    const labels = Object.entries(counts).filter(([, count]) => count).map(([reason, count]) => `${reason} ${count}`)
    if (unknown) labels.push(`ไม่ระบุ ${unknown}`)
    return labels.join(' + ')
}

function courseLabel(code: string, name?: string | null) {
    return <div className="advisor-backlog-course"><strong>{code}</strong><span>{name?.trim() || 'ไม่ระบุชื่อวิชา'}</span></div>
}

function prerequisiteCell(course: Course, fetched: Map<number, AdvisorPrerequisiteSubject>, status: AdvisorSourceStatus, loading: boolean) {
    if (!course.code) return '-'
    if (status === 'checking') return 'กำลังตรวจสอบ…'
    if (status === 'not_configured') return 'ยังไม่ได้ตั้งค่า CMIS'
    if (status === 'unavailable') return 'เชื่อมต่อ CMIS ไม่ได้'
    if (status !== 'ready') return 'ตรวจสอบ CMIS ไม่สำเร็จ'
    const unverified = 'ยังตรวจไม่ได้ว่าต้องเรียนวิชาไหนก่อน'
    const versions = [...course.subjects].map(([id, version]) => {
        const candidate = fetched.get(id)
        const match = candidate?.course_code === course.code && (version == null || candidate.subject_version === Number(version))
            ? candidate : undefined
        return { id, version: version ?? match?.subject_version, groups: match?.prerequisites }
    })
    if (!versions.length) return unverified

    return versions.map(({ id, version, groups }) => <div className="advisor-backlog-prerequisites" key={id}>
        {versions.length > 1 && version != null && <small>ฉบับ {version}</small>}
        {groups?.length ? groups.map((group, index) => <div key={group.group_no}>
            {index > 0 && <small className="advisor-backlog-connector">หรือ</small>}
            {group.conditions.map((item, conditionIndex) => <div key={`${item.course_code}-${conditionIndex}`}>
                {conditionIndex > 0 && <small className="advisor-backlog-connector">และ</small>}
                {courseLabel(item.course_code, item.course_name)}
            </div>)}
        </div>) : groups ? '-' : loading ? 'กำลังโหลด…' : unverified}
    </div>)
}

export default function CourseBacklog({ summary, history, cmisStatus }: { summary: AdvisorSummary; history: AdvisorHistory | null; cmisStatus: AdvisorSourceStatus }) {
    const studentLink = useAdvisorStudentLink()
    const [selected, setSelected] = useState<string | null>(null)
    const { courses, missingLists } = useMemo(() => collectCourses(summary), [summary])
    const [lookup, setLookup] = useState<{
        requested: number[]
        subjects: AdvisorPrerequisiteSubject[]
        failed: boolean
    } | null>(null)
    const [retryLookup, setRetryLookup] = useState(0)
    const subjectIds = useMemo(() => [...new Set(courses.flatMap(course => [...course.subjects.keys()]))], [courses])

    useEffect(() => {
        if (cmisStatus !== 'ready' || !subjectIds.length) return
        const controller = new AbortController()
        const requests = []
        for (let offset = 0; offset < subjectIds.length; offset += 100) {
            requests.push(getAdvisorPrerequisites(subjectIds.slice(offset, offset + 100), controller.signal))
        }
        void Promise.allSettled(requests).then(results => {
            if (controller.signal.aborted) return
            setLookup({
                requested: subjectIds,
                subjects: results.flatMap(result => result.status === 'fulfilled' ? result.value : []),
                failed: results.some(result => result.status === 'rejected'),
            })
        })
        return () => controller.abort()
    }, [cmisStatus, subjectIds, retryLookup])

    const loadingPrerequisites = subjectIds.length > 0 && lookup?.requested !== subjectIds
    const prereqsById = useMemo(() => new Map(lookup?.subjects.map(subject => [subject.subject_id, subject])), [lookup])
    const latestYear = Math.max(0, ...(history?.academic_terms ?? []).map(term => term.academic_year),
        ...summary.off_plan_students.map(student => student.latest_grade_term?.academic_year ?? 0))
    const hasUnplaced = courses.some(course => [...course.members.values()].some(member => !member.year || member.year > latestYear))
    const cohortColumn = (title: string, contains: (year?: number) => boolean, width = 96): ColumnsType<Course>[number] => ({
        title, key: title, width, align: 'center', render: (_, course) => breakdown([...course.members.values()].filter(member => contains(member.year))),
    })
    const columns: ColumnsType<Course> = [
        { title: 'รายวิชา / กลุ่มวิชา', key: 'course', width: 320, render: (_, course) => course.code
            ? courseLabel(course.code, course.name) : <strong>{course.name}</strong> },
        { title: 'วิชาที่ต้องเรียนก่อน', key: 'prerequisites', width: 260, render: (_, course) => prerequisiteCell(course, prereqsById, cmisStatus, loadingPrerequisites) },
        ...(latestYear > 0 ? Array.from({ length: 4 }, (_, offset) => {
            const year = latestYear - offset
            return cohortColumn(`ปี ${offset + 1} (รุ่น ${String(year + 543).slice(-2)})`, value => value === year)
        }) : []),
        ...(latestYear > 0 ? [cohortColumn('ปี 4+', value => !!value && value < latestYear - 3)] : []),
        ...(hasUnplaced ? [cohortColumn('ยังจัดรุ่นไม่ได้', value => !value || value > latestYear, 128)] : []),
        { title: 'รวม F / W / N', key: 'reasons', width: 148, align: 'center', render: (_, course) => breakdown([...course.members.values()]) },
        { title: 'รวม (คน)', key: 'people', align: 'right', width: 88, render: (_, course) =>
            <Button type="link" aria-label={`ดูรายชื่อนิสิตตกค้าง ${course.code || course.name}`} onClick={() => setSelected(course.key)}>{course.members.size} คน</Button> },
    ]
    const tableWidth = columns.reduce((total, column) => total + Number(column.width ?? 0), 0)
    const detail = courses.find(course => course.key === selected)
    return <>
        {latestYear > 0 && <p>ข้อมูลถึงปีการศึกษา {latestYear + 543} · 4+ คือรุ่น {latestYear + 539} และก่อนหน้า</p>}
        <Table<Course> className="advisor-backlog-table" rowKey="key" columns={columns} dataSource={courses}
            size="small" tableLayout="fixed" scroll={{ x: tableWidth }}
            pagination={{ pageSize: 10, hideOnSinglePage: true, showSizeChanger: false }}
            locale={{ emptyText: <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={summary.blocks.plan_status.available ? 'ไม่พบรายวิชาหรือกลุ่มวิชาที่ยังค้าง' : 'ยังไม่มีข้อมูลเพียงพอสำหรับตรวจวิชาค้าง'} /> }} />
        {cmisStatus === 'ready' && lookup?.requested === subjectIds && lookup.failed && <p className="advisor-footnote">
            โหลดวิชาที่ต้องเรียนก่อนบางรายการไม่สำเร็จ <Button type="link" size="small" onClick={() => { setLookup(null); setRetryLookup(value => value + 1) }}>ลองใหม่</Button>
        </p>}
        <p className="advisor-footnote">F = สอบไม่ผ่าน · W = ถอนรายวิชา · N = ยังไม่เคยลงทะเบียน · ไม่ระบุ = ข้อมูลยังแยก F, W หรือ N ไม่ได้<br />
            ในแต่ละวิชา นิสิตหนึ่งคนอาจมีทั้ง F และ W แต่ยอดรวมจะนับคนละครั้ง กดจำนวนคนเพื่อดูรายชื่อ</p>
        {missingLists > 0 && <p className="advisor-footnote">ยังไม่มีรายละเอียดวิชาค้างของนิสิต {missingLists} คน</p>}
        {!!summary.unit_review_students?.length && <details className="advisor-course-history">
            <summary>ยังประเมินไม่ได้ ({summary.unit_review_students.length} คน)</summary>
            <p className="advisor-footnote">ข้อมูลหน่วยหรือจำนวนที่ใช้เทียบแผนยังไม่เพียงพอ รายการเหล่านี้แยกไว้จากยอดวิชาค้าง</p>
            <ul>{summary.unit_review_students.map(student => <li key={student.id}>
                <Link {...studentLink(student.id)}>{student.full_name_th || student.student_code}</Link>
                {' · '}{student.unassessed_courses?.map(course => course.course_name || course.course_code || 'ไม่ระบุชื่อวิชา').join(', ')}
            </li>)}</ul>
        </details>}
        <Modal open={!!detail} title={detail ? `นิสิตตกค้าง · ${[detail.code, detail.name].filter(Boolean).join(' ')}` : ''} onCancel={() => setSelected(null)} footer={null} width={720}>
            <Table<Member> rowKey={member => member.student.id} size="small" dataSource={detail ? [...detail.members.values()] : []}
                pagination={{ pageSize: 8, hideOnSinglePage: true }} columns={[
                    { title: 'นิสิต', render: (_, member) => <Link {...studentLink(member.student.id)}>{member.student.full_name_th} ({member.student.student_code})</Link> },
                    { title: 'ปีที่เข้าศึกษา', render: (_, member) => member.year ? member.year + 543 : '-' },
                    { title: 'สถานะ', render: (_, member) => [...member.reasons].join(' + ') || 'ยังระบุไม่ได้' },
                ]} />
        </Modal>
    </>
}
