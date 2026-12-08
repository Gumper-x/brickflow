<script lang="ts">
  export const uiDemo = {
    description: 'Moves by itself and pauses on hover, keyboard focus and drag.',
    title: 'Autoplay',
  }
</script>

<script lang="ts" setup>
  import Slider from './index.vue'

  const slideList = Array.from({ length: 4 }, (_, index) => index + 1)
</script>

<template>
  <div class="flex w-full flex-col gap-6">
    <div>
      <code class="mb-2 block">autoplay 3000</code>
      <Slider
        :slideList="slideList"
        :gap="12"
        :autoplay="3000"
        loop
        dots
      >
        <template #slide="{ slide }">
          <div class="flex h-28 items-center justify-center rounded-2xl bg-slate-700 text-2xl text-slate-200">
            {{ slide }}
          </div>
        </template>
      </Slider>
    </div>
    <div>
      <code class="mb-2 block">disableAutoplayAfterInteract</code>
      <Slider
        :slideList="slideList"
        :gap="12"
        :autoplay="3000"
        disableAutoplayAfterInteract
        loop
        dots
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
