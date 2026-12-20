export type ListOfValueType =
    | 'titles'
    | 'admission-channels'
    | 'relationships'
    | 'student-statuses'
    | 'student-sub-statuses'
    | 'study-semesters'
    | 'note-types'
    | 'import-types'
    | 'high-schools'
    | 'provinces'
    | 'districts'
    | 'subdistricts'
    | 'curriculum-personnel'
    | 'system-departments'
    | 'system-faculties'
    | 'curriculums'

export interface ListOfValue<T extends string | number = number> {
    id: T
    name_th: string
    name_en: string | null
}
