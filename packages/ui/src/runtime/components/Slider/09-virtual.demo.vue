<script lang="ts">
  export const uiDemo = {
    description: '1000 slides, but only the visible ones and their neighbors are in the document.',
    title: 'Virtual',
  }
</script>

<script lang="ts" setup>
  import Slider from './index.vue'

  const slideList = Array.from({ length: 1000 }, (_, index) => index + 1)
</script>

<template>
  <div class="flex w-full flex-col gap-6">
    <div>
      <code class="mb-2 block">virtual</code>
      <Slider
        :slideList="slideList"
        :gap="12"
        :slideMinSize="120"
        virtual
      >
        <template #slide="{ slide }">
          <div class="flex h-28 items-center justify-center rounded-2xl bg-slate-700 text-2xl text-slate-200">
            {{ slide }}
          </div>
        </template>
      </Slider>
    </div>
    <div>
      <code class="mb-2 block">defaultIndex 500, loop</code>
      <Slider
        :slideList="slideList"
        :gap="12"
        :slideMinSize="120"
        :defaultIndex="500"
        virtual
        loop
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
