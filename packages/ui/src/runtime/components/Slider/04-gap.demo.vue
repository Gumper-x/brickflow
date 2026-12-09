<script lang="ts">
  export const uiDemo = {
    description: 'One value or a value per screen. A missing screen takes the value of the larger one.',
    title: 'Gap',
  }
</script>

<script lang="ts" setup>
  import Slider from './index.vue'

  const slideList = Array.from({ length: 8 }, (_, index) => index + 1)
</script>

<template>
  <div class="flex w-full flex-col gap-6">
    <div>
      <code class="mb-2 block">gap 0</code>
      <Slider
        :slideList="slideList"
        :gap="0"
        :visibleCount="4"
      >
        <template #slide="{ slide }">
          <div class="flex h-28 items-center justify-center rounded-2xl bg-slate-700 text-2xl text-slate-200">
            {{ slide }}
          </div>
        </template>
      </Slider>
    </div>
    <div>
      <code class="mb-2 block">gap 8</code>
      <Slider
        :slideList="slideList"
        :gap="8"
        :visibleCount="4"
      >
        <template #slide="{ slide }">
          <div class="flex h-28 items-center justify-center rounded-2xl bg-slate-700 text-2xl text-slate-200">
            {{ slide }}
          </div>
        </template>
      </Slider>
    </div>
    <div>
      <code class="mb-2 block">gap 32</code>
      <Slider
        :slideList="slideList"
        :gap="32"
        :visibleCount="4"
      >
        <template #slide="{ slide }">
          <div class="flex h-28 items-center justify-center rounded-2xl bg-slate-700 text-2xl text-slate-200">
            {{ slide }}
          </div>
        </template>
      </Slider>
    </div>
    <div>
      <code class="mb-2 block">gap 32, 16 on tablets, 4 on phones</code>
      <Slider
        :slideList="slideList"
        :gap="{ dk: 32, tb: 16, mb: 4 }"
        :visibleCount="4"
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
