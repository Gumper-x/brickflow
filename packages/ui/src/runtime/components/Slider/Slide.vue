<script setup lang="ts">
  import { computed } from 'vue'

  interface SliderState {
    getLoopPosition: (position: number) => number
    getSlideStyle: (position: number, order: number) => Record<string, number | string | undefined>
    isInactive: (position: number) => boolean
    reveal: (position: number) => void
  }

  const props = defineProps<{
    order: number
    position: number
    state: SliderState
  }>()

  const currentPosition = computed(() => props.state.getLoopPosition(props.position))
  const isInactive = computed(() => props.state.isInactive(currentPosition.value))
  const style = computed(() => props.state.getSlideStyle(currentPosition.value, props.order))

  function handleFocus(event: FocusEvent): void {
    if ((event.target as HTMLElement).matches(':focus-visible')) {
      props.state.reveal(currentPosition.value)
    }
  }
</script>

<template>
  <div
    :class="[UI_STYLE.slide, isInactive && UI_STYLE.slideInactive]"
    :style="style"
    @focusin="handleFocus"
  >
    <slot />
  </div>
</template>
