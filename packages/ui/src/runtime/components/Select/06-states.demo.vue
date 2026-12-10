<script lang="ts">
  export const uiDemo = {
    description: '`disabled`, `readonly`, `loading` and an external `descriptionError`.',
    title: 'States',
  }
</script>

<script setup lang="ts">
  import Select from './index.vue'

  const options = [
    { title: 'US Dollar', value: 'USD' },
    { title: 'Euro', value: 'EUR' },
  ]
</script>

<template>
  <div class="grid grid-cols-4 gap-4 tb:grid-cols-2 mb:grid-cols-1">
    <Select
      :options="options"
      value="USD"
      label="Disabled"
      disabled
    />
    <Select
      :options="options"
      value="USD"
      label="Readonly"
      readonly
    />
    <Select
      :options="[]"
      :value="null"
      label="Loading"
      placeholder="Loading…"
      loading
    />
    <Select
      :options="options"
      :value="null"
      label="External error"
      descriptionError="Server says no"
      placeholder="Choose"
    />
  </div>
</template>
