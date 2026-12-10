<script lang="ts">
  export const uiDemo = {
    description: 'Sizes and variants come from `uiConfig.select`, like in Input.',
    title: 'Size and variant',
  }
</script>

<script setup lang="ts">
  import { ref } from 'vue'

  import Select from './index.vue'

  const options = [
    { title: 'Small', value: 'sm' },
    { title: 'Medium', value: 'md' },
    { title: 'Large', value: 'lg' },
  ]
  const value = ref<null | number | string>('md')
</script>

<template>
  <div class="grid gap-4">
    <div
      v-for="variant in ['solid', 'ghost'] as const"
      :key="variant"
      class="grid grid-cols-3 gap-4 mb:grid-cols-1"
    >
      <Select
        v-for="size in ['sm', 'md', 'lg'] as const"
        :key="size"
        v-model="value"
        :options="options"
        :size="size"
        :variant="variant"
        :label="`${variant} · ${size}`"
      />
    </div>
  </div>
</template>
