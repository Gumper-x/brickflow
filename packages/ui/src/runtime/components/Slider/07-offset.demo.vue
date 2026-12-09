<script lang="ts">
  export const uiDemo = {
    description: 'A fraction in visibleCount shows a part of the next slide.',
    title: 'Right offset',
  }
</script>

<script lang="ts" setup>
  import Slider from './index.vue'

  const slideList = Array.from({ length: 8 }, (_, index) => index + 1)
</script>

<template>
  <div class="flex w-full flex-col gap-6">
    <div>
      <code class="mb-2 block">visibleCount 1.2</code>
      <Slider
        :slideList="slideList"
        :gap="12"
        :visibleCount="1.2"
      >
        <template #slide="{ slide }">
          <div class="flex h-28 items-center justify-center rounded-2xl bg-slate-700 text-2xl text-slate-200">
            {{ slide }}
          </div>
        </template>
      </Slider>
    </div>
    <div>
      <code class="mb-2 block">visibleCount 3.5</code>
      <Slider
        :slideList="slideList"
        :gap="12"
        :visibleCount="3.5"
      >
        <template #slide="{ slide }">
          <div class="flex h-28 items-center justify-center rounded-2xl bg-slate-700 text-2xl text-slate-200">
            {{ slide }}
          </div>
        </template>
      </Slider>
    </div>
    <div>
      <code class="mb-2 block">visibleCount 4, 1.2 on phones</code>
      <Slider
        :slideList="slideList"
        :gap="12"
        :visibleCount="{ dk: 4, mb: 1.2 }"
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
