<script lang="ts">
  export const uiDemo = {
    description: 'Size changes the trigger, the list and the options. `ghost` replaces `withoutOutlineMobile`.',
    title: 'Sizes and variants',
  }
</script>

<script setup lang="ts">
  import { ref } from 'vue'

  import { uiConfig } from '#brickflow-ui'

  import { demoCurrencies } from './demo-data'
  import Select from './index.vue'

  const selectConfig = uiConfig.select
  const value = ref<null | number | string>('USD')
</script>

<template>
  <div class="grid gap-6">
    <div
      v-for="(_, variant) in selectConfig.variantClasses"
      :key="variant"
      class="grid grid-cols-3 items-end gap-3 mb:grid-cols-1"
    >
      <Select
        v-for="(__, size) in selectConfig.sizeClasses"
        :key="size"
        v-model="value"
        :options="demoCurrencies"
        :size="size"
        :variant="variant"
        :label="`${variant} · ${size}`"
        description="Description"
      />
    </div>
  </div>
</template>
