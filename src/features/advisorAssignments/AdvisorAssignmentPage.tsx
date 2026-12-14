import {
    ArrowLeftOutlined,
    ArrowRightOutlined,
    ClearOutlined,
    DoubleLeftOutlined,
    DoubleRightOutlined,
    SaveOutlined,
} from '@ant-design/icons'
import { Button, Card, Typography } from 'antd'
import { toast, toastApiError } from '../../config/toast'
import RefreshButton from '../../components/custom/RefreshButton'
import { renderRequiredFormMark } from '../../components/custom/RequiredFormMark'
import { useEffect, useMemo, useState } from 'react'
import type { DragEvent } from 'react'
import { updateStudentAdvisors } from '../../services/advisorAssignmentService'
import ConfirmModal from '../../components/custom/ConfirmModal'
import ListOfValueSelect from '../../components/custom/ListOfValueSelect'
import { getApiErrorStatus, getApiFieldErrors } from '../../utils/apiError'
import { logError } from '../../utils/logger'
import {
    filterStudents,
    getAssignmentChanges,
    moveStudentsBetweenLists,
    visibleIds,
    type StudentListSide,
} from './advisorAssignmentUtils'
import AdvisorStudentPanel from './AdvisorStudentPanel'
import {
    useAdvisorAssignmentOptions,
    useAdvisorStudentLists,
} from './useAdvisorAssignmentData'

const { Text } = Typography

interface DragPayload {
    side: StudentListSide
    studentIds: number[]
}

// A save refused for one of these was answered from data another admin changed
// after the lists loaded.
const STALE_LIST_FIELDS = ['assign_student_ids', 'remove_student_ids', 'student_ids']

interface PendingDiscard {
    run: () => void
}

