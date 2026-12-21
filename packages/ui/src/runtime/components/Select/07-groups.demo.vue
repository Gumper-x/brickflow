<script lang="ts">
  export const uiDemo = {
    description:
      'Options with a `group` field are grouped (rename the field with `groupKey`), `groupTitles` maps a group key to its header title, the `group({ group, title })` slot renders the header. `searchGroups` makes search match group titles too. `maxHeight` limits the list (number is px). `withClose` adds a close button to the dialog.',
    title: 'Groups and max height',
  }
</script>

<script setup lang="ts">
  import { ref } from 'vue'

  import Select from './index.vue'

  const cities = [
    { group: 'ua', title: 'Kyiv', value: 'kyiv' },
    { group: 'pl', title: 'Warsaw', value: 'warsaw' },
    { group: 'ua', title: 'Lviv', value: 'lviv' },
    { group: 'pl', title: 'Krakow', value: 'krakow' },
    { group: 'ua', title: 'Odesa', value: 'odesa' },
    { group: 'de', title: 'Berlin', value: 'berlin' },
    { group: 'de', title: 'Munich', value: 'munich' },
  ]
  const countries = { de: 'Germany', pl: 'Poland', ua: 'Ukraine' }
  const city = ref<null | number | string>('lviv')
</script>

<template>
  <div class="grid grid-cols-2 gap-4 mb:grid-cols-1">
    <Select
      v-model="city"
      :options="cities"
      :maxHeight="100"
      :groupTitles="countries"
      label="groupTitles + searchGroups + maxHeight"
      searchPlaceholder="Search city or country"
      title="City"
      searchGroups
      searchable
      withClose
    />
    <Select
      v-model="city"
      :options="cities"
      :groupTitles="countries"
      label="group slot"
      maxHeight="12rem"
      title="City"
    >
      <template #group="{ group, title }">
        <span class="tracking-wide uppercase">{{ title }}</span>
        <span class="text-plain-600 ml-1">{{ group }}</span>
      </template>
    </Select>
  </div>
</template>
