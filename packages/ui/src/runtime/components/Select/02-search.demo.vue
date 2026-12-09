<script lang="ts">
  export const uiDemo = {
    description:
      '`searchable` adds a `BrickInput` above the options. It matches the label and the value, ignoring case.',
    title: 'Search',
  }
</script>

<script setup lang="ts">
  import { ref } from 'vue'

  import Select from './index.vue'

  const names = new Intl.DisplayNames(['en'], { type: 'region' })
  const countries = ['UA', 'PL', 'DE', 'FR', 'ES', 'IT', 'GB', 'US', 'CA', 'JP', 'KR', 'BR', 'AR', 'NL', 'SE']
    .map((code) => ({ title: names.of(code) ?? code, value: code }))
    .sort((a, b) => a.title.localeCompare(b.title))
  const country = ref<null | number | string>(null)
</script>

<template>
  <div class="grid gap-4">
    <Select
      v-model="country"
      :options="countries"
      label="Title or code"
      class="max-w-sm"
      placeholder="Country"
      searchPlaceholder="Search"
      emptyText="No data found"
      title="Country"
      searchable
    />
  </div>
</template>
