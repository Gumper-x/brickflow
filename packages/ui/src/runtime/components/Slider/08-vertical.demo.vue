<script lang="ts">
  export const uiDemo = {
    description: 'A vertical slider needs a height, because its slides divide it.',
    title: 'Vertical',
  }
</script>

<script lang="ts" setup>
  import Slider from './index.vue'

  const slideList = Array.from({ length: 8 }, (_, index) => index + 1)
</script>

<template>
  <div class="grid w-full grid-cols-2 gap-6">
    <div>
      <code class="mb-2 block">visibleCount 3</code>
      <Slider
        class="h-80"
        :slideList="slideList"
        :gap="12"
        :visibleCount="3"
        direction="vertical"
      >
        <template #slide="{ slide }">
          <div class="flex items-center justify-center rounded-2xl bg-slate-700 text-2xl text-slate-200">
            {{ slide }}
          </div>
        </template>
      </Slider>
    </div>
    <div>
      <code class="mb-2 block">slideMinSize 60, loop</code>
      <Slider
        class="h-80"
        :slideList="slideList"
        :gap="12"
        :slideMinSize="60"
        direction="vertical"
        loop
      >
        <template #slide="{ slide }">
          <div class="flex items-center justify-center rounded-2xl bg-slate-700 text-2xl text-slate-200">
            {{ slide }}
          </div>
        </template>
      </Slider>
    </div>
  </div>
</template>
