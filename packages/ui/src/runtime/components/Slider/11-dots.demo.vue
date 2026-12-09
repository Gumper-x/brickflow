<script lang="ts">
  export const uiDemo = {
    description: 'Every variant from the config. hideDotsProgress highlights only the current dot.',
    title: 'Dots',
  }
</script>

<script lang="ts" setup>
  import { uiConfig } from '#brickflow-ui'

  import Slider from './index.vue'

  const sliderConfig = uiConfig.slider
  const slideList = [1, 2, 3, 4, 5]
</script>

<template>
  <div class="flex w-full flex-col gap-6">
    <div
      v-for="(_, variant) in sliderConfig.variantClasses"
      :key="variant"
    >
      <code class="mb-2 block">{{ variant }}</code>
      <div class="grid grid-cols-2 gap-6">
        <Slider
          v-for="hideDotsProgress in [false, true]"
          :key="String(hideDotsProgress)"
          :slideList="slideList"
          :gap="12"
          :defaultIndex="2"
          :variant="variant"
          :hideDotsProgress="hideDotsProgress"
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
  </div>
</template>
