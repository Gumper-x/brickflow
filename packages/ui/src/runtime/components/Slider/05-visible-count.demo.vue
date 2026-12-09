<script lang="ts">
  export const uiDemo = {
    description: 'How many slides are visible, for all screens or per screen.',
    title: 'Visible count',
  }
</script>

<script lang="ts" setup>
  import Slider from './index.vue'

  const slideList = Array.from({ length: 12 }, (_, index) => index + 1)
</script>

<template>
  <div class="flex w-full flex-col gap-6">
    <div>
      <code class="mb-2 block">visibleCount 2</code>
      <Slider
        :slideList="slideList"
        :gap="12"
        :visibleCount="2"
      >
        <template #slide="{ slide }">
          <div class="flex h-28 items-center justify-center rounded-2xl bg-slate-700 text-2xl text-slate-200">
            {{ slide }}
          </div>
        </template>
      </Slider>
    </div>
    <div>
      <code class="mb-2 block">visibleCount 5, 4, 3, 2, 1 per screen</code>
      <Slider
        :slideList="slideList"
        :gap="12"
        :visibleCount="{ dk: 5, lp: 4, tb: 3, mb: 2, ms: 1 }"
      >
        <template #slide="{ slide }">
          <div class="flex h-28 items-center justify-center rounded-2xl bg-slate-700 text-2xl text-slate-200">
            {{ slide }}
          </div>
        </template>
      </Slider>
    </div>
  </div>
</template>
