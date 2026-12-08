<script lang="ts">
  import type { IconName } from '#brickflow-ui'

  import { type ScreenKey, useScreen } from '../../composables/useScreen'

  const UI_CONFIG = defineUiConfig<{
    arrowIconName: IconName
    autofocusSearch: { dropdown: boolean; sheet: boolean }
    bodyScrollLock: { dropdown: boolean; sheet: boolean }
    checkIconName: IconName
    closeIconName: IconName
    closeOnSelect: boolean
    disabledIconName: IconName
    dropdownOffset: number
    flip: boolean
    loadingIconName: IconName
    placement: Record<ScreenKey, 'dropdown' | 'sheet'>
    searchIconName: IconName
    searchPlacement: 'list' | 'trigger'
    selectedMode: 'first' | 'hide' | 'show'
    showCheck: boolean
    sizeClasses: Record<
      string,
      {
        description: string
        label: string
        list: string
        option: string
        options: string
        trigger: string
        value: string
      }
    >
    sizeDefault: string
    teleport: boolean
    variantClasses: Record<
      string,
      {
        arrow: string
        placeholder: string
        trigger: string
        value: string
      }
    >
    variantDefault: string
  }>()

  export type SelectConfig = typeof UI_CONFIG

  export type SelectUi = Partial<Record<SelectUiKey, string>>

  export type SelectUiKey =
    | 'arrow'
    | 'base'
    | 'description'
    | 'empty'
    | 'label'
    | 'leading'
    | 'list'
    | 'loading'
    | 'option'
    | 'optionCheck'
    | 'options'
    | 'placeholder'
    | 'required'
    | 'searchField'
    | 'searchIcon'
    | 'searchInput'
    | 'sheet'
    | 'sheetClose'
    | 'sheetHeader'
    | 'sheetLayer'
    | 'sheetPanel'
    | 'sheetSearch'
    | 'sheetTitle'
    | 'trailing'
    | 'trigger'
    | 'value'
</script>

