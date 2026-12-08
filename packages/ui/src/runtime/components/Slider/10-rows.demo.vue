<script lang="ts">
  export const uiDemo = {
    description: 'Every column holds several slides, filled from top to bottom.',
    title: 'Rows',
  }
</script>

<script lang="ts" setup>
  import Slider from './index.vue'

  const slideList = Array.from({ length: 36 }, (_, index) => index + 1)
</script>

<template>
  <div class="flex w-full flex-col gap-6">
    <div>
      <code class="mb-2 block">multiRowCount 2</code>
      <Slider
        :slideList="slideList"
        :gap="12"
        :visibleCount="4"
        :multiRowCount="2"
      >
        <template #slide="{ slide }">
          <div class="flex h-20 items-center justify-center rounded-2xl bg-slate-700 text-2xl text-slate-200">
            {{ slide }}
          </div>
        </template>
      </Slider>
    </div>
    <div>
      <code class="mb-2 block">multiRowCount 3</code>
      <Slider
        :slideList="slideList"
        :gap="12"
        :visibleCount="4"
        :multiRowCount="3"
      >
        <template #slide="{ slide }">
          <div class="flex h-20 items-center justify-center rounded-2xl bg-slate-700 text-2xl text-slate-200">
            {{ slide }}
          </div>
        </template>
      </Slider>
    </div>
  </div>
</template>
