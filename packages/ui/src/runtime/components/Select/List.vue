<script lang="ts">
  import type { SelectItem, SelectSize } from './index.vue'

  /** Consecutive items of one group; ungrouped items form one group with an empty key and no header. */
  export interface SelectGroup {
    entries: SelectGroupEntry[]
    id: string
    key: string
    title: string
  }

  /** `index` is the item position in the flat `items` list. */
  export interface SelectGroupEntry {
    index: number
    item: SelectItem
  }

  export interface SelectListProps {
    activeId?: string
    autofocus?: boolean
    emptyText?: string
    items: SelectItem[]
    listboxId: string
    loading?: boolean
    maxHeight?: number | string
    onActive: (index: number) => void
    onClose: () => void
    onKeydown: (event: KeyboardEvent) => void
    onSearch: (query: string) => void
    onSelect: (item: SelectItem) => void
    query: string
    searchable?: boolean
    searchPlaceholder?: string
    size: SelectSize
    withClose?: boolean
  }
</script>

<script setup lang="ts">
  import { twMerge } from 'tailwind-merge'
  import { computed, nextTick, onMounted, shallowRef, watch } from 'vue'

  import type { IconName } from '#brickflow-ui'

  import Button from '../Button/index.vue'
  import Icon from '../Icon/index.vue'
  import Input from '../Input/index.vue'

  const props = defineProps<SelectListProps>()

  const UI_CONFIG = defineUiConfig<{
    checkIconName: IconName
    closeIconName: IconName
    loadingIconName: IconName
    searchIconName: IconName
    sizeClasses: Record<SelectSize, { option: string }>
  }>()

  const searchRef = shallowRef<InstanceType<typeof Input> | null>(null)
  const listboxRef = shallowRef<HTMLElement | null>(null)

  /** ARIA for the search field: it drives the listbox like the trigger does. */
  const comboboxAttrs = computed<Record<string, string | undefined>>(() => ({
    'aria-activedescendant': props.activeId,
    'aria-autocomplete': 'list',
    'aria-controls': props.listboxId,
    'aria-expanded': 'true',
    'aria-label': props.searchPlaceholder,
    enterkeyhint: 'search',
    role: 'combobox',
  }))

  const groups = computed(() => {
    const result: SelectGroup[] = []
    props.items.forEach((item, index) => {
      const last = result.at(-1)
      if (last?.key === item.group) {
        last.entries.push({ index, item })
      } else {
        result.push({
          entries: [{ index, item }],
          id: `${item.id}-group`,
          key: item.group,
          title: item.groupTitle,
        })
      }
    })
    return result
  })

  const optionsStyle = computed(() => ({
    maxHeight: typeof props.maxHeight === 'number' ? `${props.maxHeight}px` : props.maxHeight,
  }))

  function optionClass(item: SelectItem): string {
    return twMerge(
      UI_STYLE.option,
      UI_CONFIG.sizeClasses[props.size].option,
      item.selected && UI_STYLE.state.optionSelected,
      item.id === props.activeId && UI_STYLE.state.optionActive,
      item.disabled && UI_STYLE.state.optionDisabled,
    )
  }

  watch(
    () => props.activeId,
    async (id) => {
      await nextTick()
      if (id) {
        listboxRef.value?.querySelector(`[id="${id}"]`)?.scrollIntoView({ block: 'nearest' })
      }
    },
    { immediate: true },
  )

  onMounted(() => {
    if (props.autofocus) {
      searchRef.value?.focus()
    }
  })
</script>

<template>
  <div :class="UI_STYLE.list">
    <div
      v-if="props.searchable || props.withClose"
      :class="UI_STYLE.head"
    >
      <Input
        v-if="props.searchable"
        ref="searchRef"
        :class="UI_STYLE.search"
        :value="props.query"
        :icon="UI_CONFIG.searchIconName"
        :placeholder="props.searchPlaceholder"
        :size="props.size"
        v-bind="comboboxAttrs"
        type="search"
        autocomplete="off"
        @input="props.onSearch"
        @keydown="props.onKeydown"
      />
      <Button
        v-if="props.withClose"
        :class="UI_STYLE.close"
        :icon="UI_CONFIG.closeIconName"
        :size="props.size"
        color="plain"
        variant="soft"
        aria-label="Close"
        square
        @click="props.onClose"
      />
    </div>

    <div
      :id="props.listboxId"
      ref="listboxRef"
      :class="UI_STYLE.options"
      :style="optionsStyle"
      :aria-busy="props.loading ? 'true' : undefined"
      role="listbox"
      tabindex="-1"
    >
      <div
        v-for="group in groups"
        :key="group.id"
        :class="UI_STYLE.group"
        :role="group.key ? 'group' : 'presentation'"
        :aria-labelledby="group.key ? group.id : undefined"
      >
        <span
          v-if="group.key"
          :id="group.id"
          :class="UI_STYLE.groupLabel"
          role="presentation"
          @mousedown.prevent
        >
          <slot
            name="group"
            :group="group.key"
            :title="group.title"
          >
            {{ group.title }}
          </slot>
        </span>
        <div
          v-for="{ index, item } in group.entries"
          :id="item.id"
          :key="item.id"
          :class="optionClass(item)"
          :aria-selected="item.selected ? 'true' : 'false'"
          :aria-disabled="item.disabled ? 'true' : undefined"
          role="option"
          @click="!item.disabled && props.onSelect(item)"
          @mousedown.prevent
          @pointermove="!item.disabled && item.id !== props.activeId && props.onActive(index)"
        >
          <slot
            name="option"
            :option="item.option"
            :selected="item.selected"
            :active="item.id === props.activeId"
            :disabled="item.disabled"
          >
            {{ item.label }}
          </slot>
          <Icon
            v-if="item.selected"
            :name="UI_CONFIG.checkIconName"
            :class="UI_STYLE.optionCheck"
            aria-hidden="true"
          />
        </div>
      </div>
    </div>

    <div
      v-if="props.loading && !props.items.length"
      :class="UI_STYLE.loading"
      role="status"
    >
      <Icon
        :name="UI_CONFIG.loadingIconName"
        :class="UI_STYLE.state.loading"
      />
    </div>
    <slot
      v-else-if="!props.items.length"
      name="empty"
      :query="props.query"
    >
      <div
        v-if="props.emptyText"
        :class="UI_STYLE.empty"
        role="status"
      >
        {{ props.emptyText }}
      </div>
    </slot>
  </div>
</template>