<script setup lang="ts" generic="T extends Record<string, unknown>">
  import {
    autoUpdate,
    computePosition,
    flip,
    type Middleware,
    offset,
    shift,
    size as sizeMiddleware,
  } from '@floating-ui/dom'
  import { twMerge } from 'tailwind-merge'
  import {
    computed,
    nextTick,
    onBeforeUnmount,
    onMounted,
    reactive,
    ref,
    shallowRef,
    useAttrs,
    useId,
    useSlots,
    watch,
  } from 'vue'

  import type { Rule } from '../../utils/rules'
  import type {
    SelectClasses,
    SelectContext,
    SelectItem,
    SelectMode,
    SelectSlotRender,
    SelectValue,
  } from './context'

  import { useDialog } from '../../composables/useDialog'
  import { useFieldRules } from '../../composables/useFieldRules'
  import Icon from '../Icon/index.vue'
  import TransitionSize from '../TransitionSize/index.vue'
  import List from './List.vue'
  import Search from './Search.vue'
  import Sheet from './Sheet.vue'

  defineOptions({ inheritAttrs: false })

  const props = withDefaults(
    defineProps<{
      align?: 'end' | 'start'
      bodyScrollLock?: boolean
      closeLabel?: string
      closeOnSelect?: boolean
      description?: string
      descriptionError?: string
      disabled?: boolean
      emptyText?: string
      filter?: ((option: T, query: string) => boolean) | false
      icon?: IconName
      label?: string
      labelKey?: Extract<keyof T, string>
      loading?: boolean
      onChange?: (value: SelectValue, option: T) => void
      onOpenChange?: (open: boolean) => void
      onSearch?: (query: string) => void
      onTriggerClick?: (event: KeyboardEvent | MouseEvent) => void
      options: T[]
      placeholder?: string
      placement?: Record<ScreenKey, SelectMode> | SelectMode
      readonly?: boolean
      required?: boolean
      rules?: Rule<null | SelectValue>[]
      search?: string
      searchable?: boolean
      searchPlaceholder?: string
      selectedMode?: 'first' | 'hide' | 'show'
      showCheck?: boolean
      size?: SelectSize
      title?: string
      ui?: SelectUi
      value?: null | SelectValue
      valueKey?: Extract<keyof T, string>
      variant?: SelectVariant
    }>(),
    {
      align: 'start',
      // `undefined` falls back to `uiConfig.select`.
      // eslint-disable-next-line vue/no-boolean-default
      bodyScrollLock: undefined,
      closeLabel: undefined,
      // `undefined` falls back to `uiConfig.select`.
      // eslint-disable-next-line vue/no-boolean-default
      closeOnSelect: undefined,
      description: undefined,
      descriptionError: undefined,
      disabled: false,
      emptyText: undefined,
      filter: undefined,
      icon: undefined,
      label: undefined,
      labelKey: undefined,
      loading: false,
      onChange: undefined,
      onOpenChange: undefined,
      onSearch: undefined,
      onTriggerClick: undefined,
      placeholder: undefined,
      placement: undefined,
      readonly: false,
      required: false,
      rules: undefined,
      search: undefined,
      searchable: false,
      searchPlaceholder: undefined,
      selectedMode: undefined,
      // `undefined` falls back to `uiConfig.select`.
      // eslint-disable-next-line vue/no-boolean-default
      showCheck: undefined,
      size: UI_CONFIG.sizeDefault,
      title: undefined,
      ui: undefined,
      value: undefined,
      valueKey: undefined,
      variant: UI_CONFIG.variantDefault,
    },
  )

  /** `v-model`: used when `value` is not passed. */
  const model = defineModel<null | SelectValue>({ default: null })
  /** `v-model:open`: local state when not bound. */
  const openModel = defineModel<boolean>('open', { default: false })

  const slots = useSlots()

  const sizeClasses = UI_CONFIG.sizeClasses
  const variantClasses = UI_CONFIG.variantClasses
  type SelectSize = Extract<keyof typeof sizeClasses, string>
  type SelectVariant = Extract<keyof typeof variantClasses, string>

  const attrs = useAttrs()
  const generatedId = useId()
  const dialog = useDialog()
  const screen = useScreen()
  const screenKeys = ['ms', 'mb', 'tb', 'lp', 'dk'] as const
  // Widen the literal config type: each brand chooses its own value.
  const searchPlacement = UI_CONFIG.searchPlacement as 'list' | 'trigger'

  const rootRef = ref<HTMLElement | null>(null)
  const triggerRef = ref<HTMLElement | null>(null)
  const listRef = ref<HTMLElement | null>(null)
  const triggerSearchRef = ref<InstanceType<typeof Search> | null>(null)

  const mounted = shallowRef(false)
  const internalQuery = shallowRef('')
  const activeIndex = shallowRef(-1)
  const mode = shallowRef<SelectMode>('dropdown')
  const sheetId = shallowRef<number>()
  let restoreFocus = false
  let previousOverflow: string | undefined

  const triggerId = computed(() => String(attrs.id ?? generatedId))
  const labelId = computed(() => `${triggerId.value}-label`)
  const listboxId = computed(() => `${triggerId.value}-listbox`)
  const descriptionId = computed(() => `${triggerId.value}-description`)

  const currentValue = computed<null | SelectValue>(() => (props.value === undefined ? model.value : props.value))
  const isOpen = computed(() => openModel.value)
  const query = computed(() => props.search ?? internalQuery.value)

  const {
    error,
    input: validateInput,
    validate,
  } = useFieldRules(
    currentValue,
    computed(() => props.rules),
    focus,
  )

  function isSelected(option: T): boolean {
    return currentValue.value !== null && optionValue(option) === currentValue.value
  }

  function optionLabel(option: T): string {
    const label = option[props.labelKey ?? 'title']
    return label === undefined || label === null ? '' : String(label)
  }

  function optionValue(option: T): SelectValue {
    return option[props.valueKey ?? 'value'] as SelectValue
  }

  const selectedOption = computed(() => props.options.find(isSelected))

  const visibleOptions = computed(() => {
    let list = props.options
    const filter = props.filter
    const normalizedQuery = query.value.trim().toLowerCase()

    if (props.searchable && normalizedQuery && filter !== false) {
      list = list.filter((option) =>
        filter
          ? filter(option, query.value)
          : optionLabel(option).toLowerCase().includes(normalizedQuery) ||
            String(optionValue(option)).toLowerCase().includes(normalizedQuery),
      )
    }

    const selectedMode = props.selectedMode ?? UI_CONFIG.selectedMode
    if (selectedMode === 'hide') {
      list = list.filter((option) => !isSelected(option))
    } else if (selectedMode === 'first') {
      const selected = list.filter(isSelected)
      if (selected.length) {
        list = [...selected, ...list.filter((option) => !isSelected(option))]
      }
    }

    return list
  })

  const items = computed<SelectItem[]>(() =>
    visibleOptions.value.map((option, index) => ({
      active: index === activeIndex.value,
      disabled: Boolean(option.disabled),
      id: `${triggerId.value}-option-${index}`,
      index,
      label: optionLabel(option),
      option,
      selected: isSelected(option),
      value: optionValue(option),
    })),
  )

  const searchInTrigger = computed(
    () => props.searchable && isOpen.value && mode.value === 'dropdown' && searchPlacement === 'trigger',
  )
  const errorDescription = computed(() => props.descriptionError || error.value)
  const hasError = computed(() => Boolean(errorDescription.value))
  const hasDescription = computed(() => Boolean(props.description || slots.description || hasError.value))
  const dropdownVisible = computed(() => mounted.value && isOpen.value && mode.value === 'dropdown')
  const arrowIconName = computed(() => {
    if (props.loading) {
      return UI_CONFIG.loadingIconName
    }
    return props.disabled ? UI_CONFIG.disabledIconName : UI_CONFIG.arrowIconName
  })

  const sizeClass = computed(() => sizeClasses[props.size])
  const variantClass = computed(() => variantClasses[props.variant])
  const ui = computed<SelectUi>(() => props.ui ?? {})

  const classes = computed(() => {
    const size = sizeClass.value
    const variant = variantClass.value
    const custom = ui.value

    return {
      arrow: twMerge(
        UI_STYLE.arrow,
        variant.arrow,
        isOpen.value && UI_STYLE.state.openArrow,
        props.loading && UI_STYLE.state.loading,
        custom.arrow,
      ),
      base: twMerge(UI_STYLE.base, custom.base),
      description: twMerge(
        UI_STYLE.description,
        size.description,
        hasError.value && UI_STYLE.state.errorDescription,
        custom.description,
      ),
      label: twMerge(UI_STYLE.label, size.label, custom.label),
      leading: twMerge(UI_STYLE.leading, custom.leading),
      placeholder: twMerge(UI_STYLE.placeholder, variant.placeholder, custom.placeholder),
      required: twMerge(UI_STYLE.required, custom.required),
      searchInput: twMerge(UI_STYLE.searchInput, custom.searchInput),
      trailing: twMerge(UI_STYLE.trailing, custom.trailing),
      trigger: twMerge(
        UI_STYLE.trigger,
        size.trigger,
        variant.trigger,
        isOpen.value && UI_STYLE.state.open,
        props.readonly && UI_STYLE.state.readonly,
        hasError.value && UI_STYLE.state.error,
        props.disabled && UI_STYLE.state.disabled,
        custom.trigger,
      ),
      value: twMerge(UI_STYLE.value, size.value, variant.value, custom.value),
    }
  })

  const listClasses = computed<SelectClasses>(() => {
    const size = sizeClass.value
    const custom = ui.value

    return {
      empty: twMerge(UI_STYLE.empty, custom.empty),
      list: twMerge(UI_STYLE.list, size.list, custom.list),
      loading: twMerge(UI_STYLE.loading, custom.loading),
      loadingIcon: UI_STYLE.state.loading,
      option: twMerge(UI_STYLE.option, size.option, custom.option),
      optionActive: UI_STYLE.state.optionActive,
      optionCheck: twMerge(UI_STYLE.optionCheck, custom.optionCheck),
      optionDisabled: UI_STYLE.state.optionDisabled,
      options: twMerge(UI_STYLE.options, size.options, custom.options),
      optionSelected: UI_STYLE.state.optionSelected,
      searchField: twMerge(UI_STYLE.searchField, custom.searchField),
      searchIcon: twMerge(UI_STYLE.searchIcon, custom.searchIcon),
      searchInput: twMerge(UI_STYLE.searchInput, custom.searchInput),
      sheet: twMerge(UI_STYLE.sheet, custom.sheet),
      sheetClose: twMerge(UI_STYLE.sheetClose, custom.sheetClose),
      sheetHeader: twMerge(UI_STYLE.sheetHeader, custom.sheetHeader),
      sheetSearch: twMerge(UI_STYLE.sheetSearch, custom.sheetSearch),
      sheetTitle: twMerge(UI_STYLE.sheetTitle, custom.sheetTitle),
    }
  })

  const ctx: SelectContext = reactive({
    activeId: computed(() => items.value[activeIndex.value]?.id),
    autofocusSearch: computed(() => UI_CONFIG.autofocusSearch[mode.value]),
    classes: listClasses,
    close: () => closeList(true),
    closeLabel: computed(() => props.closeLabel),
    emptyText: computed(() => props.emptyText),
    icons: {
      check: UI_CONFIG.checkIconName,
      close: UI_CONFIG.closeIconName,
      loading: UI_CONFIG.loadingIconName,
      search: UI_CONFIG.searchIconName,
    },
    items,
    listboxId,
    loading: computed(() => props.loading),
    mode,
    onKeydown,
    query,
    searchInList: computed(() => props.searchable && (mode.value === 'sheet' || searchPlacement === 'list')),
    searchPlaceholder: computed(() => props.searchPlaceholder),
    select,
    setActive: (index: number) => {
      activeIndex.value = index
    },
    setQuery,
    showCheck: computed(() => props.showCheck ?? UI_CONFIG.showCheck),
    slot: (name: string) => (slots as Record<string, SelectSlotRender | undefined>)[name],
    title: computed(() => props.title),
  })

  function addDropdownListeners(): void {
    document.addEventListener('pointerdown', onDocumentPointerDown, true)
    window.addEventListener('keydown', onWindowKeydown, true)
    if (props.bodyScrollLock ?? UI_CONFIG.bodyScrollLock.dropdown) {
      previousOverflow = document.body.style.overflow
      document.body.style.overflow = 'hidden'
    }
  }

  function closeList(focusTrigger = false): void {
    restoreFocus = focusTrigger
    setOpen(false)
  }

  /** Returns the next enabled option index after `from` in the `step` direction, or -1. */
  function findEnabled(step: -1 | 1, from: number): number {
    const list = items.value
    for (let distance = 1; distance <= list.length; distance += 1) {
      const index = (((from + step * distance) % list.length) + list.length) % list.length
      if (!list[index]?.disabled) {
        return index
      }
    }
    return -1
  }

  function focus(): void {
    if (searchInTrigger.value) {
      triggerSearchRef.value?.focus()
    } else {
      triggerRef.value?.focus()
    }
  }

  function handleClosed(): void {
    removeDropdownListeners()
    if (sheetId.value !== undefined) {
      const id = sheetId.value
      sheetId.value = undefined
      dialog.close(id)
    }
    if (query.value) {
      setQuery('')
    }
    activeIndex.value = -1
    // The dialog host restores focus after the sheet closes.
    if (restoreFocus && mode.value === 'dropdown') {
      nextTick(() => triggerRef.value?.focus({ preventScroll: true }))
    }
    restoreFocus = false
  }

  function handleOpened(): void {
    if (!mounted.value) {
      return
    }
    mode.value = resolveMode()
    const selectedIndex = items.value.findIndex((item) => item.selected && !item.disabled)
    activeIndex.value = selectedIndex === -1 ? findEnabled(1, -1) : selectedIndex
    if (mode.value === 'sheet') {
      openSheet()
    } else {
      addDropdownListeners()
    }
  }

  function handleTriggerClick(event: MouseEvent): void {
    if (props.disabled || props.readonly) {
      return
    }
    if (isOpen.value) {
      if (!(event.target instanceof HTMLInputElement)) {
        closeList(true)
      }
      return
    }
    requestOpen(event)
  }

  function onDocumentPointerDown(event: PointerEvent): void {
    const target = event.target as Node | null
    if (!target || rootRef.value?.contains(target) || listRef.value?.contains(target)) {
      return
    }
    closeList()
    // Clicking a dialog backdrop closes only the select, not the dialog under it.
    if (target instanceof Element && target.closest('[data-dialog-backdrop]')) {
      const stop = (clickEvent: Event): void => {
        clickEvent.stopPropagation()
        clickEvent.preventDefault()
      }
      document.addEventListener('click', stop, { capture: true, once: true })
      window.setTimeout(() => document.removeEventListener('click', stop, true), 400)
    }
  }

  function onKeydown(event: KeyboardEvent): void {
    if (props.disabled || props.readonly || event.isComposing) {
      return
    }
    const fromInput = event.target instanceof HTMLInputElement

    if (!isOpen.value) {
      if (['ArrowDown', 'ArrowUp', 'Enter'].includes(event.key) || (event.key === ' ' && !fromInput)) {
        // `onTriggerClick` runs first: its `preventDefault()` cancels opening.
        requestOpen(event)
        event.preventDefault()
      }
      return
    }

    switch (event.key) {
      case ' ':
      case 'Enter': {
        if (event.key === ' ' && fromInput) {
          return
        }
        event.preventDefault()
        const item = items.value[activeIndex.value]
        if (item) {
          select(item)
        }
        return
      }
      case 'ArrowDown':
      case 'ArrowUp': {
        event.preventDefault()
        const next = findEnabled(event.key === 'ArrowDown' ? 1 : -1, activeIndex.value)
        if (next !== -1) {
          activeIndex.value = next
        }
        return
      }
      case 'End':
      case 'Home': {
        if (fromInput) {
          return
        }
        event.preventDefault()
        activeIndex.value = event.key === 'Home' ? findEnabled(1, -1) : findEnabled(-1, items.value.length)
        return
      }
      case 'Tab': {
        if (mode.value === 'dropdown') {
          closeList()
        }
        return
      }
      default:
    }
  }

  function onListAfterLeave(): void {
    if (!dropdownVisible.value) {
      listRef.value = null
    }
  }

  function onWindowKeydown(event: KeyboardEvent): void {
    if (event.key !== 'Escape') {
      return
    }
    // Capture phase on window runs before the dialog host's document listener.
    event.preventDefault()
    event.stopPropagation()
    closeList(true)
  }

  function openList(): void {
    setOpen(true)
  }

  function openSheet(): void {
    const handle = dialog.open(
      Sheet,
      { ctx },
      {
        lockScroll: props.bodyScrollLock ?? UI_CONFIG.bodyScrollLock.sheet,
        placement: 'bottom',
        ui: {
          layer: twMerge(UI_STYLE.sheetLayer, ui.value.sheetLayer),
          panel: twMerge(UI_STYLE.sheetPanel, ui.value.sheetPanel),
        },
      },
    )
    sheetId.value = handle.id
  }

  function removeDropdownListeners(): void {
    document.removeEventListener('pointerdown', onDocumentPointerDown, true)
    window.removeEventListener('keydown', onWindowKeydown, true)
    if (previousOverflow !== undefined) {
      document.body.style.overflow = previousOverflow
      previousOverflow = undefined
    }
  }

  /** Opens the list unless `onTriggerClick` called `preventDefault()`. */
  function requestOpen(event: KeyboardEvent | MouseEvent): void {
    props.onTriggerClick?.(event)
    if (!event.defaultPrevented) {
      openList()
    }
  }

  function resolveMode(): SelectMode {
    const placement = props.placement ?? UI_CONFIG.placement
    if (typeof placement === 'string') {
      return placement
    }
    const key = screenKeys.find((candidate) => screen[candidate])
    return key ? placement[key] : 'dropdown'
  }

  function select(item: SelectItem): void {
    if (item.disabled) {
      return
    }
    if (item.value !== currentValue.value) {
      model.value = item.value
      props.onChange?.(item.value, item.option as T)
    }
    validateInput(item.value)
    if (props.closeOnSelect ?? UI_CONFIG.closeOnSelect) {
      closeList(true)
    }
  }

  /**
   * A list can reopen while the previous one is still leaving; Vue then clears a plain
   * template ref when the old element unmounts. Keep the newest element instead.
   */
  function setListRef(element: Element | null | { $el?: unknown }): void {
    if (element instanceof HTMLElement) {
      listRef.value = element
    }
  }

  function setOpen(next: boolean): void {
    if ((next && (props.disabled || props.readonly)) || next === isOpen.value) {
      return
    }
    openModel.value = next
    props.onOpenChange?.(next)
  }

  function setQuery(nextQuery: string): void {
    internalQuery.value = nextQuery
    props.onSearch?.(nextQuery)
  }

  function toggleList(): void {
    if (isOpen.value) {
      closeList(true)
    } else {
      openList()
    }
  }

  async function updatePosition(trigger: HTMLElement, list: HTMLElement): Promise<void> {
    const middleware: Middleware[] = [offset(UI_CONFIG.dropdownOffset)]
    if (UI_CONFIG.flip) {
      middleware.push(flip({ padding: 8 }))
    }
    middleware.push(
      shift({ padding: 8 }),
      sizeMiddleware({
        apply({ availableHeight, elements, rects }) {
          elements.floating.style.setProperty('--select-trigger-width', `${rects.reference.width}px`)
          elements.floating.style.setProperty('--select-available-height', `${Math.max(0, availableHeight)}px`)
        },
        padding: 8,
      }),
    )
    const { placement, x, y } = await computePosition(trigger, list, {
      middleware,
      placement: props.align === 'end' ? 'bottom-end' : 'bottom-start',
      strategy: UI_CONFIG.teleport ? 'fixed' : 'absolute',
    })
    list.style.left = `${x}px`
    list.style.top = `${y}px`
    list.dataset.side = placement.split('-')[0]
  }

  watch(isOpen, (value) => (value ? handleOpened() : handleClosed()))

  watch(query, () => {
    if (isOpen.value) {
      activeIndex.value = findEnabled(1, -1)
    }
  })

  // The sheet can also close itself: swipe, backdrop or Escape handled by the dialog host.
  watch(
    () => sheetId.value !== undefined && dialog.stack.some((entry) => entry.id === sheetId.value),
    (present, wasPresent) => {
      if (wasPresent && !present) {
        sheetId.value = undefined
        closeList()
      }
    },
  )

  watch(
    [listRef, triggerRef],
    ([list, trigger], _previous, onCleanup) => {
      if (list && trigger) {
        onCleanup(autoUpdate(trigger, list, () => updatePosition(trigger, list)))
      }
    },
    { flush: 'post' },
  )

  onMounted(() => {
    mounted.value = true
    if (isOpen.value) {
      handleOpened()
    }
  })

  onBeforeUnmount(() => {
    removeDropdownListeners()
    if (sheetId.value !== undefined) {
      dialog.close(sheetId.value)
      sheetId.value = undefined
    }
  })

  defineExpose({ close: () => closeList(true), focus, isOpen, open: openList, toggle: toggleList, validate })
