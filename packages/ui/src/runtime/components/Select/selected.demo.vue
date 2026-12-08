<script lang="ts">
  export const uiDemo = {
    description:
      '`selectedMode` replaces `showSelected` / `showSelectedFirst`; `showCheck` replaces `showChecked`. Defaults come from `uiConfig.select`.',
    title: 'Selected option in the list',
  }
</script>

<script setup lang="ts">
  import { ref } from 'vue'

  import { demoCurrencies } from './demo-data'
  import Select from './index.vue'

  const value = ref<null | number | string>('GBP')
  const modes = ['show', 'hide', 'first'] as const
</script>

<template>
  <div class="grid grid-cols-4 gap-4 mb:grid-cols-1">
    <Select
      v-for="mode in modes"
      :key="mode"
      v-model="value"
      :options="demoCurrencies"
      :selectedMode="mode"
      :label="`selectedMode: ${mode}`"
    />
    <Select
      v-model="value"
      :options="demoCurrencies"
      :showCheck="false"
      label="showCheck: false"
    />
  </div>
</template>
