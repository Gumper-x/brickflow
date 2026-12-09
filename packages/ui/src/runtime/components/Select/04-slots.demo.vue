<script lang="ts">
  export const uiDemo = {
    description:
      'Slots `leading`, `trailing`, `value`, `option` and `empty({ query })`. They work in the popover and in the dialog.',
    title: 'Slots',
  }
</script>

<script setup lang="ts">
  import { ref } from 'vue'

  import Select from './index.vue'

  const currencies = [
    { symbol: '$', title: 'US Dollar', value: 'USD' },
    { symbol: '€', title: 'Euro', value: 'EUR' },
    { symbol: '₴', title: 'Ukrainian Hryvnia', value: 'UAH' },
    { symbol: '£', title: 'British Pound', value: 'GBP' },
  ]
  const currency = ref<null | number | string>('UAH')
</script>

<template>
  <div class="grid grid-cols-2 gap-4 mb:grid-cols-1">
    <Select
      v-model="currency"
      :options="currencies"
      label="value + option + empty"
      searchPlaceholder="Search"
      title="Currency"
      searchable
    >
      <template #value="{ option }">
        <span class="text-zinc-400">{{ option.symbol }}</span>
        {{ option.title }}
      </template>
      <template #option="{ option, selected }">
        <span class="w-4 text-zinc-400">{{ option.symbol }}</span>
        <span class="flex-1 truncate">{{ option.title }}</span>
        <span
          v-if="!selected"
          class="text-xs text-zinc-500"
        >
          {{ option.value }}
        </span>
      </template>
      <template #empty="{ query }">
        <p class="px-3 py-2 text-sm text-zinc-500">Nothing matches “{{ query }}”</p>
      </template>
    </Select>
    <Select
      v-model="currency"
      :options="currencies"
      label="leading + trailing"
      title="Currency"
    >
      <template #leading>
        <span class="text-zinc-400">{{ currencies.find((item) => item.value === currency)?.symbol }}</span>
      </template>
      <template #trailing>
        <span class="rounded bg-indigo-900 px-1.5 text-xs text-indigo-300">new</span>
      </template>
    </Select>
  </div>
</template>
