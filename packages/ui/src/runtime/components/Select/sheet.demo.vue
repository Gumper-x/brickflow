<script lang="ts">
  export const uiDemo = {
    description:
      'On `mb` and `ms` screens `uiConfig.select.placement` opens a bottom sheet through `useDialog`. Here `placement="sheet"` forces it on desktop: swipe down, tap the backdrop or press Escape to close.',
    title: 'Bottom sheet',
  }
</script>

<script setup lang="ts">
  import { ref } from 'vue'

  import { createDemoCountries, demoCurrencies } from './demo-data'
  import Select from './index.vue'

  const countries = createDemoCountries()
  const currency = ref<null | number | string>('EUR')
  const country = ref<null | number | string>(null)
  const unlocked = ref<null | number | string>(null)
</script>

<template>
  <div class="grid grid-cols-3 gap-4 mb:grid-cols-1">
    <Select
      v-model="currency"
      :options="demoCurrencies"
      label="Sheet"
      title="Currency"
      closeLabel="Close"
      placement="sheet"
    />
    <Select
      v-model="country"
      :options="countries"
      label="Sheet with search"
      title="Country"
      closeLabel="Close"
      placeholder="Choose country"
      searchPlaceholder="Search"
      emptyText="No data found"
      placement="sheet"
      searchable
    >
      <template #header>
        <p class="pb-2 text-xs text-zinc-500">#header replaces mobileLabel</p>
      </template>
      <template #option="{ option }">
        <span aria-hidden="true">{{ option.flag }}</span>
        {{ option.title }}
      </template>
    </Select>
    <Select
      v-model="unlocked"
      :options="demoCurrencies"
      :bodyScrollLock="false"
      label="bodyScrollLock: false"
      title="Currency"
      closeLabel="Close"
      placement="sheet"
    />
  </div>
</template>
