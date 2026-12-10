<script lang="ts">
  export const uiDemo = {
    description: 'Sizes and variants come from `uiConfig.popover`, like in Button. `class` is merged last.',
    title: 'Size and variant',
  }
</script>

<script setup lang="ts">
  import { ref } from 'vue'

  import Button from '../Button/index.vue'
  import Popover from './index.vue'

  const variants = ['dark', 'light'] as const
  const sizes = ['sm', 'md', 'lg'] as const
  const triggers = ref<Record<string, HTMLElement | null>>({})
  const openKey = ref<null | string>(null)

  function setTrigger(key: string, element: unknown): void {
    triggers.value[key] = (element as null | { $el?: HTMLElement })?.$el ?? null
  }
</script>

<template>
  <div class="grid gap-3">
    <div
      v-for="variant in variants"
      :key="variant"
      class="flex flex-wrap gap-3"
    >
      <template
        v-for="size in sizes"
        :key="size"
      >
        <Button
          :ref="(element) => setTrigger(`${variant}-${size}`, element)"
          color="plain"
          size="sm"
          @click="openKey = openKey === `${variant}-${size}` ? null : `${variant}-${size}`"
        >
          {{ variant }} · {{ size }}
        </Button>
        <Popover
          :open="openKey === `${variant}-${size}`"
          :reference="triggers[`${variant}-${size}`] ?? null"
          :variant="variant"
          :size="size"
          @update:open="openKey = $event ? `${variant}-${size}` : null"
        >
          Popover {{ variant }} / {{ size }}: the width is limited by max-w from the size.
        </Popover>
      </template>
    </div>
  </div>
</template>
