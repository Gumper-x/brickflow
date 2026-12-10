<script lang="ts">
  export const uiDemo = {
    description:
      'The popover follows the trigger while the container scrolls and closes when the trigger leaves the visible area.',
    title: 'Scroll container',
  }
</script>

<script setup lang="ts">
  import { ref } from 'vue'

  import Button from '../Button/index.vue'
  import Popover from './index.vue'

  const open = ref(false)
  const trigger = ref<null | { $el?: HTMLElement }>(null)
</script>

<template>
  <div class="h-48 w-full overflow-y-auto rounded-xl border border-dashed border-zinc-800 p-4">
    <div class="flex h-120 flex-col justify-center">
      <Button
        ref="trigger"
        class="self-start"
        @click="open = !open"
      >
        Open and scroll
      </Button>
      <Popover
        v-model:open="open"
        :reference="trigger?.$el ?? null"
      >
        <p class="text-sm text-zinc-300">Scroll the container: the popover follows the button.</p>
      </Popover>
    </div>
  </div>
</template>
