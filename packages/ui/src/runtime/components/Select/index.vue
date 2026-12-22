<script lang="ts">
  import type { IconName } from '#brickflow-ui'

  import type Button from '../Button/index.vue'

  import { type ScreenKey, useScreen } from '../../composables/useScreen'

  const UI_CONFIG = defineUiConfig<{
    arrowIconName: IconName
    checkIconName: IconName
    closeButton: SelectCloseButton
    closeIconName: IconName
    loadingIconName: IconName
    placement: Record<ScreenKey, 'dialog' | 'popover'>
    searchIconName: IconName
    sizeClasses: Record<string, { description: string; label: string; option: string; trigger: string }>
    sizeDefault: string
    variantClasses: Record<string, string>
    variantDefault: string
  }>()

  export type SelectCloseButton = Pick<InstanceType<typeof Button>['$props'], 'color' | 'size' | 'variant'>

  export type SelectConfig = typeof UI_CONFIG

  export interface SelectItem {
    disabled: boolean
    group: string
    groupTitle: string
    id: string
    label: string
    option: Record<string, unknown>
    selected: boolean
    value: SelectValue
  }

  export type SelectSize = Extract<keyof SelectConfig['sizeClasses'], string>
  export type SelectValue = number | string
  export type SelectVariant = Extract<keyof SelectConfig['variantClasses'], string>
</script>

