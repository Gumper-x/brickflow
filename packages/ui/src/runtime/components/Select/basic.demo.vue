<script lang="ts">
  export const uiDemo = {
    description:
      'Controlled mode with `value` + `onChange`, uncontrolled mode with `v-model`, number values and custom `valueKey` / `labelKey`. Disabled options are skipped by the keyboard.',
    title: 'Value and options',
  }
</script>

<script setup lang="ts">
  import { ref } from 'vue'

  import { demoCurrencies } from './demo-data'
  import Select from './index.vue'

  const currency = ref<null | number | string>('EUR')
  const modelCurrency = ref<null | number | string>(null)
  const amount = ref<null | number | string>(50)
  const amounts = [10, 25, 50, 100, 250].map((value) => ({ title: `${value} USD`, value }))
  const plans = [
    { id: 'free', name: 'Free' },
    { id: 'pro', name: 'Pro' },
    { id: 'team', name: 'Team' },
  ]
  const plan = ref<null | number | string>('pro')
</script>

<template>
  <div class="grid grid-cols-2 gap-4 mb:grid-cols-1">
    <div class="grid gap-1">
      <Select
        :options="demoCurrencies"
        :value="currency"
        label="Controlled"
        placeholder="Choose currency"
        @change="currency = $event"
      />
      <p class="text-xs text-zinc-500">value: {{ currency }}</p>
    </div>

    <div class="grid gap-1">
      <Select
        v-model="modelCurrency"
        :options="demoCurrencies"
        label="v-model"
        placeholder="Choose currency"
      />
      <p class="text-xs text-zinc-500">modelValue: {{ modelCurrency ?? 'null' }}</p>
    </div>

    <div class="grid gap-1">
      <Select
        v-model="amount"
        :options="amounts"
        label="Number values"
      />
      <p class="text-xs text-zinc-500">typeof: {{ typeof amount }} · {{ amount }}</p>
    </div>

    <div class="grid gap-1">
      <Select
        v-model="plan"
        :options="plans"
        valueKey="id"
        labelKey="name"
        label="valueKey / labelKey"
      />
      <p class="text-xs text-zinc-500">plan: {{ plan }}</p>
    </div>
  </div>
</template>
