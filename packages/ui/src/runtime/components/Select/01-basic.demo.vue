<script lang="ts">
  export const uiDemo = {
    description:
      'Controlled `value` + `onChange` or `v-model`. `valueKey` and `labelKey` pick the fields. On desktop the list opens in a popover, on mobile in a dialog (`uiConfig.select.placement`).',
    title: 'Value and options',
  }
</script>

<script setup lang="ts">
  import { ref } from 'vue'

  import Select from './index.vue'

  const currencies = [
    { title: 'US Dollar', value: 'USD' },
    { title: 'Euro', value: 'EUR' },
    { title: 'Ukrainian Hryvnia', value: 'UAH' },
    { disabled: true, title: 'Bitcoin (unavailable)', value: 'BTC' },
  ]
  const plans = [
    { id: 1, name: 'Free' },
    { id: 2, name: 'Pro' },
    { id: 3, name: 'Team' },
  ]
  const currency = ref<null | number | string>('EUR')
  const plan = ref<null | number | string>(2)
</script>

<template>
  <div class="grid grid-cols-2 gap-4 mb:grid-cols-1">
    <div class="grid gap-1">
      <Select
        :value="currency"
        :options="currencies"
        label="Controlled"
        placeholder="Choose currency"
        title="Currency"
        @change="currency = $event"
      />
      <p class="text-xs text-zinc-500">value: {{ currency }}</p>
    </div>
    <div class="grid gap-1">
      <Select
        v-model="plan"
        :options="plans"
        valueKey="id"
        labelKey="name"
        label="v-model, valueKey / labelKey"
        title="Plan"
      />
      <p class="text-xs text-zinc-500">value: {{ plan }}</p>
    </div>
  </div>
</template>
