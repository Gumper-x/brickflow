<script lang="ts">
  export const uiDemo = {
    description:
      'Slots `value`, `option`, `leading`, `trailing`, `header`, `footer({ close })` and `empty({ query })`.',
    title: 'Slots',
  }
</script>

<script setup lang="ts">
  import { ref } from 'vue'

  import { firstIconName } from '#brickflow-ui'

  import { createDemoCountries, demoCurrencies } from './demo-data'
  import Select from './index.vue'

  const countries = createDemoCountries().slice(0, 30)
  const country = ref<null | number | string>(countries[3]?.value ?? null)
  const currency = ref<null | number | string>('UAH')
</script>

<template>
  <div class="grid grid-cols-2 gap-4 mb:grid-cols-1">
    <Select
      v-model="country"
      :options="countries"
      label="value + option + empty"
      searchPlaceholder="Search"
      searchable
    >
      <template #value="{ option }">
        <span aria-hidden="true">{{ option.flag }}</span>
        <span class="truncate">{{ option.title }}</span>
      </template>
      <template #option="{ option, selected }">
        <span aria-hidden="true">{{ option.flag }}</span>
        <span class="flex-1 truncate">{{ option.title }}</span>
        <span
          v-if="!selected"
          class="text-xs text-zinc-500"
        >
          {{ option.code }}
        </span>
      </template>
      <template #empty="{ query }">
        <p class="px-3 py-2 text-sm text-zinc-500">No country matches “{{ query }}”</p>
      </template>
    </Select>

    <Select
      v-model="currency"
      :options="demoCurrencies"
      label="leading + trailing + header + footer"
    >
      <template #leading>
        <span class="text-zinc-400">{{ demoCurrencies.find((item) => item.value === currency)?.symbol }}</span>
      </template>
      <template #trailing>
        <span class="rounded bg-indigo-900 px-1.5 text-xs text-indigo-300">new</span>
      </template>
      <template #header>
        <p class="px-3 pb-1.5 text-xs text-zinc-500">Header: wallet currency</p>
      </template>
      <template #footer="{ close }">
        <button
          class="mx-1.5 mt-1.5 rounded-lg px-2.5 py-2 text-left text-sm text-indigo-400 hover:bg-zinc-800"
          type="button"
          @click="close"
        >
          Footer: close
        </button>
      </template>
    </Select>

    <Select
      v-model="currency"
      :options="demoCurrencies"
      :icon="firstIconName"
      label="icon prop"
    />
  </div>
</template>
