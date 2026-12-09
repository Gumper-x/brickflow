<script lang="ts">
  export const uiDemo = {
    description: 'Loading, loaded and empty. The skeleton and empty slots are shown exactly as they are written.',
    title: 'States',
  }
</script>

<script lang="ts" setup>
  import { ref } from 'vue'

  import Button from '../Button/index.vue'
  import Slider from './index.vue'

  const slides = [1, 2, 3, 4, 5, 6]
  const states = ['loading', 'loaded', 'empty'] as const
  const state = ref<(typeof states)[number]>('loaded')
</script>

<template>
  <div class="flex w-full flex-col gap-3">
    <div class="flex gap-3">
      <Button
        v-for="item in states"
        :key="item"
        size="sm"
        :disabled="state === item"
        @click="state = item"
      >
        {{ item }}
      </Button>
    </div>
    <Slider
      :slideList="state === 'loaded' ? slides : []"
      :loading="state === 'loading'"
      :gap="12"
      :visibleCount="3"
    >
      <template #slide="{ slide }">
        <div class="flex h-40 items-center justify-center rounded-2xl bg-slate-700 text-2xl text-slate-200">
          {{ slide }}
        </div>
      </template>
      <template #skeleton>
        <div class="grid grid-cols-3 gap-3">
          <div
            v-for="item in 3"
            :key="item"
            class="h-40 animate-pulse rounded-2xl bg-slate-800"
          ></div>
        </div>
      </template>
      <template #empty>
        <div class="flex h-40 items-center justify-center rounded-2xl bg-slate-800 text-slate-400">No slides</div>
      </template>
    </Slider>
  </div>
</template>
