<script lang="ts">
  export const uiDemo = {
    description: 'The list has no end in both directions. The buttons use the methods of the slider ref.',
    title: 'Loop',
  }
</script>

<script lang="ts" setup>
  import { useTemplateRef } from 'vue'

  import Button from '../Button/index.vue'
  import Slider from './index.vue'

  const slideList = [1, 2, 3, 4, 5, 6]
  const sliderRef = useTemplateRef('slider')
</script>

<template>
  <div class="flex w-full flex-col gap-3">
    <Slider
      ref="slider"
      :slideList="slideList"
      :gap="12"
      :visibleCount="3"
      loop
    >
      <template #slide="{ slide }">
        <div class="flex h-28 items-center justify-center rounded-2xl bg-slate-700 text-2xl text-slate-200">
          {{ slide }}
        </div>
      </template>
    </Slider>
    <div class="flex items-center gap-3">
      <Button
        size="sm"
        @click="sliderRef?.prevSlide()"
      >
        Prev
      </Button>
      <Button
        size="sm"
        @click="sliderRef?.nextSlide()"
      >
        Next
      </Button>
      <span class="text-sm text-slate-400">Slide {{ (sliderRef?.currentFirstIndex ?? 0) + 1 }}</span>
    </div>
  </div>
</template>
