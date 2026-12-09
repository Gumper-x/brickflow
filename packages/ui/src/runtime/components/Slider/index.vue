<script setup lang="ts" generic="T">
  import { twMerge } from 'tailwind-merge'
  import {
    computed,
    type CSSProperties,
    onBeforeUnmount,
    onDeactivated,
    onMounted,
    shallowRef,
    type VNode,
    watch,
  } from 'vue'

  import type { ScreenKey } from '../../composables/useScreen'

  import Dots from './Dots.vue'
  import Slide from './Slide.vue'

  const props = withDefaults(
    defineProps<{
      autoplay?: number
      defaultIndex?: number
      direction?: 'horizontal' | 'vertical'
      disableAutoplayAfterInteract?: boolean
      disabledPointerEvents?: boolean
      dots?: boolean
      gap?: SliderResponsive
      hideDotsProgress?: boolean
      loading?: boolean
      loop?: boolean
      multiRowCount?: number
      onChange?: (index: number) => void
      onSwipe?: (direction: 'next' | 'prev') => void
      slideList: T[]
      slideMinSize?: SliderResponsive
      variant?: SliderVariant
      virtual?: boolean
      virtualOverflowAmount?: number
      visibleCount?: SliderResponsive
    }>(),
    {
      autoplay: 0,
      defaultIndex: 0,
      direction: 'horizontal',
      gap: 0,
      multiRowCount: 1,
      onChange: undefined,
      onSwipe: undefined,
      slideMinSize: undefined,
      variant: undefined,
      virtualOverflowAmount: 1,
      visibleCount: 1,
    },
  )

  const UI_CONFIG = defineUiConfig<{
    serverMaxWidth: number
    variantClasses: Record<
      string,
      {
        dot: string
        dotActive: string
        dotElapsed: string
        dotList: string
      }
    >
    variantDefault: string
  }>()

  interface SliderNavigation {
    hasNextSlide: boolean
    hasPrevSlide: boolean
    index: number
    nextSlide: () => void
    prevSlide: () => void
    total: number
  }

  type SliderResponsive = number | { dk?: number; lp?: number; mb?: number; ms?: number; tb?: number }
  type SlideStyle = Record<string, number | string | undefined>

  const EPSILON = 0.001
  const SCREENS = ['dk', 'lp', 'tb', 'mb', 'ms'] as const satisfies readonly ScreenKey[]
  const SCREEN_END = { dk: Infinity, lp: 1440, mb: 768, ms: 480, tb: 1024 } as const

  interface Gesture {
    from: number
    isDragging: boolean
    last: number
    lastTime: number
    origin: number
    pointerId: number
    velocity: number
  }

  interface View {
    from: number
    to: number
  }

  const DRAG_THRESHOLD = 5
  const FLICK_VELOCITY = 0.3
  const FLICK_TIMEOUT = 100
  const SWIPE_THRESHOLD = 0.25
  const EDGE_RESISTANCE = 0.1
  const MAX_LOOP_POSITION = 200
  const EDITABLE_SELECTOR = 'input, textarea, select, [contenteditable]:not([contenteditable="false"])'

  const releasedTrackClass = twMerge(UI_STYLE.track, UI_STYLE.trackReleased)
  const variantClasses = UI_CONFIG.variantClasses
  type SliderVariant = Extract<keyof typeof variantClasses, string>

  const baseRef = shallowRef<HTMLElement | null>(null)
  const trackRef = shallowRef<HTMLElement | null>(null)

  const isReady = shallowRef(false)
  const measuredVisible = shallowRef<null | number>(null)
  const gapSize = shallowRef(0)
  const sliderSize = shallowRef(0)
  const slideSize = shallowRef(0)
  const index = shallowRef(Math.max(0, props.defaultIndex))
  const position = shallowRef(index.value)
  const view = shallowRef<View>({ from: 0, to: 0 })
  const isDragging = shallowRef(false)
  const isHovered = shallowRef(false)
  const isInView = shallowRef(false)
  const isInteracted = shallowRef(false)

  // Written straight to the DOM on every frame, on purpose not reactive.
  let trackClass: string = UI_STYLE.track
  let trackPosition = 0
  let trackTransform = ''
  let trackTransition = 'none'
  let isMoving = false
  let isTrackVertical = false
  let isClickSuppressed = false
  let gesture: Gesture | null = null
  let dragFrame = 0
  let autoplayTimer: ReturnType<typeof setInterval> | undefined
  let resizeObserver: ResizeObserver | undefined
  let intersectionObserver: IntersectionObserver | undefined

  const isVertical = computed(() => props.direction === 'vertical')
  const rowCount = computed(() => Math.max(1, Math.floor(props.multiRowCount)))
  const total = computed(() => Math.ceil(props.slideList.length / rowCount.value))
  const gaps = computed(() => resolveScreens(props.gap, 0))
  const minSizes = computed(() =>
    props.slideMinSize === undefined ? null : resolveScreens(props.slideMinSize, 0),
  )

  const visibleCounts = computed(() => {
    const counts = resolveScreens(props.visibleCount, 1)
    for (const key of SCREENS) {
      counts[key] = minSizes.value
        ? getFitCount(
            isVertical.value ? UI_CONFIG.serverMaxWidth : Math.min(SCREEN_END[key], UI_CONFIG.serverMaxWidth),
            minSizes.value[key],
            gaps.value[key],
          )
        : Math.max(1, counts[key])
    }

    return counts
  })
  const estimatedMin = computed(() =>
    minSizes.value && isVertical.value ? 1 : Math.min(...Object.values(visibleCounts.value)),
  )
  const estimatedMax = computed(() => Math.max(...Object.values(visibleCounts.value)))
  const visible = computed(() => measuredVisible.value ?? estimatedMax.value)
  const maxPosition = computed(() => Math.max(0, total.value - visible.value))
  const maxIndex = computed(() => getMaxIndex(visible.value))
  const canMove = computed(() => total.value > (measuredVisible.value ?? estimatedMin.value))
  const hasLoop = computed(() => props.loop && canMove.value)
  const hasPrevSlide = computed(() => hasLoop.value || index.value > 0)
  const hasNextSlide = computed(
    () => hasLoop.value || index.value < (isReady.value ? maxIndex.value : getMaxIndex(estimatedMin.value)),
  )
  const isDraggable = computed(() => canMove.value && !props.disabledPointerEvents)

  const loopCount = computed(() => {
    if (!hasLoop.value) {
      return 0
    }

    return isReady.value ? total.value * Math.ceil((Math.ceil(visible.value) + 2) / total.value) : total.value
  })
  const maxVirtualTravel = computed(() => Math.max(2, Math.ceil(visible.value)))
  const isVirtual = computed(
    () =>
      props.virtual &&
      (!hasLoop.value ||
        Math.ceil(visible.value) + maxVirtualTravel.value + props.virtualOverflowAmount * 2 < loopCount.value),
  )

  const currentView = computed<View>(() => {
    if (isReady.value) {
      return view.value
    }

    const count = Math.ceil(estimatedMax.value)
    if (hasLoop.value) {
      return { from: position.value, to: position.value + Math.min(count, total.value) }
    }

    const reserved = minSizes.value ? 1 : count

    return {
      from: Math.min(position.value, Math.max(0, total.value - reserved)),
      to: Math.min(position.value + count, total.value),
    }
  })
  const cells = computed(() => {
    if (!isVirtual.value) {
      return Array.from({ length: loopCount.value || total.value }, (_, key) => ({ key, position: key }))
    }

    const overflow = isReady.value ? props.virtualOverflowAmount : 0
    const from = currentView.value.from - overflow
    const to = currentView.value.to + overflow
    const start = hasLoop.value ? from : Math.max(0, from)
    const end = hasLoop.value ? to : Math.min(total.value, to)

    return Array.from({ length: Math.max(0, end - start) }, (_, order) => ({
      key: hasLoop.value ? modulo(start + order, loopCount.value) : start + order,
      position: start + order,
    }))
  })

  const loopStart = computed(() => {
    const { from, to } = currentView.value

    return isReady.value ? from - Math.max(0, Math.floor((loopCount.value - (to - from)) / 2)) : from
  })

  const step = computed(() => slideSize.value + gapSize.value)
  const state = {
    getDotCount,
    getLoopPosition,
    getSlideStyle,
    index,
    isInactive,
    isReady,
    reveal,
    visible,
  }

  const variantClass = computed(() => variantClasses[props.variant ?? UI_CONFIG.variantDefault])
  const gapStyle = computed(() =>
    isReady.value ? `${gapSize.value}px` : createScreenValue((key) => `${gaps.value[key]}px`),
  )
  const trackGridStyle = computed<CSSProperties>(() => {
    const gap = gapStyle.value
    const height = isVertical.value ? '100%' : undefined
    if (isReady.value) {
      return { gap, grid: createLineGrid(createSlideSize(visible.value, gapSize.value)), height }
    }
    if (!minSizes.value) {
      const size = createScreenValue((key) => createSlideSize(visibleCounts.value[key], gaps.value[key]))

      return { gap, grid: createLineGrid(size), height }
    }

    const { value: sizes } = minSizes
    const line = `repeat(auto-fill, minmax(min(100%, ${createScreenValue((key) => `${sizes[key]}px`)}), 1fr))`

    return isVertical.value
      ? {
          gap: `${gap} 0px`,
          grid: `${line} / 100%`,
          gridAutoColumns: '0px',
          gridAutoFlow: 'column',
          height,
          overflow: 'clip',
        }
      : { gap: `0px ${gap}`, grid: `auto / ${line}`, gridAutoRows: '0px', overflow: 'clip' }
  })
  const slideStyle = computed<SlideStyle>(() => {
    const rows = rowCount.value > 1 ? `repeat(${rowCount.value}, minmax(0, 1fr))` : 'minmax(0, 1fr)'

    return {
      display: 'grid',
      gap: rowCount.value > 1 ? gapStyle.value : undefined,
      grid: isVertical.value ? `minmax(0, 1fr) / ${rows}` : `${rows} / minmax(0, 1fr)`,
      // Slides that do not fit have no size before the measurement, but their content would still be visible.
      overflow: minSizes.value && !isReady.value ? 'clip' : undefined,
      position: 'relative',
    }
  })
  const isPlaying = computed(
    () =>
      props.autoplay > 0 &&
      canMove.value &&
      isInView.value &&
      !isHovered.value &&
      !isDragging.value &&
      !(props.disableAutoplayAfterInteract && isInteracted.value),
  )

  function advance(direction: -1 | 1): void {
    if (!canMove.value) {
      return
    }
    if (hasLoop.value) {
      moveTo(position.value + direction)
      return
    }

    const target = index.value + direction
    if (target < 0) {
      moveToIndex(maxIndex.value)
    } else {
      moveToIndex(target > maxIndex.value ? 0 : target)
    }
  }

  function clamp(value: number, min: number, max: number): number {
    return Math.max(min, Math.min(max, value))
  }

  function createLineGrid(size: string): string {
    return isVertical.value ? `auto-flow ${size} / 100%` : `auto / auto-flow ${size}`
  }

  function createScreenValue(getValue: (key: ScreenKey) => string): string {
    const keys = SCREENS.filter((key, order) => !order || getValue(key) !== getValue(SCREENS[order - 1] ?? key))
    if (keys.length === 1) {
      return getValue('dk')
    }

    const parts = keys.map((key, order) => {
      const next = keys[order + 1]
      const limits = [getValue(key)]
      if (next) {
        limits.push(`(100vw - ${SCREEN_END[next] - 0.5}px) * 99999`)
      }
      if (order) {
        limits.push(`(${SCREEN_END[key] - 0.5}px - 100vw) * 99999`)
      }

      return `min(${limits.join(', ')})`
    })

    return `max(${parts.join(', ')})`
  }

  function createSlideSize(count: number, gap: number): string {
    return `calc((100% + ${gap}px) / ${count} - ${gap}px)`
  }

  function drag(): void {
    dragFrame = 0
    if (!gesture) {
      return
    }

    let target = gesture.origin - (gesture.last - gesture.from) / step.value
    if (!hasLoop.value) {
      const limited = clamp(target, 0, maxPosition.value)
      target = limited + (target - limited) * EDGE_RESISTANCE
    }

    setTrackPosition(target)
    setView(target, target)
  }

  function finishMove(): void {
    if (!isMoving || trackRef.value?.getAnimations().length) {
      return
    }

    // Browsers lose fractions of a pixel in large transforms, so an endless loop returns to the first round.
    const isFar = hasLoop.value && Math.abs(position.value) > Math.max(MAX_LOOP_POSITION, loopCount.value)
    snapTo(isFar ? modulo(position.value, loopCount.value) : position.value)
  }

  function getColumn(cellPosition: number): { index: number; slide: T }[] {
    const start = modulo(cellPosition, total.value) * rowCount.value

    return props.slideList
      .slice(start, start + rowCount.value)
      .map((slide, row) => ({ index: start + row, slide }))
  }

  function getCoordinate(event: PointerEvent): number {
    return isVertical.value ? event.clientY : event.clientX
  }

  function getCurrentScreen(): ScreenKey {
    return (
      [...SCREENS].reverse().find((key) => key !== 'dk' && matchMedia(`(width < ${SCREEN_END[key]}px)`).matches) ??
      'dk'
    )
  }

  function getDotCount(visibleSlides: number): number {
    if (total.value <= visibleSlides) {
      return 0
    }

    return props.loop ? total.value : getMaxIndex(visibleSlides) + 1
  }

  function getFitCount(size: number, minSize: number, gap: number): number {
    return Math.max(1, Math.floor((size + gap) / (minSize + gap) + EPSILON))
  }

  function getLoopPosition(cellPosition: number): number {
    if (!loopCount.value || isVirtual.value) {
      return cellPosition
    }

    return loopStart.value + modulo(cellPosition - loopStart.value, loopCount.value)
  }

  function getMaxIndex(visibleSlides: number): number {
    return Math.max(0, Math.ceil(total.value - visibleSlides - EPSILON))
  }

  function getSlideStyle(cellPosition: number, order: number): SlideStyle {
    const offset = cellPosition - order
    if (isReady.value) {
      return offset
        ? { ...slideStyle.value, transform: `translate${isVertical.value ? 'Y' : 'X'}(${offset * step.value}px)` }
        : slideStyle.value
    }
    if (hasLoop.value) {
      return offset ? slideStyle.value : { ...slideStyle.value, order: -1 }
    }

    return minSizes.value && cellPosition < currentView.value.from ? { display: 'none' } : slideStyle.value
  }

  function getTrackClass(): string {
    return trackClass
  }

  function getTrackStyle(): CSSProperties {
    const style: CSSProperties = {
      display: 'grid',
      ...trackGridStyle.value,
      willChange: 'transform',
    }
    if (isReady.value) {
      return { ...style, transform: trackTransform, transition: trackTransition }
    }

    const first = isVirtual.value ? currentView.value.from : 0
    const hasOffset = position.value > 0 && !hasLoop.value && !minSizes.value
    const offset = createScreenValue((key) => {
      const count = visibleCounts.value[key]
      const shift = clamp(position.value, 0, Math.max(0, total.value - count)) - first

      return `calc(${shift} * (100% + ${gaps.value[key]}px) / ${count})`
    })

    return {
      ...style,
      transform: hasOffset ? `translate${isVertical.value ? 'Y' : 'X'}(calc(-1 * ${offset}))` : undefined,
      transition: 'none',
    }
  }

  function handleClick(event: MouseEvent): void {
    if (isClickSuppressed) {
      event.preventDefault()
      event.stopPropagation()
    }
  }

  function handleDragStart(event: DragEvent): void {
    // Links and images have their own drag, which would cancel the gesture.
    if (isDraggable.value) {
      event.preventDefault()
    }
  }

  function handleHover(event: PointerEvent): void {
    // Touch has no hover: its `pointerenter` would pause autoplay after every tap.
    isHovered.value = event.type === 'pointerenter' && event.pointerType === 'mouse'
  }

  function handlePointerDown(event: PointerEvent): void {
    const target = event.target as Element
    const nearestTrack = target.closest('[data-slider-track][data-draggable]')
    if (
      gesture?.isDragging ||
      !isReady.value ||
      !isDraggable.value ||
      !event.isPrimary ||
      event.button !== 0 ||
      target.closest(EDITABLE_SELECTOR) ||
      (nearestTrack && nearestTrack !== trackRef.value)
    ) {
      return
    }

    const coordinate = getCoordinate(event)
    gesture = {
      from: coordinate,
      isDragging: false,
      last: coordinate,
      lastTime: event.timeStamp,
      origin: 0,
      pointerId: event.pointerId,
      velocity: 0,
    }
    window.addEventListener('pointermove', handlePointerMove, { passive: true })
    window.addEventListener('pointerup', handlePointerEnd)
    window.addEventListener('pointercancel', handlePointerEnd)
  }

  function handlePointerEnd(event: PointerEvent): void {
    if (!gesture || event.pointerId !== gesture.pointerId) {
      return
    }

    const { isDragging: wasDragging, lastTime, origin, velocity } = gesture
    if (wasDragging) {
      cancelAnimationFrame(dragFrame)
      drag()
    }
    stopGesture()
    if (!wasDragging) {
      return
    }

    isClickSuppressed = true
    setTimeout(() => {
      isClickSuppressed = false
    }, 0)

    const moved = trackPosition - origin
    const isCanceled = event.type === 'pointercancel'
    const isFlick =
      !isCanceled && Math.abs(velocity) > FLICK_VELOCITY && event.timeStamp - lastTime < FLICK_TIMEOUT
    if (isCanceled || (!isFlick && Math.abs(moved) < SWIPE_THRESHOLD)) {
      moveTo(position.value, true)
      return
    }

    const isNext = isFlick ? velocity < 0 : moved > 0
    const rest = isFlick ? 0 : SWIPE_THRESHOLD
    const target = isNext ? Math.ceil(trackPosition - rest) : Math.floor(trackPosition + rest)
    const previousPosition = position.value

    moveTo(hasLoop.value ? target : clamp(target, 0, maxPosition.value), true)
    if (position.value !== previousPosition) {
      props.onSwipe?.(isNext ? 'next' : 'prev')
    }
  }

  function handlePointerMove(event: PointerEvent): void {
    if (!gesture || event.pointerId !== gesture.pointerId) {
      return
    }

    // `pointerup` can get lost, for example when Ctrl+click opens a context menu on macOS.
    if (!event.buttons) {
      handlePointerEnd(event)
      return
    }

    const coordinate = getCoordinate(event)
    if (!gesture.isDragging) {
      if (Math.abs(coordinate - gesture.from) < DRAG_THRESHOLD) {
        return
      }

      gesture.isDragging = true
      gesture.origin = readTrackPosition()
      gesture.from = coordinate
      isMoving = false
      isDragging.value = true
      isInteracted.value = true
      setTrackTransition('none')
      setTrackPosition(gesture.origin)
      // Captured only now: an earlier capture would take clicks away from the slide content.
      baseRef.value?.setPointerCapture(event.pointerId)
    }

    const time = event.timeStamp - gesture.lastTime
    if (time > 0) {
      gesture.velocity = (coordinate - gesture.last) / time
    }
    gesture.last = coordinate
    gesture.lastTime = event.timeStamp
    dragFrame ||= requestAnimationFrame(drag)
  }

  function handleTransitionEnd(event: TransitionEvent): void {
    if (event.target === trackRef.value) {
      finishMove()
    }
  }

  function indexSlide(target: number): void {
    interact(() => moveToIndex(target))
  }

  function interact(move: () => void): void {
    isInteracted.value = true
    move()
    restartAutoplay()
  }

  function isInactive(cellPosition: number): boolean {
    return (
      isReady.value &&
      (cellPosition < position.value - EPSILON || cellPosition + 1 > position.value + visible.value + EPSILON)
    )
  }

  function measure(): void {
    const track = trackRef.value
    if (!track) {
      return
    }

    const style = getComputedStyle(track)
    const size = parseFloat(isVertical.value ? style.height : style.width)
    // Not a number while the slider is hidden by `display: none`.
    if (!(size > 0)) {
      return
    }

    const screen = getCurrentScreen()
    const gap = gaps.value[screen]
    const count = minSizes.value ? getFitCount(size, minSizes.value[screen], gap) : visibleCounts.value[screen]

    const isGridChanged =
      !isReady.value ||
      isTrackVertical !== isVertical.value ||
      count !== measuredVisible.value ||
      gap !== gapSize.value
    const calculatedSize = (size + gap) / count - gap
    const slideLength = isGridChanged ? calculatedSize : readSlideSize(track.firstElementChild) || calculatedSize
    const isResized = isGridChanged || size !== sliderSize.value || slideLength !== slideSize.value

    isTrackVertical = isVertical.value
    measuredVisible.value = count
    gapSize.value = gap
    sliderSize.value = size
    slideSize.value = slideLength
    isReady.value = true

    const isSameLoop = hasLoop.value && modulo(position.value, total.value) === index.value
    index.value = hasLoop.value ? modulo(index.value, total.value) : clamp(index.value, 0, maxIndex.value)
    const target = hasLoop.value ? index.value : Math.min(index.value, maxPosition.value)

    if (gesture?.isDragging) {
      setTrackPosition(trackPosition)
    } else if (isResized || !view.value.to || (position.value !== target && !isSameLoop)) {
      snapTo(isSameLoop ? position.value : target)
    }
  }

  function modulo(value: number, divisor: number): number {
    return ((value % divisor) + divisor) % divisor
  }

  function moveTo(target: number, released = false): void {
    if (gesture?.isDragging) {
      stopGesture()
    }
    index.value = hasLoop.value ? modulo(target, total.value) : clamp(Math.ceil(target), 0, maxIndex.value)

    if (!isReady.value || !trackRef.value) {
      position.value = target
      return
    }

    let maxTravel = Infinity
    if (isVirtual.value) {
      maxTravel = maxVirtualTravel.value
    } else if (hasLoop.value) {
      maxTravel = loopCount.value - Math.ceil(visible.value)
    }

    const start = target - clamp(target - readTrackPosition(), -maxTravel, maxTravel)

    position.value = target
    setView(start, target)

    trackClass = released ? releasedTrackClass : UI_STYLE.track
    trackRef.value.className = trackClass
    setTrackTransition('none')
    setTrackPosition(start)
    // Makes the browser apply the start position before the transition is turned on.
    const _ = trackRef.value.getBoundingClientRect()
    setTrackTransition('')
    setTrackPosition(target)

    isMoving = true
    // `transitionend` does not fire when there is no transition or the position is the same.
    requestAnimationFrame(finishMove)
  }

  function moveToIndex(target: number, released = false): void {
    if (!total.value) {
      return
    }
    if (!hasLoop.value) {
      moveTo(Math.min(clamp(target, 0, maxIndex.value), maxPosition.value), released)
      return
    }

    let difference = modulo(target - index.value, total.value)
    if (difference > total.value / 2) {
      difference -= total.value
    }
    moveTo(position.value + difference, released)
  }

  // A component of its own, so a new index re-renders only the buttons and not the list of slides.
  function Navigation(
    _: Record<never, never>,
    { slots }: { slots: { default?: (navigation: SliderNavigation) => VNode[] } },
  ): undefined | VNode[] {
    return slots.default?.({
      hasNextSlide: hasNextSlide.value,
      hasPrevSlide: hasPrevSlide.value,
      index: index.value,
      nextSlide,
      prevSlide,
      total: total.value,
    })
  }

  function nextSlide(): void {
    interact(() => advance(1))
  }

  function observeVisibility(isEnabled: boolean): void {
    intersectionObserver?.disconnect()
    intersectionObserver = undefined
    isInView.value = false

    if (isEnabled && baseRef.value) {
      intersectionObserver = new IntersectionObserver((entries) => {
        isInView.value = entries.at(-1)?.isIntersecting ?? false
      })
      intersectionObserver.observe(baseRef.value)
    }
  }

  function prevSlide(): void {
    interact(() => advance(-1))
  }

  function readSlideSize(slide: Element | null): number {
    if (!slide) {
      return 0
    }

    const key = isVertical.value ? 'height' : 'width'
    const computedSize = parseFloat(getComputedStyle(slide)[key])
    const exactSize = slide.getBoundingClientRect()[key]

    // The exact size is wrong inside of a scaled parent, for example in an opening dialog.
    return Math.abs(exactSize - computedSize) < 0.01 ? exactSize : computedSize
  }

  function readTrackPosition(): number {
    if (!isMoving || !trackRef.value || !step.value) {
      return trackPosition
    }

    const matrix = new DOMMatrixReadOnly(getComputedStyle(trackRef.value).transform)

    return -(isVertical.value ? matrix.m42 : matrix.m41) / step.value
  }

  function reset(): void {
    moveToIndex(props.defaultIndex)
  }

  function resetLayout(): void {
    if (gesture) {
      stopGesture()
    }
    isMoving = false
    trackClass = UI_STYLE.track
    isReady.value = false
    measuredVisible.value = null
    index.value = Math.max(0, props.defaultIndex)
    position.value = index.value
    view.value = { from: 0, to: 0 }
  }

  function resolveScreens(value: SliderResponsive, fallback: number): Record<ScreenKey, number> {
    if (typeof value === 'number') {
      return { dk: value, lp: value, mb: value, ms: value, tb: value }
    }

    let current = SCREENS.map((key) => value[key]).find((item) => item !== undefined) ?? fallback
    const result = { dk: current, lp: current, mb: current, ms: current, tb: current }

    for (const key of SCREENS) {
      current = value[key] ?? current
      result[key] = current
    }

    return result
  }

  function restartAutoplay(): void {
    clearInterval(autoplayTimer)
    if (isPlaying.value) {
      autoplayTimer = setInterval(() => {
        // Not tracked by events: a removed or disabled element can lose focus without `focusout`.
        if (!document.hidden && !baseRef.value?.querySelector(':focus-visible')) {
          advance(1)
        }
      }, props.autoplay)
    }
  }

  function reveal(target: number): void {
    if (target < position.value - EPSILON) {
      interact(() => moveTo(target))
    } else if (target + 1 > position.value + visible.value + EPSILON) {
      const next = target + 1 - Math.floor(visible.value)
      interact(() => moveTo(hasLoop.value ? next : Math.min(next, maxPosition.value)))
    }
  }

  function setTrackPosition(value: number): void {
    const offset = -value * step.value

    trackPosition = value
    trackTransform = isVertical.value ? `translate3d(0, ${offset}px, 0)` : `translate3d(${offset}px, 0, 0)`
    if (trackRef.value) {
      trackRef.value.style.transform = trackTransform
    }
  }

  function setTrackTransition(value: '' | 'none'): void {
    trackTransition = value
    if (trackRef.value) {
      trackRef.value.style.transition = value
    }
  }

  function setView(start: number, end: number): void {
    const from = Math.floor(Math.min(start, end) + EPSILON)
    const to = Math.ceil(Math.max(start, end) + visible.value - EPSILON)

    if (from !== view.value.from || to !== view.value.to) {
      view.value = { from, to }
    }
  }

  function snapTo(target: number): void {
    isMoving = false
    position.value = target
    setView(target, target)
    setTrackTransition('none')
    setTrackPosition(target)
  }

  function stopGesture(): void {
    gesture = null
    isDragging.value = false
    cancelAnimationFrame(dragFrame)
    dragFrame = 0
    window.removeEventListener('pointermove', handlePointerMove)
    window.removeEventListener('pointerup', handlePointerEnd)
    window.removeEventListener('pointercancel', handlePointerEnd)
  }

  watch(index, (value) => props.onChange?.(value))
  watch(
    total,
    (currentTotal, previousTotal) => {
      if (!currentTotal || !previousTotal) {
        resetLayout()
      }
    },
    { flush: 'sync' },
  )
  // A string, because an object prop written in a template is a new object on every render.
  watch(
    () =>
      JSON.stringify([
        gaps.value,
        minSizes.value,
        visibleCounts.value,
        props.direction,
        total.value,
        props.loop,
        isReady.value,
        measuredVisible.value,
        gapSize.value,
      ]),
    measure,
    { flush: 'post' },
  )
  watch([isPlaying, () => props.autoplay], restartAutoplay)

  onMounted(() => {
    measure()

    resizeObserver = new ResizeObserver(measure)
    if (baseRef.value) {
      resizeObserver.observe(baseRef.value)
    }
    window.addEventListener('resize', measure, { passive: true })

    watch(() => props.autoplay > 0, observeVisibility, { immediate: true })
  })

  // An element that leaves the document may not get `pointerleave` and `transitioncancel`.
  onDeactivated(() => {
    isHovered.value = false
    if (isMoving) {
      snapTo(position.value)
    }
  })

  onBeforeUnmount(() => {
    stopGesture()
    clearInterval(autoplayTimer)
    resizeObserver?.disconnect()
    intersectionObserver?.disconnect()
    window.removeEventListener('resize', measure)
  })

  defineExpose({
    currentFirstIndex: index,
    currentPosition: computed(() => -position.value * step.value),
    gap: gapSize,
    hasNextSlide,
    hasPrevSlide,
    indexSlide,
    nextSlide,
    prevSlide,
    reset,
    restartAutoplay,
    sliderSize,
    slideSize,
    totalInvisibleSlides: computed(() => Math.ceil(maxPosition.value)),
    totalSlides: total,
  })
