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
      /** Hover mode: delay in ms before closing after the pointer or focus leaves the trigger and the panel. */
      closeDelay?: number
      /** Hover mode: delay in ms before opening, so a pointer passing over the trigger does not flash the panel. */
      openDelay?: number
      placement?:
        | 'bottom'
        | 'bottom-end'
        | 'bottom-start'
        | 'left'
        | 'left-end'
        | 'left-start'
        | 'right'
        | 'right-end'
        | 'right-start'
        | 'top'
        | 'top-end'
        | 'top-start'
      reference: HTMLElement | null
      size?: PopoverSize
      /**
       * `manual`: the parent controls `open`.
       * `hover`: opens on mouse hover and keyboard focus of `reference`, toggles on tap for touch.
       */
      trigger?: 'hover' | 'manual'
      variant?: PopoverVariant
    }>(),
    {
      closeDelay: 200,
      openDelay: 0,
      placement: 'bottom-start',
      size: UI_CONFIG.sizeDefault,
      trigger: 'manual',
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

  const enterFromClass = `${UI_STYLE.animation.hidden} transition-none!`

  /** Set while `close` returns focus to the trigger, so hover mode does not reopen on that focus. */
  let restoringFocus = false

  function close(focusReference = false): void {
    clearHoverTimer()
    open.value = false
    if (focusReference) {
      restoringFocus = true
      props.reference?.focus({ preventScroll: true })
      restoringFocus = false
    }
  }

  /**
   * Hover mode. One timer for both directions: entering the trigger or the panel cancels
   * a pending close, so the pointer can cross the gap to the panel and scroll it.
   */
  let hoverTimer: ReturnType<typeof setTimeout> | undefined
  let lastPointerType = ''

  function clearHoverTimer(): void {
    if (hoverTimer !== undefined) {
      clearTimeout(hoverTimer)
      hoverTimer = undefined
    }
  }

  function getStableRect(reference: HTMLElement): DOMRect {
    const rect = reference.getBoundingClientRect()
    const style = getComputedStyle(reference)
    const matrix = new DOMMatrixReadOnly(style.transform)
    const [scaleX = 1, scaleY = scaleX] = style.scale === 'none' ? [] : style.scale.split(' ').map(Number)
    const x = matrix.a * scaleX
    const y = matrix.d * scaleY
    if (
      matrix.b !== 0 ||
      matrix.c !== 0 ||
      x <= 0 ||
      y <= 0 ||
      !reference.offsetWidth ||
      !reference.offsetHeight
    ) {
      return rect
    }
    const [originX = 0, originY = 0] = style.transformOrigin.split(' ').map(Number.parseFloat)
    const width = rect.width / x
    const height = rect.height / y
    return new DOMRect(
      rect.x + (originX / reference.offsetWidth) * (rect.width - width),
      rect.y + (originY / reference.offsetHeight) * (rect.height - height),
      width,
      height,
    )
  }

  function isInside(node: EventTarget | null): boolean {
    return node instanceof Node && Boolean(props.reference?.contains(node) || floatingRef.value?.contains(node))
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

  function onHoverEnter(event: PointerEvent): void {
    if (props.trigger === 'hover' && event.pointerType === 'mouse') {
      scheduleOpen(true)
    }
  }

  function onHoverFocusOut(event: FocusEvent): void {
    if (props.trigger === 'hover' && !isInside(event.relatedTarget)) {
      scheduleOpen(false)
    }
  }

  function onHoverLeave(event: PointerEvent): void {
    if (props.trigger === 'hover' && event.pointerType === 'mouse') {
      scheduleOpen(false)
    }
  }

  function onReferenceClick(): void {
    // Touch and pen have no hover: a tap toggles. A tap outside closes via `onDocumentPointerDown`.
    if (lastPointerType && lastPointerType !== 'mouse') {
      clearHoverTimer()
      open.value = !open.value
    }
    lastPointerType = ''
  }

  function onReferenceFocusIn(event: FocusEvent): void {
    // Only keyboard focus: a tap or a click also focuses the trigger and is handled separately.
    if (!restoringFocus && event.target instanceof Element && event.target.matches(':focus-visible')) {
      scheduleOpen(true)
    }
  }

  function onReferencePointerDown(event: PointerEvent): void {
    lastPointerType = event.pointerType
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

  function scheduleOpen(value: boolean): void {
    clearHoverTimer()
    if (open.value === value) {
      return
    }
    const delay = value ? props.openDelay : props.closeDelay
    if (delay <= 0) {
      open.value = value
      return
    }
    hoverTimer = setTimeout(() => {
      hoverTimer = undefined
      open.value = value
    }, delay)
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
    const stableReference = { contextElement: reference, getBoundingClientRect: () => getStableRect(reference) }
    const { middlewareData, placement, x, y } = await computePosition(stableReference, floating, {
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
    // Opened or closed from outside (Escape, click outside, the parent): drop a pending hover change.
    clearHoverTimer()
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

  watch(
    [() => props.reference, () => props.trigger],
    ([reference, trigger], _previous, onCleanup) => {
      if (!reference || trigger !== 'hover') {
        return
      }
      reference.addEventListener('pointerenter', onHoverEnter)
      reference.addEventListener('pointerleave', onHoverLeave)
      reference.addEventListener('pointerdown', onReferencePointerDown)
      reference.addEventListener('click', onReferenceClick)
      reference.addEventListener('focusin', onReferenceFocusIn)
      reference.addEventListener('focusout', onHoverFocusOut)
      onCleanup(() => {
        clearHoverTimer()
        reference.removeEventListener('pointerenter', onHoverEnter)
        reference.removeEventListener('pointerleave', onHoverLeave)
        reference.removeEventListener('pointerdown', onReferencePointerDown)
        reference.removeEventListener('click', onReferenceClick)
        reference.removeEventListener('focusin', onReferenceFocusIn)
        reference.removeEventListener('focusout', onHoverFocusOut)
      })
    },
    { immediate: true },
  )

  onMounted(() => {
    mounted.value = true
    if (open.value) {
      document.addEventListener('pointerdown', onDocumentPointerDown, true)
      window.addEventListener('keydown', onWindowKeydown, true)
    }
  })

  onBeforeUnmount(() => {
    clearHoverTimer()
    removeListeners()
  })

  defineExpose({ close, el: floatingRef })
</script>

<template>
  <Teleport
    v-if="mounted"
    to="body"
  >
    <Transition
      :enterActiveClass="UI_STYLE.animation.enterActive"
      :enterFromClass="enterFromClass"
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
        @focusout="onHoverFocusOut"
        @pointerenter="onHoverEnter"
        @pointerleave="onHoverLeave"
      >
        <slot :close="close" />
      </div>
    </Transition>
  </Teleport>
</template>
