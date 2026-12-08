<script setup lang="ts">
  import { nextTick, onMounted, ref } from 'vue'

  import type { SelectContext } from './context'

  import Icon from '../Icon/index.vue'

  const props = defineProps<{
    ctx: SelectContext
    inputClass?: string
    showIcon?: boolean
    wrapperClass: string
  }>()

  const inputRef = ref<HTMLInputElement | null>(null)

  function focus(): void {
    inputRef.value?.focus({ preventScroll: true })
  }

  function handleInput(event: Event): void {
    props.ctx.setQuery((event.target as HTMLInputElement).value)
  }

  onMounted(() => {
    // In the sheet, the dialog host focuses `[data-dialog-autofocus]`.
    if (props.ctx.autofocusSearch && props.ctx.mode === 'dropdown') {
      nextTick(focus)
    }
  })

  defineExpose({ focus })
</script>

<template>
  <div :class="props.wrapperClass">
    <Icon
      v-if="props.showIcon"
      :name="props.ctx.icons.search"
      :class="props.ctx.classes.searchIcon"
      aria-hidden="true"
    />
    <input
      ref="inputRef"
      :value="props.ctx.query"
      :class="props.inputClass ?? props.ctx.classes.searchInput"
      :placeholder="props.ctx.searchPlaceholder"
      :aria-label="props.ctx.searchPlaceholder"
      :aria-controls="props.ctx.listboxId"
      :aria-activedescendant="props.ctx.activeId"
      :data-dialog-autofocus="props.ctx.autofocusSearch && props.ctx.mode === 'sheet' ? '' : undefined"
      aria-autocomplete="list"
      aria-expanded="true"
      autocomplete="off"
      enterkeyhint="search"
      role="combobox"
      spellcheck="false"
      type="text"
      @input="handleInput"
      @keydown="props.ctx.onKeydown"
    />
  </div>
</template>
