<script setup lang="ts">
  import { onBeforeUnmount, onMounted, shallowRef } from 'vue'

  import Icon from '../Icon/index.vue'
  import { type SelectContext, SelectSlot } from './context'
  import List from './List.vue'

  const props = defineProps<{ ctx: SelectContext }>()

  const viewportHeight = shallowRef<number>()
  let stopViewport: (() => void) | undefined

  function onKeydown(event: KeyboardEvent): void {
    // The search input handles its own keys; Escape and Tab belong to the dialog host.
    if (
      event.target instanceof HTMLInputElement ||
      (event.target instanceof HTMLButtonElement && (event.key === 'Enter' || event.key === ' ')) ||
      event.key === 'Escape' ||
      event.key === 'Tab'
    ) {
      return
    }
    props.ctx.onKeydown(event)
  }

  /**
   * Keeps the sheet above the on-screen keyboard.
   *
   * iOS Safari and Telegram WebApp shrink `visualViewport` instead of the layout viewport.
   */
  function watchViewport(): void {
    const viewport = window.visualViewport
    if (!viewport) {
      return
    }
    const update = (): void => {
      viewportHeight.value = Math.round(viewport.height)
    }
    update()
    viewport.addEventListener('resize', update)
    viewport.addEventListener('scroll', update)
    stopViewport = () => {
      viewport.removeEventListener('resize', update)
      viewport.removeEventListener('scroll', update)
    }
  }

  onMounted(watchViewport)
  onBeforeUnmount(() => stopViewport?.())
</script>

<template>
  <div
    :class="props.ctx.classes.sheet"
    :style="{ '--select-viewport-height': viewportHeight ? `${viewportHeight}px` : undefined }"
    data-select-sheet
    @keydown="onKeydown"
  >
    <div :class="props.ctx.classes.sheetHeader">
      <span :class="props.ctx.classes.sheetTitle">{{ props.ctx.title }}</span>
      <button
        :class="props.ctx.classes.sheetClose"
        :aria-label="props.ctx.closeLabel"
        type="button"
        @click="props.ctx.close()"
      >
        <Icon
          :name="props.ctx.icons.close"
          aria-hidden="true"
        />
      </button>
    </div>
    <List :ctx="props.ctx">
      <template
        v-if="props.ctx.slot('header')"
        #header
      >
        <SelectSlot :render="props.ctx.slot('header')!" />
      </template>
      <template
        v-if="props.ctx.slot('option')"
        #option="scope"
      >
        <SelectSlot
          :render="props.ctx.slot('option')!"
          :scope="scope"
        />
      </template>
      <template
        v-if="props.ctx.slot('empty')"
        #empty="scope"
      >
        <SelectSlot
          :render="props.ctx.slot('empty')!"
          :scope="scope"
        />
      </template>
      <template
        v-if="props.ctx.slot('footer')"
        #footer="scope"
      >
        <SelectSlot
          :render="props.ctx.slot('footer')!"
          :scope="scope"
        />
      </template>
    </List>
  </div>
</template>
