<script setup lang="ts">
  import { twMerge } from 'tailwind-merge'
  import { nextTick, ref, watch } from 'vue'

  import type { SelectContext, SelectItem } from './context'

  import Icon from '../Icon/index.vue'
  import Search from './Search.vue'

  const props = defineProps<{ ctx: SelectContext }>()

  const listboxRef = ref<HTMLElement | null>(null)

  function onOptionClick(item: SelectItem): void {
    if (!item.disabled) {
      props.ctx.select(item)
    }
  }

  function optionClasses(item: SelectItem): string {
    const { classes } = props.ctx

    return twMerge(
      classes.option,
      item.selected && classes.optionSelected,
      item.active && classes.optionActive,
      item.disabled && classes.optionDisabled,
    )
  }

  watch(
    () => props.ctx.activeId,
    async (id) => {
      await nextTick()
      if (id) {
        listboxRef.value?.querySelector(`[id="${id}"]`)?.scrollIntoView({ block: 'nearest' })
      }
    },
    { immediate: true },
  )
</script>

<template>
  <Search
    v-if="props.ctx.searchInList"
    :ctx="props.ctx"
    :wrapperClass="props.ctx.mode === 'sheet' ? props.ctx.classes.sheetSearch : props.ctx.classes.searchField"
    showIcon
  />

  <slot name="header" />

  <div
    :id="props.ctx.listboxId"
    ref="listboxRef"
    :class="props.ctx.classes.options"
    :aria-busy="props.ctx.loading ? 'true' : undefined"
    role="listbox"
    tabindex="-1"
  >
    <div
      v-for="item in props.ctx.items"
      :id="item.id"
      :key="item.id"
      :class="optionClasses(item)"
      :aria-selected="item.selected ? 'true' : 'false'"
      :aria-disabled="item.disabled ? 'true' : undefined"
      :data-selected="item.selected ? '' : undefined"
      :data-highlighted="item.active ? '' : undefined"
      :data-disabled="item.disabled ? '' : undefined"
      role="option"
      @click="onOptionClick(item)"
      @mousedown.prevent
      @pointermove="!item.disabled && !item.active && props.ctx.setActive(item.index)"
    >
      <slot
        name="option"
        :option="item.option"
        :selected="item.selected"
        :active="item.active"
        :disabled="item.disabled"
      >
        {{ item.label }}
      </slot>
      <Icon
        v-if="props.ctx.showCheck && item.selected"
        :name="props.ctx.icons.check"
        :class="props.ctx.classes.optionCheck"
        aria-hidden="true"
      />
    </div>
  </div>

  <div
    v-if="props.ctx.loading && !props.ctx.items.length"
    :class="props.ctx.classes.loading"
    role="status"
  >
    <Icon
      :name="props.ctx.icons.loading"
      :class="props.ctx.classes.loadingIcon"
    />
  </div>
  <template v-else-if="!props.ctx.items.length">
    <slot
      name="empty"
      :query="props.ctx.query"
    >
      <div
        v-if="props.ctx.emptyText"
        :class="props.ctx.classes.empty"
        role="status"
      >
        {{ props.ctx.emptyText }}
      </div>
    </slot>
  </template>

  <slot
    name="footer"
    :close="props.ctx.close"
  />
</template>
