<script lang="ts">
  export const uiDemo = {
    description: 'As many slides as fit, but none smaller than the minimum size.',
    title: 'Minimum slide size',
  }
</script>

<script lang="ts" setup>
  import Slider from './index.vue'

  const slideList = Array.from({ length: 20 }, (_, index) => index + 1)
</script>

<template>
  <div class="flex w-full flex-col gap-6">
    <div>
      <code class="mb-2 block">slideMinSize 100</code>
      <Slider
        :slideList="slideList"
        :gap="12"
        :slideMinSize="100"
      >
        <template #slide="{ slide }">
          <div class="flex h-28 items-center justify-center rounded-2xl bg-slate-700 text-2xl text-slate-200">
            {{ slide }}
          </div>
        </template>
      </Slider>
    </div>
    <div>
      <code class="mb-2 block">slideMinSize 240</code>
      <Slider
        :slideList="slideList"
        :gap="12"
        :slideMinSize="240"
      >
        <template #slide="{ slide }">
          <div class="flex h-28 items-center justify-center rounded-2xl bg-slate-700 text-2xl text-slate-200">
            {{ slide }}
          </div>
        </template>
      </Slider>
    </div>
    <div>
      <code class="mb-2 block">slideMinSize 240, 120 on phones</code>
      <Slider
        :slideList="slideList"
        :gap="12"
        :slideMinSize="{ dk: 240, mb: 120 }"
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