<script setup lang="ts" generic="T extends Record<string, unknown>">
  import { twMerge } from 'tailwind-merge'
  import {
    computed,
    type FunctionalComponent,
    onBeforeUnmount,
    shallowRef,
    useAttrs,
    useId,
    useSlots,
    watch,
  } from 'vue'

  import type { Rule } from '../../utils/rules'

  import { useDialog } from '../../composables/useDialog'
  import { useFieldRules } from '../../composables/useFieldRules'
  import Icon from '../Icon/index.vue'
  import Popover from '../Popover/index.vue'
  import TransitionSize from '../TransitionSize/index.vue'
  import SelectDialog from './Dialog.vue'
  import List, { type SelectListProps } from './List.vue'

  defineOptions({ inheritAttrs: false })

  const props = withDefaults(
    defineProps<{
      description?: string
      descriptionError?: string
      disabled?: boolean
      emptyText?: string
      /** Option field to group by (default `group`); options without it stay ungrouped. */
      groupKey?: Extract<keyof T, string>
      /** Group header titles by group key; a group without a title shows its key. */
      groupTitles?: Record<string, string>
      icon?: IconName
      label?: string
      labelKey?: Extract<keyof T, string>
      loading?: boolean
      onChange?: (value: SelectValue, option: T) => void
      onOpenChange?: (open: boolean) => void
      options: T[]
      placeholder?: string
      readonly?: boolean
      required?: boolean
      rules?: Rule<null | SelectValue>[]
      searchable?: boolean
      /** Search also matches group titles: a matching group shows all its options. */
      searchGroups?: boolean
      searchPlaceholder?: string
      size?: SelectSize
      title?: string
      value?: null | SelectValue
      valueKey?: Extract<keyof T, string>
      variant?: SelectVariant
      withClose?: boolean
    }>(),
    {
      description: undefined,
      descriptionError: undefined,
      emptyText: undefined,
      groupKey: undefined,
      groupTitles: undefined,
      icon: undefined,
      label: undefined,
      labelKey: undefined,
      onChange: undefined,
      onOpenChange: undefined,
      placeholder: undefined,
      rules: undefined,
      searchPlaceholder: undefined,
      size: UI_CONFIG.sizeDefault,
      title: undefined,
      value: undefined,
      valueKey: undefined,
      variant: UI_CONFIG.variantDefault,
    },
  )

  const slots = useSlots()
  /** `v-model`: used when `value` is not passed. */
  const model = defineModel<null | SelectValue>({ default: null })
  /** `v-model:open`: local state when not bound. */
  const open = defineModel<boolean>('open', { default: false })

  const SCREENS = ['ms', 'mb', 'tb', 'lp', 'dk'] as const

  const attrs = useAttrs()
  const generatedId = useId()
  const dialog = useDialog()
  const screen = useScreen()

  const rootRef = shallowRef<HTMLElement | null>(null)
  const triggerRef = shallowRef<HTMLElement | null>(null)
  const query = shallowRef('')
  const activeIndex = shallowRef(-1)
  const mode = shallowRef<'dialog' | 'popover'>('popover')
  let dialogId: number | undefined

  const triggerId = computed(() => String(attrs.id ?? generatedId))
  const labelId = computed(() => `${triggerId.value}-label`)
  const listboxId = computed(() => `${triggerId.value}-listbox`)
  const descriptionId = computed(() => `${triggerId.value}-description`)

  const currentValue = computed(() => (props.value === undefined ? model.value : props.value))
  const {
    error,
    input: validateInput,
    validate,
  } = useFieldRules(
    currentValue,
    computed(() => props.rules),
    focus,
  )

  const selectedOption = computed(() => props.options.find((option) => optionValue(option) === currentValue.value))

  const items = computed<SelectItem[]>(() => {
    const search = query.value.trim().toLowerCase()
    const searchFields = (option: T): string[] => [
      optionLabel(option),
      String(optionValue(option)),
      ...(props.searchGroups ? [optionGroupTitle(option)] : []),
    ]
    const matches = (option: T): boolean =>
      searchFields(option).some((field) => field.toLowerCase().includes(search))
    const visible = props.searchable && search ? props.options.filter(matches) : props.options
    const byGroup = new Map<string, T[]>()

    for (const option of visible) {
      const group = optionGroup(option)
      const list = byGroup.get(group)
      if (list) {
        list.push(option)
      } else {
        byGroup.set(group, [option])
      }
    }
    const ordered = [...byGroup.values()].flat()

    return ordered.map((option, index) => ({
      disabled: Boolean(option.disabled),
      group: optionGroup(option),
      groupTitle: optionGroupTitle(option),
      id: `${triggerId.value}-option-${index}`,
      label: optionLabel(option),
      option,
      selected: optionValue(option) === currentValue.value,
      value: optionValue(option),
    }))
  })
  const activeId = computed(() => items.value[activeIndex.value]?.id)

  const errorDescription = computed(() => props.descriptionError || error.value)
  const hasError = computed(() => Boolean(errorDescription.value))
  const hasDescription = computed(() => Boolean(props.description || slots.description || hasError.value))

  const sizeClass = computed(() => UI_CONFIG.sizeClasses[props.size])
  const classes = computed(() => ({
    arrow: twMerge(
      UI_STYLE.arrow,
      open.value && UI_STYLE.state.openArrow,
      props.loading && UI_STYLE.state.loading,
    ),
    description: twMerge(
      UI_STYLE.description,
      sizeClass.value.description,
      hasError.value && UI_STYLE.state.errorDescription,
    ),
    label: twMerge(UI_STYLE.label, sizeClass.value.label),
    trigger: twMerge(
      UI_STYLE.trigger,
      sizeClass.value.trigger,
      UI_CONFIG.variantClasses[props.variant],
      open.value && UI_STYLE.state.open,
      props.readonly && UI_STYLE.state.readonly,
      hasError.value && UI_STYLE.state.error,
      props.disabled && UI_STYLE.state.disabled,
    ),
  }))

  /** The same props drive the list in the popover and in the dialog. */
  const listProps = computed<SelectListProps>(() => ({
    activeId: activeId.value,
    autofocus: mode.value === 'popover',
    emptyText: props.emptyText,
    items: items.value,
    listboxId: listboxId.value,
    loading: props.loading,
    onActive: (index) => {
      activeIndex.value = index
    },
    onKeydown,
    onSearch: (value) => {
      query.value = value
    },
    onSelect: select,
    query: query.value,
    searchable: props.searchable,
    searchPlaceholder: props.searchPlaceholder,
    size: props.size,
  }))

  function closeDialog(): void {
    if (dialogId !== undefined) {
      dialog.close(dialogId)
      dialogId = undefined
    }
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
    triggerRef.value?.focus()
  }

  function onKeydown(event: KeyboardEvent): void {
    if (props.disabled || props.readonly || event.isComposing) {
      return
    }
    const fromInput = event.target instanceof HTMLInputElement

    if (!open.value) {
      if ([' ', 'ArrowDown', 'ArrowUp', 'Enter'].includes(event.key)) {
        event.preventDefault()
        setOpen(true)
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
        if (mode.value === 'popover') {
          setOpen(false)
        }
        return
      }
      default:
    }
  }

  function onTriggerClick(): void {
    setOpen(!open.value)
  }

  function optionGroup(option: T): string {
    const group = option[props.groupKey ?? 'group']
    return typeof group === 'string' || typeof group === 'number' ? String(group) : ''
  }

  function optionGroupTitle(option: T): string {
    const group = optionGroup(option)
    return props.groupTitles?.[group] ?? group
  }

  function optionLabel(option: T): string {
    return String(option[props.labelKey ?? 'title'] ?? '')
  }

  function optionValue(option: T): SelectValue {
    return option[props.valueKey ?? 'value'] as SelectValue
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
    setOpen(false)
    if (mode.value === 'popover') {
      focus()
    }
  }

  function setOpen(next: boolean): void {
    if ((next && (props.disabled || props.readonly)) || next === open.value) {
      return
    }
    open.value = next
    props.onOpenChange?.(next)
  }

  watch(open, (value) => {
    if (!value) {
      closeDialog()
      query.value = ''
      activeIndex.value = -1
      return
    }
    const screenKey = SCREENS.find((key) => screen[key])
    mode.value = screenKey ? UI_CONFIG.placement[screenKey] : 'popover'
    const selectedIndex = items.value.findIndex((item) => item.selected && !item.disabled)
    activeIndex.value = selectedIndex === -1 ? findEnabled(1, -1) : selectedIndex
    if (mode.value === 'dialog') {
      dialogId = dialog.open(SelectDialog, () => ({
        ...listProps.value,
        onClose: () => setOpen(false),
        slots: {
          empty: slots.empty as FunctionalComponent,
          group: slots.group as FunctionalComponent,
          option: slots.option as FunctionalComponent,
        },
        title: props.title,
        withClose: props.withClose,
      })).id
    }
  })

  watch(query, () => {
    activeIndex.value = findEnabled(1, -1)
  })

  // The dialog can close itself: swipe, backdrop or Escape.
  watch(
    () => dialog.stack.some((entry) => entry.id === dialogId),
    (present, wasPresent) => {
      if (wasPresent && !present) {
        dialogId = undefined
        setOpen(false)
      }
    },
  )

  onBeforeUnmount(closeDialog)

  defineExpose({ close: () => setOpen(false), focus, open: () => setOpen(true), validate })