</script>

<template>
  <div
    ref="rootRef"
    :class="[classes.base, $attrs.class]"
    :data-open="isOpen ? '' : undefined"
    :data-disabled="props.disabled ? '' : undefined"
  >
    <TransitionSize
      :flexParent="rootRef"
      flexDirection="end"
    >
      <label
        v-if="props.label || $slots.label"
        :id="labelId"
        :for="triggerId"
        :class="classes.label"
        @click="focus"
      >
        <slot name="label">{{ props.label }}</slot>
        <span
          v-if="props.required"
          :class="classes.required"
          aria-hidden="true"
        >
          *
        </span>
      </label>
    </TransitionSize>

    <div
      v-bind="{ ...$attrs, class: undefined, id: undefined }"
      :id="triggerId"
      ref="triggerRef"
      :class="classes.trigger"
      :role="searchInTrigger ? undefined : 'combobox'"
      :tabindex="props.disabled || searchInTrigger ? -1 : 0"
      :aria-controls="searchInTrigger ? undefined : listboxId"
      :aria-expanded="searchInTrigger ? undefined : isOpen ? 'true' : 'false'"
      :aria-activedescendant="isOpen && mode === 'dropdown' && !searchInTrigger ? ctx.activeId : undefined"
      :aria-labelledby="props.label || $slots.label ? labelId : undefined"
      :aria-describedby="hasDescription ? descriptionId : undefined"
      :aria-invalid="hasError ? 'true' : undefined"
      :aria-required="props.required ? 'true' : undefined"
      :aria-disabled="props.disabled ? 'true' : undefined"
      :aria-readonly="props.readonly ? 'true' : undefined"
      :aria-busy="props.loading ? 'true' : undefined"
      :data-open="isOpen ? '' : undefined"
      :data-invalid="hasError ? '' : undefined"
      aria-haspopup="listbox"
      @click="handleTriggerClick"
      @keydown="onKeydown"
    >
      <span
        v-if="$slots.leading || props.icon"
        :class="classes.leading"
      >
        <slot name="leading">
          <Icon
            v-if="props.icon"
            :name="props.icon"
            aria-hidden="true"
          />
        </slot>
      </span>

      <slot
        name="trigger"
        :option="selectedOption"
        :open="isOpen"
      >
        <Search
          v-if="searchInTrigger"
          ref="triggerSearchRef"
          :ctx="ctx"
          :wrapperClass="classes.value"
          :inputClass="classes.searchInput"
        />
        <span
          v-else-if="selectedOption"
          :class="classes.value"
        >
          <slot
            name="value"
            :option="selectedOption"
          >
            {{ optionLabel(selectedOption) }}
          </slot>
        </span>
        <span
          v-else-if="props.placeholder"
          :class="classes.placeholder"
        >
          {{ props.placeholder }}
        </span>
        <span
          v-else
          :class="classes.value"
        />
      </slot>

      <span
        v-if="$slots.trailing"
        :class="classes.trailing"
      >
        <slot name="trailing" />
      </span>
      <Icon
        :name="arrowIconName"
        :class="classes.arrow"
        aria-hidden="true"
      />
    </div>

    <Teleport
      v-if="mounted"
      to="body"
      :disabled="!UI_CONFIG.teleport"
    >
      <Transition
        :enterActiveClass="UI_STYLE.animation.dropdownEnterActive"
        :enterFromClass="UI_STYLE.animation.dropdownHidden"
        :leaveActiveClass="UI_STYLE.animation.dropdownLeaveActive"
        :leaveToClass="UI_STYLE.animation.dropdownHidden"
        @afterLeave="onListAfterLeave"
      >
        <div
          v-if="dropdownVisible"
          :ref="setListRef"
          :class="listClasses.list"
          :style="{ position: UI_CONFIG.teleport ? 'fixed' : 'absolute' }"
          data-select-list
        >
          <List :ctx="ctx">
            <template
              v-if="$slots.header"
              #header
            >
              <slot name="header" />
            </template>
            <template
              v-if="$slots.option"
              #option="scope"
            >
              <slot
                name="option"
                :option="scope.option as T"
                :selected="scope.selected"
                :active="scope.active"
                :disabled="scope.disabled"
              />
            </template>
            <template
              v-if="$slots.empty"
              #empty="scope"
            >
              <slot
                name="empty"
                :query="scope.query"
              />
            </template>
            <template
              v-if="$slots.footer"
              #footer="scope"
            >
              <slot
                name="footer"
                :close="scope.close"
              />
            </template>
          </List>
        </div>
      </Transition>
    </Teleport>

    <TransitionSize :flexParent="rootRef">
      <div
        v-if="hasDescription"
        :id="descriptionId"
        :class="classes.description"
      >
        <slot
          v-if="hasError"
          name="error"
          :error="errorDescription"
        >
          {{ errorDescription }}
        </slot>
        <slot
          v-else
          name="description"
        >
          {{ props.description }}
        </slot>
      </div>
    </TransitionSize>
  </div>
</template>
