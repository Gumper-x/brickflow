<script setup lang="ts">
  import { twMerge } from 'tailwind-merge'
  import { computed, type Ref } from 'vue'

  import { type ScreenKey, useScreen } from '../../composables/useScreen'

  interface SliderState {
    getDotCount: (visible: number) => number
    index: Readonly<Ref<number>>
    isReady: Readonly<Ref<boolean>>
    visible: Readonly<Ref<number>>
  }

  const props = defineProps<{
    classes: { dot: string; dotActive: string; dotElapsed: string; dotList: string }
    hideProgress: boolean
    onSelect: (index: number) => void
    screens: null | Record<ScreenKey, number>
    state: SliderState
    total: number
  }>()

  const screen = useScreen()
  const isPlaceholder = computed(() => !props.state.isReady.value && !props.screens)
  const lists = computed<{ className?: string; count: number }[]>(() => {
    const { getDotCount, isReady, visible } = props.state
    if (isReady.value) {
      return [{ count: getDotCount(visible.value) }]
    }
    if (!props.screens) {
      return [{ count: Math.min(2, props.total) }]
    }

    const { dk, lp, mb, ms, tb } = props.screens
    const screenLists = [
      { className: screen.dkClass, count: getDotCount(dk) },
      { className: screen.lpClass, count: getDotCount(lp) },
      { className: screen.tbClass, count: getDotCount(tb) },
      { className: screen.mbClass, count: getDotCount(mb) },
      { className: screen.msClass, count: getDotCount(ms) },
    ]
    const count = getDotCount(dk)

    return screenLists.every((list) => list.count === count) ? [{ count }] : screenLists
  })

  const dotClasses = computed(() => {
    const { dot, dotActive, dotElapsed } = props.classes

    return {
      active: twMerge(dot, dotActive),
      elapsed: props.hideProgress ? dot : twMerge(dot, dotElapsed),
      next: dot,
    }
  })

  function getCurrent(count: number): number {
    return Math.min(props.state.index.value, count - 1)
  }

  function getDotClass(index: number, current: number): string {
    if (index === current) {
      return dotClasses.value.active
    }

    return index < current ? dotClasses.value.elapsed : dotClasses.value.next
  }
</script>

<template>
  <template
    v-for="(list, order) in lists"
    :key="order"
  >
    <div
      v-if="list.count > 1"
      :class="[props.classes.dotList, list.className]"
      :style="{ visibility: isPlaceholder ? 'hidden' : undefined }"
    >
      <button
        v-for="(_, index) in list.count"
        :key="index"
        type="button"
        :aria-current="index === getCurrent(list.count) ? 'true' : undefined"
        :aria-label="String(index + 1)"
        :class="getDotClass(index, getCurrent(list.count))"
        @click.stop="props.onSelect(index)"
      ></button>
    </div>
  </template>
</template>