export default function AdvisorAssignmentPage() {
    const [selectedCurriculumId, setSelectedCurriculumId] = useState<
        number | undefined
    >()
    const [selectedStudyPlanId, setSelectedStudyPlanId] = useState<
        number | undefined
    >()
    const [selectedTeacherId, setSelectedTeacherId] = useState<
        string | undefined
    >()
    const [selectedStudentStatusId, setSelectedStudentStatusId] = useState<
        number | undefined
    >()
    const [selectedUnassignedIds, setSelectedUnassignedIds] = useState<
        number[]
    >([])
    const [selectedAssignedIds, setSelectedAssignedIds] = useState<number[]>(
        [],
    )
    const [unassignedSearchText, setUnassignedSearchText] = useState('')
    const [assignedSearchText, setAssignedSearchText] = useState('')
    const [saving, setSaving] = useState(false)
    const [dragPayload, setDragPayload] = useState<DragPayload | null>(null)
    const [pendingDiscard, setPendingDiscard] = useState<PendingDiscard | null>(
        null,
    )

    const options = useAdvisorAssignmentOptions(selectedCurriculumId)

    const studentStatusId = selectedStudentStatusId

    const {
        lists,
        setLists,
        loading: loadingStudents,
        reload: reloadStudents,
    } = useAdvisorStudentLists(
        selectedStudyPlanId,
        selectedTeacherId,
        studentStatusId,
    )
    const unassignedStudents = lists.unassigned
    const assignedStudents = lists.assigned

    const filteredUnassignedStudents = useMemo(
        () => filterStudents(unassignedStudents, unassignedSearchText),
        [unassignedSearchText, unassignedStudents],
    )
    const filteredAssignedStudents = useMemo(
        () => filterStudents(assignedStudents, assignedSearchText),
        [assignedSearchText, assignedStudents],
    )
    const assignmentChanges = useMemo(
        () => getAssignmentChanges(lists),
        [lists],
    )
    const hasAssignmentChanges =
        assignmentChanges.assignStudentIds.length > 0 ||
        assignmentChanges.removeStudentIds.length > 0

    // The buttons act on the rows the search shows, never on hidden ones.
    const visibleSelectedUnassignedIds = useMemo(
        () => visibleIds(selectedUnassignedIds, filteredUnassignedStudents),
        [filteredUnassignedStudents, selectedUnassignedIds],
    )
    const visibleSelectedAssignedIds = useMemo(
        () => visibleIds(selectedAssignedIds, filteredAssignedStudents),
        [filteredAssignedStudents, selectedAssignedIds],
    )

    // Leaving the page drops moves not saved yet; let the browser ask.
    useEffect(() => {
        if (!hasAssignmentChanges) return

        const warn = (event: BeforeUnloadEvent) => event.preventDefault()
        window.addEventListener('beforeunload', warn)

        return () => window.removeEventListener('beforeunload', warn)
    }, [hasAssignmentChanges])

    /** Runs `action` at once, or after the user agrees to drop unsaved moves. */
    const confirmDiscard = (action: () => void) => {
        if (hasAssignmentChanges) {
            setPendingDiscard({ run: action })
        } else {
            action()
        }
    }

    const moveStudents = (
        sourceSide: StudentListSide,
        studentIds: number[],
    ) => {
        if (!selectedTeacherId || studentIds.length === 0) return

        setLists((current) =>
            moveStudentsBetweenLists(current, sourceSide, studentIds),
        )

        if (sourceSide === 'unassigned') {
            setSelectedUnassignedIds([])
        } else {
            setSelectedAssignedIds([])
        }
    }

    const handleDragStart = (
        event: DragEvent<HTMLElement>,
        side: StudentListSide,
        studentId: number,
    ) => {
        const selectedIds =
            side === 'unassigned'
                ? visibleSelectedUnassignedIds
                : visibleSelectedAssignedIds
        const studentIds = selectedIds.includes(studentId)
            ? selectedIds
            : [studentId]
        const payload = { side, studentIds }

        setDragPayload(payload)
        event.dataTransfer.effectAllowed = 'move'
        event.dataTransfer.setData('text/plain', JSON.stringify(payload))
    }

    const handleDrop = (
        event: DragEvent<HTMLDivElement>,
        targetSide: StudentListSide,
    ) => {
        event.preventDefault()

        if (!dragPayload || dragPayload.side === targetSide) return

        moveStudents(dragPayload.side, dragPayload.studentIds)
        setDragPayload(null)
    }

    // The lists reload by themselves when the study plan or teacher changes;
    // only the selections and search boxes need clearing.
    const resetListControls = () => {
        setSelectedUnassignedIds([])
        setSelectedAssignedIds([])
        setUnassignedSearchText('')
        setAssignedSearchText('')
    }

    const changeCurriculum = (curriculumId?: number) => {
        setSelectedCurriculumId(curriculumId)
        setSelectedStudyPlanId(undefined)
        setSelectedTeacherId(undefined)
        resetListControls()
    }

    const handleCurriculumChange = (curriculumId?: number) =>
        confirmDiscard(() => changeCurriculum(curriculumId))

    const handleStudyPlanChange = (studyPlanId?: number) =>
        confirmDiscard(() => {
            setSelectedStudyPlanId(studyPlanId)
            setSelectedTeacherId(undefined)
            resetListControls()
        })

    const handleTeacherChange = (teacherId: string) =>
        confirmDiscard(() => {
            setSelectedTeacherId(teacherId)
            resetListControls()
        })

    const handleStudentStatusChange = (studentStatusId: number) =>
        confirmDiscard(() => {
            setSelectedStudentStatusId(studentStatusId)
            resetListControls()
        })

    const handleClearSearch = () =>
        confirmDiscard(() => {
            changeCurriculum(undefined)
            setSelectedStudentStatusId(undefined)
            setDragPayload(null)
        })

    const handleRefresh = () => confirmDiscard(reloadStudents)

    const handleSave = async () => {
        const teacher = options.teacherOptions.find(
            (option) => option.value === selectedTeacherId,
        )
        if (!teacher) return

        if (
            !selectedStudyPlanId ||
            !selectedTeacherId ||
            !hasAssignmentChanges
        ) return

        if (
            assignmentChanges.currentAssignedIds.length !==
            assignedStudents.length
        ) {
            toast.error('ข้อมูลนิสิตไม่ครบถ้วน ไม่สามารถบันทึกได้')
            return
        }

        try {
            setSaving(true)
            const result = await updateStudentAdvisors(
                selectedStudyPlanId,
                selectedTeacherId,
                teacher.label,
                assignmentChanges.assignStudentIds,
                assignmentChanges.removeStudentIds,
            )

            toast.success(
                `บันทึกสำเร็จ เพิ่ม ${result.assigned_count} คน นำออก ${result.removed_count} คน`,
            )
            setSelectedUnassignedIds([])
            setSelectedAssignedIds([])
            reloadStudents()
        } catch (error) {
            logError('Unable to save student advisors', error)
            toastApiError(error, 'บันทึกอาจารย์ที่ปรึกษาไม่สำเร็จ')

            // Nothing was saved, and the lists no longer match the database:
            // show what it holds now rather than let the user retry blindly.
            const fieldErrors = getApiFieldErrors(error)
            if (
                getApiErrorStatus(error) === 422 &&
                STALE_LIST_FIELDS.some((field) => field in fieldErrors)
            ) {
                setSelectedUnassignedIds([])
                setSelectedAssignedIds([])
                reloadStudents()
                toast.info('โหลดรายชื่อนิสิตล่าสุดแล้ว กรุณาเลือกนิสิตใหม่อีกครั้ง')
            }
        } finally {
            setSaving(false)
        }
    }

    // The lists load only once every search filter is chosen.
    let missingFilter: string | null = null
    if (!selectedCurriculumId) missingFilter = 'กรุณาเลือกหลักสูตร'
    else if (!selectedStudyPlanId) missingFilter = 'กรุณาเลือกแผนการเรียน'
    else if (!selectedTeacherId) missingFilter = 'กรุณาเลือกอาจารย์ที่ปรึกษา'
    else if (!studentStatusId) missingFilter = 'กรุณาเลือกสถานภาพนิสิต'
    const filtersReady = missingFilter === null

    return (
        <div className="student-page advisor-assignment-page">
            <div className="page-title-section">
                <div>
                    <h1>กำหนดอาจารย์ที่ปรึกษา</h1>
                    <p>กำหนดอาจารย์ที่ปรึกษาให้แก่นิสิตตามแผนการเรียน</p>
                </div>
                <RefreshButton
                    loading={loadingStudents}
                    disabled={!filtersReady || saving}
                    onClick={handleRefresh}
                />
            </div>

            <Card className="advisor-search-card" title="ค้นหา">
                <div className="advisor-search-fields">
                    <label className="advisor-curriculum-field">
                        <Text strong>
                            {renderRequiredFormMark('หลักสูตร', { required: true })}
                        </Text>
                        <ListOfValueSelect
                            aria-label="หลักสูตร"
                            aria-required
                            placeholder="เลือกหลักสูตร"
                            options={options.curriculums.map((curriculum) => ({
                                label: curriculum.name_th,
                                value: curriculum.id,
                            }))}
                            value={selectedCurriculumId}
                            loading={options.loadingCurriculums}
                            error={options.curriculumsError}
                            showSearch
                            optionFilterProp="label"
                            onChange={handleCurriculumChange}
                        />
                    </label>
                    <label>
                        <Text strong>
                            {renderRequiredFormMark('แผนการเรียน', { required: true })}
                        </Text>
                        <ListOfValueSelect
                            aria-label="แผนการเรียน"
                            aria-required
                            placeholder={
                                selectedCurriculumId
                                    ? 'เลือกแผนการเรียน'
                                    : 'กรุณาเลือกหลักสูตรก่อน'
                            }
                            options={options.studyPlans.map((studyPlan) => ({
                                label: studyPlan.name_th,
                                value: studyPlan.id,
                            }))}
                            value={selectedStudyPlanId}
                            loading={options.loadingStudyPlans}
                            error={options.studyPlansError}
                            disabled={!selectedCurriculumId}
                            showSearch
                            optionFilterProp="label"
                            onChange={handleStudyPlanChange}
                        />
                    </label>
                    <label>
                        <Text strong>
                            {renderRequiredFormMark('อาจารย์ที่ปรึกษา', { required: true })}
                        </Text>
                        <ListOfValueSelect
                            aria-label="อาจารย์ที่ปรึกษา"
                            aria-required
                            placeholder={
                                selectedCurriculumId
                                    ? 'เลือกอาจารย์ที่ปรึกษา'
                                    : 'กรุณาเลือกหลักสูตรก่อน'
                            }
                            options={options.teacherOptions}
                            value={selectedTeacherId}
                            loading={options.loadingTeachers}
                            error={options.teachersError}
                            disabled={!selectedCurriculumId}
                            showSearch
                            optionFilterProp="label"
                            onChange={handleTeacherChange}
                        />
                    </label>
                    <label>
                        <Text strong>
                            {renderRequiredFormMark('สถานภาพนิสิต', { required: true })}
                        </Text>
                        <ListOfValueSelect
                            aria-label="สถานภาพนิสิต"
                            aria-required
                            placeholder="เลือกสถานภาพนิสิต"
                            options={options.studentStatuses.map((status) => ({
                                label: status.name_th,
                                value: status.id,
                            }))}
                            value={studentStatusId}
                            loading={options.loadingStudentStatuses}
                            error={options.studentStatusesError}
                            showSearch
                            optionFilterProp="label"
                            onChange={handleStudentStatusChange}
                        />
                    </label>
                    <div className="advisor-search-actions">
                        <Button
                            icon={<ClearOutlined />}
                            disabled={
                                !selectedCurriculumId &&
                                !selectedStudyPlanId &&
                                !selectedTeacherId &&
                                unassignedStudents.length === 0 &&
                                assignedStudents.length === 0
                            }
                            onClick={handleClearSearch}
                        >
                            ล้างการค้นหา
                        </Button>
                    </div>
                </div>
            </Card>

            <Card className="advisor-transfer-card">
                <div className="advisor-transfer-layout">
                    <AdvisorStudentPanel
                        title="นิสิตที่ยังไม่มีอาจารย์ที่ปรึกษา"
                        summary={
                            missingFilter ?? `พบ ${unassignedStudents.length} คน`
                        }
                        students={filteredUnassignedStudents}
                        searchText={unassignedSearchText}
                        selectedIds={selectedUnassignedIds}
                        loading={loadingStudents}
                        missingFilter={missingFilter}
                        onSearchTextChange={setUnassignedSearchText}
                        onSelectedIdsChange={setSelectedUnassignedIds}
                        onRowDragStart={(event, studentId) =>
                            handleDragStart(event, 'unassigned', studentId)
                        }
                        onRowDragEnd={() => setDragPayload(null)}
                        onDrop={(event) => handleDrop(event, 'unassigned')}
                    />

                    <div
                        className="advisor-transfer-actions"
                        aria-label="ย้ายรายชื่อนิสิต"
                    >
                        <Button
                            type="primary"
                            icon={<ArrowRightOutlined />}
                            disabled={
                                !filtersReady ||
                                visibleSelectedUnassignedIds.length === 0
                            }
                            onClick={() =>
                                moveStudents(
                                    'unassigned',
                                    visibleSelectedUnassignedIds,
                                )
                            }
                        >
                            เพิ่ม
                        </Button>
                        <Button
                            icon={<DoubleRightOutlined />}
                            disabled={
                                !filtersReady ||
                                filteredUnassignedStudents.length === 0
                            }
                            onClick={() =>
                                moveStudents(
                                    'unassigned',
                                    filteredUnassignedStudents.map(
                                        (student) => student.id,
                                    ),
                                )
                            }
                        >
                            {unassignedSearchText.trim()
                                ? 'เพิ่มทั้งหมดที่ค้นพบ'
                                : 'เพิ่มทั้งหมด'}
                        </Button>
                        <Button
                            icon={<ArrowLeftOutlined />}
                            disabled={
                                !filtersReady ||
                                visibleSelectedAssignedIds.length === 0
                            }
                            onClick={() =>
                                moveStudents(
                                    'assigned',
                                    visibleSelectedAssignedIds,
                                )
                            }
                        >
                            นำออก
                        </Button>
                        <Button
                            icon={<DoubleLeftOutlined />}
                            disabled={
                                !filtersReady ||
                                filteredAssignedStudents.length === 0
                            }
                            onClick={() =>
                                moveStudents(
                                    'assigned',
                                    filteredAssignedStudents.map(
                                        (student) => student.id,
                                    ),
                                )
                            }
                        >
                            {assignedSearchText.trim()
                                ? 'นำออกทั้งหมดที่ค้นพบ'
                                : 'นำออกทั้งหมด'}
                        </Button>
                    </div>

                    <AdvisorStudentPanel
                        title="นิสิตในที่ปรึกษา"
                        summary={
                            missingFilter ?? `พบ ${assignedStudents.length} คน`
                        }
                        students={filteredAssignedStudents}
                        searchText={assignedSearchText}
                        searchDisabled={!filtersReady}
                        selectedIds={selectedAssignedIds}
                        loading={loadingStudents}
                        missingFilter={missingFilter}
                        onSearchTextChange={setAssignedSearchText}
                        onSelectedIdsChange={setSelectedAssignedIds}
                        onRowDragStart={(event, studentId) =>
                            handleDragStart(event, 'assigned', studentId)
                        }
                        onRowDragEnd={() => setDragPayload(null)}
                        onDrop={(event) => handleDrop(event, 'assigned')}
                    />
                </div>

                <div className="advisor-save-actions">
                    <Button
                        type="primary"
                        size="large"
                        icon={<SaveOutlined />}
                        loading={saving}
                        disabled={
                            !filtersReady ||
                            !hasAssignmentChanges ||
                            loadingStudents
                        }
                        onClick={handleSave}
                    >
                        บันทึกการกำหนด
                    </Button>
                </div>
            </Card>

            <ConfirmModal
                open={pendingDiscard !== null}
                title="ยกเลิกการเปลี่ยนแปลงที่ยังไม่บันทึก?"
                okText="ยกเลิกการเปลี่ยนแปลง"
                okButtonProps={{ danger: true }}
                cancelText="กลับไปแก้ไขต่อ"
                onOk={() => {
                    pendingDiscard?.run()
                    setPendingDiscard(null)
                }}
                onCancel={() => setPendingDiscard(null)}
            >
                มีนิสิตที่ย้ายแล้วแต่ยังไม่ได้กด "บันทึกการกำหนด"
                ถ้าทำต่อ การย้ายเหล่านี้จะหายไป
            </ConfirmModal>
        </div>
    )
}