</script>

<template>
  <div
    ref="rootRef"
    :class="[UI_STYLE.base, $attrs.class]"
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
          :class="UI_STYLE.required"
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
      :tabindex="props.disabled ? -1 : 0"
      :aria-controls="listboxId"
      :aria-expanded="open ? 'true' : 'false'"
      :aria-activedescendant="open && mode === 'popover' ? activeId : undefined"
      :aria-labelledby="props.label || $slots.label ? labelId : undefined"
      :aria-describedby="hasDescription ? descriptionId : undefined"
      :aria-invalid="hasError ? 'true' : undefined"
      :aria-required="props.required ? 'true' : undefined"
      :aria-disabled="props.disabled ? 'true' : undefined"
      :aria-readonly="props.readonly ? 'true' : undefined"
      :aria-busy="props.loading ? 'true' : undefined"
      role="combobox"
      aria-haspopup="listbox"
      @click="onTriggerClick"
      @keydown="onKeydown"
    >
      <span
        v-if="$slots.leading || props.icon"
        :class="UI_STYLE.leading"
      >
        <slot name="leading">
          <Icon
            v-if="props.icon"
            :name="props.icon"
            aria-hidden="true"
          />
        </slot>
      </span>

      <span
        v-if="selectedOption"
        class="min-w-0 flex-1"
        :class="UI_STYLE.value"
      >
        <slot
          name="value"
          :option="selectedOption"
        >
          {{ optionLabel(selectedOption) }}
        </slot>
      </span>
      <span
        v-else
        class="min-w-0 flex-1"
        :class="UI_STYLE.placeholder"
      >
        {{ props.placeholder }}
      </span>

      <span
        v-if="$slots.trailing"
        :class="UI_STYLE.trailing"
      >
        <slot name="trailing" />
      </span>
      <Icon
        :name="props.loading ? UI_CONFIG.loadingIconName : UI_CONFIG.arrowIconName"
        :class="classes.arrow"
        aria-hidden="true"
      />
    </div>

    <Popover
      :open="open && mode === 'popover'"
      :reference="triggerRef"
      :class="UI_STYLE.popover"
      @update:open="setOpen"
    >
      <List v-bind="listProps">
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
          v-if="$slots.group"
          #group="scope"
        >
          <slot
            name="group"
            :group="scope.group"
            :title="scope.title"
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
      </List>
    </Popover>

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
