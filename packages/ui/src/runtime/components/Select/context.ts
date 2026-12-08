import type { FunctionalComponent, VNode } from 'vue'

import type { IconName } from '#brickflow-ui'

export interface SelectClasses {
  empty: string
  list: string
  loading: string
  loadingIcon: string
  option: string
  optionActive: string
  optionCheck: string
  optionDisabled: string
  options: string
  optionSelected: string
  searchField: string
  searchIcon: string
  searchInput: string
  sheet: string
  sheetClose: string
  sheetHeader: string
  sheetSearch: string
  sheetTitle: string
}

/**
 * Shared state for the dropdown list and the bottom sheet.
 *
 * The sheet is rendered by the dialog host, which copies props only once,
 * so the select passes this reactive object instead of separate props.
 */
export interface SelectContext {
  activeId?: string
  autofocusSearch: boolean
  classes: SelectClasses
  close: () => void
  closeLabel?: string
  emptyText?: string
  icons: {
    check: IconName
    close: IconName
    loading: IconName
    search: IconName
  }
  items: SelectItem[]
  listboxId: string
  loading: boolean
  mode: SelectMode
  onKeydown: (event: KeyboardEvent) => void
  query: string
  searchInList: boolean
  searchPlaceholder?: string
  select: (item: SelectItem) => void
  setActive: (index: number) => void
  setQuery: (query: string) => void
  showCheck: boolean
  slot: (name: string) => SelectSlotRender | undefined
  title?: string
}

export interface SelectItem {
  active: boolean
  disabled: boolean
  id: string
  index: number
  label: string
  option: Record<string, unknown>
  selected: boolean
  value: SelectValue
}

export type SelectMode = 'dropdown' | 'sheet'

export type SelectSlotRender = (scope: Record<string, unknown>) => undefined | VNode[]

export type SelectValue = number | string

/** Renders a slot of the select from inside the list or the sheet. */
export const SelectSlot: FunctionalComponent<{ render: SelectSlotRender; scope?: Record<string, unknown> }> = (
  props,
) => props.render(props.scope ?? {})

SelectSlot.props = ['render', 'scope']
