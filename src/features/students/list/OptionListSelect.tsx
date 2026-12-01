import { useMemo } from 'react'
import ListOfValueSelect from '../../../components/custom/ListOfValueSelect'
import type { ListOfValue } from '../../../types/ListOfValue'
import { toListOfValueOptions } from '../../../utils/listOfValue'

export interface OptionListState<T extends string | number> {
    options: ListOfValue<T>[]
    loading: boolean
    error: string | null
}

interface OptionListSelectProps<T extends string | number> {
    list: OptionListState<T>
    placeholder: string
    disabled?: boolean
    /** The shared create-form options, when this list starts from them. */
    base?: { loading: boolean; error: string | null }
    value?: T
    onChange?: (value?: T) => void
}

/** A searchable, clearable select over one of the student form's option lists. */
export default function OptionListSelect<T extends string | number>({
    list,
    placeholder,
    disabled,
    base,
    value,
    onChange,
}: OptionListSelectProps<T>) {
    const options = useMemo(
        () => toListOfValueOptions(list.options),
        [list.options],
    )
    const hasError = Boolean(base?.error ?? list.error)

    return (
        <ListOfValueSelect<T>
            allowClear
            showSearch
            optionFilterProp="label"
            loading={(base?.loading ?? false) || list.loading}
            status={hasError ? 'error' : undefined}
            disabled={disabled}
            placeholder={placeholder}
            options={options}
            value={value}
            onChange={onChange}
        />
    )
}
