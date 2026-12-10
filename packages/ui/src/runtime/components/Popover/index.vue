<script lang="ts">
  const UI_CONFIG = defineUiConfig<{
    offset: number
    sizeClasses: Record<string, string>
    sizeDefault: string
    variantClasses: Record<string, string>
    variantDefault: string
  }>()

  export type PopoverConfig = typeof UI_CONFIG
</script>

<script setup lang="ts">
  import { autoUpdate, computePosition, flip, hide, offset, shift, size as sizeMiddleware } from '@floating-ui/dom'
  import { twMerge } from 'tailwind-merge'
  import { computed, onBeforeUnmount, onMounted, shallowRef, useAttrs, watch } from 'vue'

  defineOptions({ inheritAttrs: false })

  const props = withDefaults(
    defineProps<{
      placement?: 'bottom-end' | 'bottom-start' | 'top-end' | 'top-start'
      reference: HTMLElement | null
      size?: PopoverSize
      variant?: PopoverVariant
    }>(),
    {
      placement: 'bottom-start',
      size: UI_CONFIG.sizeDefault,
      variant: UI_CONFIG.variantDefault,
    },
  )

  const sizeClasses = UI_CONFIG.sizeClasses
  const variantClasses = UI_CONFIG.variantClasses
  type PopoverSize = Extract<keyof typeof sizeClasses, string>
  type PopoverVariant = Extract<keyof typeof variantClasses, string>

  const open = defineModel<boolean>('open', { default: false })

  const SCREEN_PADDING = 8

  const attrs = useAttrs()
  const mounted = shallowRef(false)
  const floatingRef = shallowRef<HTMLElement | null>(null)
  /**
   * Position and sizes live in state, not in direct DOM writes:
   * a re-render (for example, hovering an option) would otherwise reset them.
   */
  const position = shallowRef<{
    availableHeight: number
    referenceWidth: number
    side: string
    x: number
    y: number
  }>()
  const floatingStyle = computed(() => {
    const value = position.value
    return {
      '--popover-available-height': value && `${value.availableHeight}px`,
      '--popover-reference-width': value && `${value.referenceWidth}px`,
      left: `${value?.x ?? 0}px`,
      position: 'fixed' as const,
      top: `${value?.y ?? 0}px`,
    }
  })

  const classes = computed(() =>
    twMerge(UI_STYLE.base, sizeClasses[props.size], variantClasses[props.variant], attrs.class as string),
  )

  function close(focusReference = false): void {
    open.value = false
    if (focusReference) {
      props.reference?.focus({ preventScroll: true })
    }
  }

  function onAfterLeave(): void {
    if (!open.value) {
      floatingRef.value = null
      position.value = undefined
    }
  }

  function onDocumentPointerDown(event: PointerEvent): void {
    const target = event.target as Node | null
    if (!target || props.reference?.contains(target) || floatingRef.value?.contains(target)) {
      return
    }
    close()
    // A click on a dialog backdrop closes only the popover, not the dialog under it.
    if (target instanceof Element && target.closest('[data-dialog-backdrop]')) {
      const stop = (clickEvent: Event): void => {
        clickEvent.stopPropagation()
        clickEvent.preventDefault()
      }
      document.addEventListener('click', stop, { capture: true, once: true })
      window.setTimeout(() => document.removeEventListener('click', stop, true), 400)
    }
  }

  function onWindowKeydown(event: KeyboardEvent): void {
    if (event.key !== 'Escape') {
      return
    }
    // Capture phase on window runs before the dialog host, so Escape closes only the popover.
    event.preventDefault()
    event.stopPropagation()
    close(true)
  }

  function removeListeners(): void {
    document.removeEventListener('pointerdown', onDocumentPointerDown, true)
    window.removeEventListener('keydown', onWindowKeydown, true)
  }

  /**
   * The popover can reopen while the previous element is still leaving; Vue then clears
   * a plain template ref when the old element unmounts. Keep the newest element instead.
   */
  function setFloatingRef(element: unknown): void {
    if (element instanceof HTMLElement) {
      floatingRef.value = element
    }
  }

  async function updatePosition(reference: HTMLElement, floating: HTMLElement): Promise<void> {
    let sizes = { availableHeight: 0, referenceWidth: 0 }
    const { middlewareData, placement, x, y } = await computePosition(reference, floating, {
      middleware: [
        offset(UI_CONFIG.offset),
        flip({ padding: SCREEN_PADDING }),
        shift({ padding: SCREEN_PADDING }),
        sizeMiddleware({
          apply({ availableHeight, rects }) {
            sizes = { availableHeight: Math.max(0, availableHeight), referenceWidth: rects.reference.width }
          },
          padding: SCREEN_PADDING,
        }),
        hide(),
      ],
      placement: props.placement,
      strategy: 'fixed',
    })
    // The reference scrolled out of the screen or its scroll container.
    if (middlewareData.hide?.referenceHidden) {
      close()
      return
    }
    position.value = { ...sizes, side: placement.split('-')[0] ?? 'bottom', x, y }
  }

  watch(open, (value) => {
    if (!mounted.value) {
      return
    }
    if (value) {
      document.addEventListener('pointerdown', onDocumentPointerDown, true)
      window.addEventListener('keydown', onWindowKeydown, true)
    } else {
      removeListeners()
    }
  })

  watch(
    [floatingRef, () => props.reference, () => props.placement],
    ([floating, reference], _previous, onCleanup) => {
      if (floating && reference) {
        onCleanup(autoUpdate(reference, floating, () => updatePosition(reference, floating)))
      }
    },
    { flush: 'post' },
  )

  onMounted(() => {
    mounted.value = true
    if (open.value) {
      document.addEventListener('pointerdown', onDocumentPointerDown, true)
      window.addEventListener('keydown', onWindowKeydown, true)
    }
  })

  onBeforeUnmount(removeListeners)

  defineExpose({ close, el: floatingRef })
</script>

<template>
  <Teleport
    v-if="mounted"
    to="body"
  >
    <Transition
      :enterActiveClass="UI_STYLE.animation.enterActive"
      :enterFromClass="UI_STYLE.animation.hidden"
      :leaveActiveClass="UI_STYLE.animation.leaveActive"
      :leaveToClass="UI_STYLE.animation.hidden"
      @afterLeave="onAfterLeave"
    >
      <div
        v-if="open && props.reference"
        v-bind="{ ...attrs, class: undefined }"
        :ref="setFloatingRef"
        :class="classes"
        :style="floatingStyle"
        :data-side="position?.side"
        data-popover
      >
        <slot :close="close" />
      </div>
    </Transition>
  </Teleport>
</template>