</script>

<template>
  <div
    ref="baseRef"
    :class="UI_STYLE.base"
    :style="{ minWidth: 0, position: 'relative' }"
    data-testid="ui-slider"
    :aria-busy="props.loading || undefined"
    @pointerenter="handleHover"
    @pointerleave="handleHover"
    @dragstart="handleDragStart"
    @clickCapture="handleClick"
  >
    <template v-if="total">
      <div :style="{ height: isVertical ? '100%' : undefined, position: 'relative' }">
        <div
          :style="{
            height: isVertical ? '100%' : undefined,
            overflow: 'clip',
            touchAction: isDraggable ? `${isVertical ? 'pan-x' : 'pan-y'} pinch-zoom` : undefined,
          }"
          @pointerdown="handlePointerDown"
        >
          <div
            ref="trackRef"
            :class="getTrackClass()"
            data-slider-track
            :data-draggable="isDraggable || undefined"
            :style="getTrackStyle()"
            @transitioncancel="handleTransitionEnd"
            @transitionend="handleTransitionEnd"
          >
            <Slide
              v-for="(cell, order) in cells"
              :key="cell.key"
              :order="order"
              :position="cell.position"
              :state="state"
            >
              <slot
                v-for="item in getColumn(cell.position)"
                :key="item.index"
                name="slide"
                :slide="item.slide"
                :index="item.index"
              />
            </Slide>
            <slot name="track" />
          </div>
        </div>
        <Navigation
          v-if="canMove"
          v-slot="navigation"
        >
          <slot
            name="navigation"
            v-bind="navigation"
          />
        </Navigation>
      </div>
      <Dots
        v-if="props.dots"
        :classes="variantClass"
        :hideProgress="props.hideDotsProgress"
        :screens="minSizes ? null : visibleCounts"
        :state="state"
        :total="total"
        @select="indexSlide"
      />
    </template>
    <slot
      v-else-if="props.loading"
      name="skeleton"
    />
    <slot
      v-else
      name="empty"
    />
  </div>
</template>
