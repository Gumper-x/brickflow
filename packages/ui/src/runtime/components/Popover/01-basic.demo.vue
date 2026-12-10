<script lang="ts">
  export const uiDemo = {
    description:
      'Opens next to the trigger. Closes on a click outside and on Escape. Near the bottom of the screen it flips up.',
    title: 'Placement',
  }
</script>

<script setup lang="ts">
  import { ref } from 'vue'

  import Button from '../Button/index.vue'
  import Popover from './index.vue'

  const placements = ['bottom-start', 'bottom-end', 'top-start', 'top-end', 'right-start', 'left-start'] as const
  const triggers = ref<Record<string, HTMLElement | null>>({})
  const openPlacement = ref<null | string>(null)

  function setTrigger(placement: string, element: unknown): void {
    triggers.value[placement] = (element as null | { $el?: HTMLElement })?.$el ?? null
  }
</script>

<template>
  <div class="flex flex-wrap gap-3">
    <template
      v-for="placement in placements"
      :key="placement"
    >
      <Button
        :ref="(element) => setTrigger(placement, element)"
        @click="openPlacement = openPlacement === placement ? null : placement"
      >
        {{ placement }}
      </Button>
      <Popover
        :open="openPlacement === placement"
        :reference="triggers[placement] ?? null"
        :placement="placement"
        @update:open="openPlacement = $event ? placement : null"
      >
        <p class="text-sm text-zinc-300">Any content: text, links, a form or a list.</p>
      </Popover>
    </template>
  </div>
</template>
