<script lang="ts">
  export const uiDemo = {
    description: 'The dropdown is teleported above the dialog. On mobile the sheet stacks on top of the dialog.',
    title: 'Inside a dialog',
  }
</script>

<script setup lang="ts">
  import { defineAsyncComponent } from 'vue'

  import { useDialog } from '../../composables/useDialog'
  import Button from '../Button/index.vue'

  const dialog = useDialog()
  const LazyDemoDialog = defineAsyncComponent(() => import('./DemoDialog.vue'))
</script>

<template>
  <div class="flex flex-wrap gap-2">
    <Button @click="dialog.open(LazyDemoDialog, {})">Open dialog</Button>
  </div>
</template>
