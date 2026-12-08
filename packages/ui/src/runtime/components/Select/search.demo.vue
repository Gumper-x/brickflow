<script lang="ts">
  export const uiDemo = {
    description:
      'One `searchable` prop for desktop and mobile. The field is placed by `uiConfig.select.searchPlacement` in the dropdown and at the top of the sheet. `filter` replaces the default title/value filter; `filter: false` with `search` + `onSearch` is for server search.',
    title: 'Search',
  }
</script>

<script setup lang="ts">
  import { ref } from 'vue'

  import { createDemoCountries, type DemoCountry, demoCurrencies } from './demo-data'
  import Select from './index.vue'

  const countries = createDemoCountries()
  const local = ref<null | number | string>(null)
  const byTitle = ref<null | number | string>(null)
  const server = ref<null | number | string>(null)
  const serverQuery = ref('')
  const serverLoading = ref(false)
  const serverOptions = ref<DemoCountry[]>([])
  let timer: ReturnType<typeof setTimeout> | undefined

  function searchServer(query: string): void {
    serverQuery.value = query
    serverLoading.value = true
    clearTimeout(timer)
    timer = setTimeout(() => {
      const normalized = query.trim().toLowerCase()
      serverOptions.value = countries
        .filter((country) => country.title.toLowerCase().includes(normalized))
        .slice(0, 8)
      serverLoading.value = false
    }, 600)
  }

  function titleStartsWith(option: { title: string }, query: string): boolean {
    return option.title.toLowerCase().startsWith(query.trim().toLowerCase())
  }
</script>

<template>
  <div class="grid grid-cols-3 gap-4 mb:grid-cols-1">
    <Select
      v-model="local"
      :options="demoCurrencies"
      label="Title or value"
      placeholder="Type USD or dollar"
      searchPlaceholder="Search"
      emptyText="No data found"
      searchable
    />
    <Select
      v-model="byTitle"
      :options="countries"
      :filter="titleStartsWith"
      label="Title starts with"
      placeholder="Country"
      searchPlaceholder="Search"
      emptyText="No data found"
      searchable
    />
    <Select
      v-model="server"
      :options="serverOptions"
      :search="serverQuery"
      :filter="false"
      :loading="serverLoading"
      label="Server search"
      placeholder="Country"
      searchPlaceholder="Search countries"
      emptyText="Nothing found on the server"
      description="600 ms fake request"
      searchable
      @openChange="$event && !serverOptions.length && searchServer('')"
      @search="searchServer"
    />
  </div>
</template>
