<script lang="ts">
  export const uiDemo = {
    description:
      'Exposed `open` / `close` / `toggle` / `isOpen`, `v-model:open`, `onTriggerClick` with `preventDefault()` instead of `preventDropdown`, `align="end"` and per-instance `ui` classes.',
    title: 'Programmatic control and ui',
  }
</script>

<script setup lang="ts">
  import { defineAsyncComponent, ref } from 'vue'

  import { useDialog } from '../../composables/useDialog'
  import Button from '../Button/index.vue'
  import { demoCurrencies } from './demo-data'
  import Select from './index.vue'

  const dialog = useDialog()
  const LazyDemoDialog = defineAsyncComponent(() => import('./DemoDialog.vue'))
  const selectRef = ref<null | { close: () => void; isOpen: boolean; open: () => void; toggle: () => void }>(null)
  const value = ref<null | number | string>('USD')
  const isOpen = ref(false)
  const grid = ref<null | number | string>(3)
  const numbers = Array.from({ length: 12 }, (_, index) => ({ title: String(index + 1), value: index + 1 }))

  function openOwnDialog(event: Event): void {
    event.preventDefault()
    dialog.open(LazyDemoDialog, {})
  }
</script>

<template>
  <div class="grid gap-6">
    <div class="grid gap-3">
      <div class="flex flex-wrap gap-2">
        <Button
          size="sm"
          @click="selectRef?.open()"
        >
          open()
        </Button>
        <Button
          size="sm"
          color="plain"
          @click.stop="selectRef?.toggle()"
        >
          toggle()
        </Button>
        <Button
          size="sm"
          color="plain"
          @click="isOpen = !isOpen"
        >
          v-model:open = {{ isOpen }}
        </Button>
      </div>
      <Select
        ref="selectRef"
        v-model="value"
        v-model:open="isOpen"
        :options="demoCurrencies"
        class="max-w-xs"
        label="Ref + v-model:open"
      />
    </div>

    <div class="grid grid-cols-3 gap-4 mb:grid-cols-1">
      <Select
        v-model="value"
        :options="demoCurrencies"
        label="onTriggerClick → own dialog"
        @triggerClick="openOwnDialog"
      />
      <Select
        v-model="value"
        :options="demoCurrencies"
        :ui="{ list: 'w-72', trigger: 'w-fit gap-1 self-end' }"
        align="end"
        label="align end + wider list"
        :closeOnSelect="false"
        description="closeOnSelect: false"
      />
      <Select
        v-model="grid"
        :options="numbers"
        :ui="{ option: 'justify-center pr-2.5', options: 'grid grid-cols-3' }"
        :showCheck="false"
        label="ui.options: grid"
      />
    </div>
  </div>
</template>
