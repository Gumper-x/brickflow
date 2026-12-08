<script setup lang="ts">
  import { ref } from 'vue'

  import { useDialog } from '../../composables/useDialog'
  import Button from '../Button/index.vue'
  import { createDemoCountries, demoCurrencies } from './demo-data'
  import Select from './index.vue'

  const dialog = useDialog()
  const countries = createDemoCountries()
  const currency = ref<null | number | string>(null)
  const country = ref<null | number | string>(null)
</script>

<template>
  <div class="grid min-h-0 gap-4 overflow-y-auto p-5">
    <h2 class="font-semibold">Select inside a dialog</h2>
    <p class="text-sm text-zinc-400">
      Escape and a click outside the list close only the select. A second Escape closes the dialog.
    </p>
    <Select
      v-model="currency"
      :options="demoCurrencies"
      label="Currency"
      title="Currency"
      closeLabel="Close"
      placeholder="Choose currency"
    />
    <Select
      v-model="country"
      :options="countries"
      label="Country"
      title="Country"
      closeLabel="Close"
      placeholder="Choose country"
      searchPlaceholder="Search"
      emptyText="No data found"
      searchable
    />
    <div class="h-40 rounded-xl border border-dashed border-zinc-800 p-3 text-xs text-zinc-500">
      Extra content so the dialog body can scroll: the list follows the trigger.
    </div>
    <Select
      v-model="currency"
      :options="demoCurrencies"
      label="Near the bottom (flips up)"
    />
    <Button
      color="plain"
      @click="dialog.close()"
    >
      Close dialog
    </Button>
  </div>
</template>
