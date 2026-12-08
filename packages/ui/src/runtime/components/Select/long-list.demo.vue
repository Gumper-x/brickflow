<script lang="ts">
  export const uiDemo = {
    description:
      'About 250 countries. Options render only while the list is open. Try the keyboard: arrows, Home/End, Enter, Escape, Tab.',
    title: 'Long list and keyboard',
  }
</script>

<script setup lang="ts">
  import { ref } from 'vue'

  import { createDemoCountries } from './demo-data'
  import Select from './index.vue'

  const countries = createDemoCountries()
  const country = ref<null | number | string>('UA')
</script>

<template>
  <div class="grid grid-cols-2 gap-4 mb:grid-cols-1">
    <Select
      v-model="country"
      :options="countries"
      :label="`${countries.length} countries`"
      title="Country"
      closeLabel="Close"
      searchPlaceholder="Search"
      emptyText="No data found"
      searchable
    >
      <template #value="{ option }">{{ option.flag }} {{ option.title }}</template>
      <template #option="{ option }">{{ option.flag }} {{ option.title }}</template>
    </Select>
    <Select
      v-model="country"
      :options="countries"
      label="Without search"
      title="Country"
      closeLabel="Close"
      selectedMode="first"
    />
  </div>
</template>
