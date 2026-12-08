<script lang="ts">
  export const uiDemo = {
    description: '`rules` work like in `Input`: errors appear after the first submit and register with `Form`.',
    title: 'Form, validation and states',
  }
</script>

<script setup lang="ts">
  import { ref } from 'vue'

  import { rule, type Rule } from '../../utils/rules'
  import Button from '../Button/index.vue'
  import Form from '../Form/index.vue'
  import { demoCurrencies } from './demo-data'
  import Select from './index.vue'

  const currency = ref<null | number | string>(null)
  const notEuro: Rule<null | number | string> = (value) => value !== 'EUR' || 'Euro is not supported here'
  const rules = [rule.required<null | number | string>(), notEuro]
  const submitted = ref(false)
</script>

<template>
  <div class="grid gap-6">
    <Form
      class="grid gap-3"
      @submit="submitted = true"
    >
      <Select
        :value="currency"
        :options="demoCurrencies"
        :rules="rules"
        label="Currency"
        placeholder="Choose currency"
        description="Required, and not EUR"
        required
        @change="
          (value) => {
            currency = value
            submitted = false
          }
        "
      />
      <Button
        class="self-start"
        type="submit"
      >
        Submit
      </Button>
      <p
        v-if="submitted"
        class="text-sm text-green-400"
        role="status"
      >
        Passed: {{ currency }}
      </p>
    </Form>

    <div class="grid grid-cols-3 gap-4 mb:grid-cols-1">
      <Select
        :options="demoCurrencies"
        value="USD"
        label="Disabled"
        disabled
      />
      <Select
        :options="demoCurrencies"
        value="USD"
        label="Readonly"
        readonly
      />
      <Select
        :options="demoCurrencies"
        value="USD"
        label="Loading"
        loading
      />
      <Select
        :options="demoCurrencies"
        :value="null"
        label="External error"
        descriptionError="Server says no"
        placeholder="Choose"
      />
    </div>
  </div>
</template>
