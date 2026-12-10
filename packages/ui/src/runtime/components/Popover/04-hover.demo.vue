<script lang="ts">
  export const uiDemo = {
    description:
      '`trigger="hover"` opens on mouse hover and keyboard focus, a tap toggles it on touch. It closes `closeDelay` ms (200 by default) after the pointer leaves, so the pointer can move to the panel and scroll it. `openDelay` keeps a passing pointer from flashing the panel.',
    title: 'Hover',
  }
</script>

<script setup lang="ts">
  import { ref } from 'vue'

  import { firstIconName } from '#brickflow-ui'

  import Button from '../Button/index.vue'
  import Popover from './index.vue'

  const placements = ['right-start', 'left-start', 'bottom-start', 'top'] as const
  const triggers = ref<Record<string, HTMLElement | null>>({})
  const openPlacement = ref<null | string>(null)
  const limits = Array.from({ length: 20 }, (_, index) => ({
    name: `Limit ${index + 1}`,
    value: `${(index + 1) * 100} / day`,
  }))

  function setTrigger(placement: string, element: unknown): void {
    triggers.value[placement] = (element as null | { $el?: HTMLElement })?.$el ?? null
  }
</script>

<template>
  <div class="flex flex-wrap items-center gap-3">
    <template
      v-for="placement in placements"
      :key="placement"
    >
      <Button
        :ref="(element) => setTrigger(placement, element)"
        :icon="firstIconName"
        color="plain"
        size="sm"
      >
        {{ placement }}
      </Button>
      <Popover
        :open="openPlacement === placement"
        :reference="triggers[placement] ?? null"
        :placement="placement"
        :openDelay="100"
        trigger="hover"
        @update:open="openPlacement = $event ? placement : null"
      >
        <ul class="grid max-h-48 gap-1 overflow-auto pr-1">
          <li
            v-for="limit in limits"
            :key="limit.name"
            class="flex justify-between gap-6"
          >
            <span>{{ limit.name }}</span>
            <span class="text-zinc-400">{{ limit.value }}</span>
          </li>
        </ul>
      </Popover>
    </template>
  </div>
</template>
