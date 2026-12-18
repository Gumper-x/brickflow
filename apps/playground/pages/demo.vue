<script lang="ts" setup>
  import { LazyDialogExample } from '#components'

  const screen = useScreen()
  const clicks = ref(0)
  const screenReady = ref(false)

  const activeScreen = computed(() => {
    const screens = ['dk', 'lp', 'tb', 'mb', 'ms'] as const

    return screens.find((key) => screen[key]) ?? 'unknown'
  })
  const { theme } = useTheme()
  const dialog = useDialog()

  onMounted(async () => {
    await screen.ready
    screenReady.value = true
  })
</script>

<template>
  <main class="mx-auto max-w-3xl space-y-10 p-10 mb:p-6">
    <section class="space-y-4">
      <BrickButton @click="dialog.open(LazyDialogExample, { text: `Dialog №${dialog.stack.length + 1}` })">
        Open dialog
      </BrickButton>
      <BrickButton
        @click="
          dialog.open(
            LazyDialogExample,
            { text: `Dialog №${dialog.stack.length + 1} · bottom` },
            { placement: 'bottom' },
          )
        "
      >
        Open at bottom
      </BrickButton>
      <BrickButton
        @click="dialog.open(LazyDialogExample, { text: 'Fullscreen dialog' }, { placement: 'fullscreen' })"
      >
        Open fullscreen
      </BrickButton>
      <div class="flex flex-wrap items-center gap-3">
        <BrickButton
          icon="cart"
          @click="clicks += 1"
        >
          <template #leading><span aria-hidden="true">+</span></template>
          Add item
        </BrickButton>
        <BrickButton
          color="plain"
          variant="mist"
        >
          Secondary
        </BrickButton>
        <BrickButton
          color="win"
          variant="soft"
          to="/"
        >
          Link home
        </BrickButton>
        <BrickButton
          color="win"
          variant="soft"
          to="/demo"
        >
          Link demo
        </BrickButton>
        <BrickButton
          color="danger"
          variant="ghost"
          square
          aria-label="Delete"
        >
          ×
        </BrickButton>
        <BrickButton
          color="alt"
          variant="ghost"
        >
          Clicked {{ clicks }} times
        </BrickButton>
      </div>
    </section>

    <ClientOnly>{{ theme }}</ClientOnly>
    <section class="space-y-4">
      <p class="text-sm font-medium text-plain-500">useScreen</p>
      <p class="text-sm text-plain-300">
        <template v-if="screenReady">
          Active range:
          <strong>{{ activeScreen }}</strong>
        </template>
        <template v-else>Detecting screen size…</template>
      </p>
      <div class="grid gap-2 rounded-lg bg-plain-100 p-3 text-sm font-medium text-plain-700">
        TEST LINT
        <div v-if="clicks === 2">
          <p
            v-if="screen.lp"
            class="dk:hidden! tb:hidden!"
          >
            lp: 1024px–1439px
          </p>
        </div>
        <p
          v-if="screen.lp"
          class="dk:hidden! tb:hidden!"
        >
          lp: 1024px–1439px
        </p>
        <p
          v-if="screen.mb || screen.lp"
          class="dk:hidden! tb:not-mb:hidden! ms:hidden!"
        >
          mb or lp: 480px–767px, 1024px–1439px
        </p>
      </div>
    </section>
  </main>
</template>
