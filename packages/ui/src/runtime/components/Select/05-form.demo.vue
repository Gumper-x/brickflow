<script lang="ts">
  export const uiDemo = {
    description: '`rules` work like in `Input`: errors appear after the first submit and register with `Form`.',
    title: 'Form and validation',
  }
</script>

<script setup lang="ts">
  import { ref } from 'vue'

  import { rule, type Rule } from '../../utils/rules'
  import Button from '../Button/index.vue'
  import Form from '../Form/index.vue'
  import Select from './index.vue'

  const currencies = [
    { title: 'US Dollar', value: 'USD' },
    { title: 'Euro', value: 'EUR' },
    { title: 'Ukrainian Hryvnia', value: 'UAH' },
  ]
  const currency = ref<null | number | string>(null)
  const notEuro: Rule<null | number | string> = (value) => value !== 'EUR' || 'Euro is not supported here'
  const rules = [rule.required<null | number | string>(), notEuro]
  const submitted = ref(false)
</script>

<template>
  <Form
    class="grid max-w-sm gap-3"
    @submit="submitted = true"
  >
    <Select
      v-model="currency"
      :options="currencies"
      :rules="rules"
      label="Currency"
      placeholder="Choose currency"
      description="Required, and not EUR"
      title="Currency"
      required
      @change="submitted = false"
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
</template>
