<script lang="ts" setup>
  const banners = ['Banner 1', 'Banner 2', 'Banner 3']
  const games = Array.from({ length: 12 }, (_, index) => `Game ${index + 1}`)
  const levels = Array.from({ length: 1000 }, (_, index) => `Level ${index + 1}`)
</script>

<template>
  <main class="mx-auto max-w-6xl space-y-10 p-6">
    <p class="text-sm text-plain-500">
      This page is rendered on the server. Turn off JavaScript: the sliders keep the same layout and content.
    </p>
    <section data-case="banners">
      <BrickSlider
        :slideList="banners"
        :gap="16"
        :autoplay="5000"
        loop
        dots
      >
        <template #slide="{ slide }">
          <NuxtLink
            class="flex h-60 items-center justify-center rounded-2xl bg-main-900 text-2xl text-plain-200"
            to="/demo"
          >
            {{ slide }}
          </NuxtLink>
        </template>
      </BrickSlider>
    </section>
    <section data-case="screens">
      <BrickSlider
        :slideList="games"
        :gap="{ dk: 16, tb: 12, mb: 8 }"
        :visibleCount="{ dk: 5, lp: 4, tb: 3, mb: 2.2, ms: 1.2 }"
        :defaultIndex="10"
        variant="small"
        dots
      >
        <template #slide="{ slide }">
          <div class="flex h-32 items-center justify-center rounded-2xl bg-plain-800 text-plain-200">
            {{ slide }}
          </div>
        </template>
      </BrickSlider>
    </section>
    <section data-case="rows">
      <BrickSlider
        :slideList="games"
        :gap="{ dk: 16, mb: 8 }"
        :visibleCount="{ dk: 4, tb: 3, mb: 2.2 }"
        :multiRowCount="2"
      >
        <template #slide="{ slide }">
          <div class="flex h-32 items-center justify-center rounded-2xl bg-plain-800 text-plain-200">
            {{ slide }}
          </div>
        </template>
      </BrickSlider>
    </section>
    <section data-case="loop">
      <BrickSlider
        :slideList="games"
        :gap="12"
        :visibleCount="{ dk: 4, mb: 2 }"
        :defaultIndex="11"
        loop
      >
        <template #slide="{ slide }">
          <div class="flex h-32 items-center justify-center rounded-2xl bg-plain-800 text-plain-200">
            {{ slide }}
          </div>
        </template>
      </BrickSlider>
    </section>
    <section data-case="virtual">
      <BrickSlider
        :slideList="levels"
        :gap="8"
        :slideMinSize="{ dk: 140, mb: 100 }"
        :defaultIndex="500"
        virtual
      >
        <template #slide="{ slide }">
          <div class="flex h-32 items-center justify-center rounded-2xl bg-plain-800 text-plain-200">
            {{ slide }}
          </div>
        </template>
      </BrickSlider>
    </section>
    <section data-case="vertical">
      <BrickSlider
        class="h-80"
        :slideList="games"
        :gap="12"
        :slideMinSize="90"
        :defaultIndex="2"
        direction="vertical"
      >
        <template #slide="{ slide }">
          <div class="flex items-center justify-center rounded-2xl bg-plain-800 text-plain-200">{{ slide }}</div>
        </template>
      </BrickSlider>
    </section>
  </main>
</template>
