import type { HighSchool } from '../../types/MasterData'

export interface HighSchoolFormValues {
    school_name: string
    province_id?: number
    district_id?: number
    subdistrict_id: number
    latitude: number
    longitude: number
}

export interface HighSchoolEditState {
    mode: 'create' | 'edit'
    school?: HighSchool
}
