<script lang="ts">
  export const uiDemo = {
    description:
      'The navigation slot is placed over the slides, so the buttons need only their own position. It is hidden when all slides are visible.',
    title: 'Navigation',
  }
</script>

<script lang="ts" setup>
  import Slider from './index.vue'

  const buttonClass =
    'flex size-10 cursor-pointer items-center justify-center rounded-full bg-slate-200 text-slate-900 transition-opacity disabled:cursor-default disabled:opacity-40'
  const slideList = [1, 2, 3, 4, 5, 6]
</script>

<template>
  <div class="flex w-full flex-col gap-6">
    <div>
      <code class="mb-2 block">on top of the slides</code>
      <Slider
        :slideList="slideList"
        :gap="12"
        :visibleCount="3"
      >
        <template #slide="{ slide }">
          <div class="flex h-40 items-center justify-center rounded-2xl bg-slate-700 text-2xl text-slate-200">
            {{ slide }}
          </div>
        </template>
        <template #navigation="{ hasNextSlide, hasPrevSlide, nextSlide, prevSlide }">
          <button
            type="button"
            :class="[buttonClass, 'absolute top-1/2 left-3 -translate-y-1/2']"
            aria-label="Previous slide"
            :disabled="!hasPrevSlide"
            @click="prevSlide"
          >
            ←
          </button>
          <button
            type="button"
            :class="[buttonClass, 'absolute top-1/2 right-3 -translate-y-1/2']"
            aria-label="Next slide"
            :disabled="!hasNextSlide"
            @click="nextSlide"
          >
            →
          </button>
        </template>
      </Slider>
    </div>
    <div>
      <code class="mb-2 block">on the edges, loop</code>
      <Slider
        :slideList="slideList"
        :gap="12"
        :visibleCount="3"
        loop
      >
        <template #slide="{ slide }">
          <div class="flex h-40 items-center justify-center rounded-2xl bg-slate-700 text-2xl text-slate-200">
            {{ slide }}
          </div>
        </template>
        <template #navigation="{ nextSlide, prevSlide }">
          <button
            type="button"
            :class="[buttonClass, 'absolute top-1/2 left-0 -translate-1/2']"
            aria-label="Previous slide"
            @click="prevSlide"
          >
            ←
          </button>
          <button
            type="button"
            :class="[buttonClass, 'absolute top-1/2 right-0 translate-x-1/2 -translate-y-1/2']"
            aria-label="Next slide"
            @click="nextSlide"
          >
            →
          </button>
        </template>
      </Slider>
    </div>
    <div>
      <code class="mb-2 block">in a corner, with a counter</code>
      <Slider
        :slideList="slideList"
        :gap="12"
      >
        <template #slide="{ slide }">
          <div class="flex h-40 items-center justify-center rounded-2xl bg-slate-700 text-2xl text-slate-200">
            {{ slide }}
          </div>
        </template>
        <template #navigation="{ hasNextSlide, hasPrevSlide, index, nextSlide, prevSlide, total }">
          <div class="absolute right-3 bottom-3 flex items-center gap-2">
            <button
              type="button"
              :class="buttonClass"
              aria-label="Previous slide"
              :disabled="!hasPrevSlide"
              @click="prevSlide"
            >
              ←
            </button>
            <span class="text-sm text-slate-200">{{ index + 1 }} / {{ total }}</span>
            <button
              type="button"
              :class="buttonClass"
              aria-label="Next slide"
              :disabled="!hasNextSlide"
              @click="nextSlide"
            >
              →
            </button>
          </div>
        </template>
      </Slider>
    </div>
  </div>
</template>
