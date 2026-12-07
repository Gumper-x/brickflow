<template>
  <Transition
    :name="props.name"
    :mode="props.mode"
    @beforeEnter="beforeStart"
    @enter="start"
    @afterEnter="afterEnter"
    @beforeLeave="beforeLeave"
    @leave="leave"
    @afterLeave="afterLeave"
  >
    <slot></slot>
  </Transition>
</template>

<script lang="ts" setup>
  import { computed } from 'vue'

  const props = withDefaults(
    defineProps<{
      dimension?: 'height' | 'width'
      duration?: number
      expandClasses?: string
      flexDirection?: 'center' | 'end' | 'start'
      flexParent?: Element | null
      mode?: 'default' | 'in-out' | 'out-in'
      name?: string
    }>(),
    {
      dimension: 'height',
      duration: 300,
      expandClasses: '',
      flexDirection: 'start',
      flexParent: undefined,
      mode: undefined,
      name: undefined,
    },
  )

  const sizeName = computed(() => props.dimension)
  const scrollName = computed(() => (props.dimension === 'height' ? 'offsetHeight' : 'offsetWidth'))
  const transitionProps = computed(() =>
    props.dimension === 'height' ? 'clip-path, margin-top, margin-bottom' : 'clip-path, margin-left, margin-right',
  )
  const expandClass = computed(() => {
    return props.expandClasses ? props.expandClasses.split(' ') : ['!ease-in-out']
  })

  const getGap = (): number => {
    if (!props.flexParent) {
      return 0
    }
    return parseInt(window.getComputedStyle(props.flexParent).gap, 10) || 0
  }

  const getCollapsedClipPath = (): string => {
    const isHeight = props.dimension === 'height'
    switch (props.flexDirection) {
      case 'center':
        return isHeight ? 'inset(50% 0% 50% 0%)' : 'inset(0% 50% 0% 50%)'
      case 'end':
        return isHeight ? 'inset(100% 0% 0% 0%)' : 'inset(0% 0% 0% 100%)'
      case 'start':
      default:
        return isHeight ? 'inset(0% 0% 100% 0%)' : 'inset(0% 100% 0% 0%)'
    }
  }

  const setNegativeMargin = (el: HTMLElement, value: number): void => {
    const isHeight = props.dimension === 'height'
    const startProp = isHeight ? 'marginTop' : 'marginLeft'
    const endProp = isHeight ? 'marginBottom' : 'marginRight'

    if (value === 0) {
      el.style[startProp] = ''
      el.style[endProp] = ''
      return
    }

    switch (props.flexDirection) {
      case 'center':
        el.style[startProp] = `-${value / 2}px`
        el.style[endProp] = `-${value / 2}px`
        break
      case 'end':
        el.style[startProp] = `-${value}px`
        break
      case 'start':
      default:
        el.style[endProp] = `-${value}px`
        break
    }
  }

  const prepareElement = (el: HTMLElement, size: number): void => {
    el.style[sizeName.value] = `${size}px`
    el.style.setProperty('flex-shrink', '0', 'important')
    el.style.setProperty('flex-grow', '0', 'important')
    el.style.transitionProperty = transitionProps.value
    el.style.contain = 'layout style'
    el.style.willChange = 'clip-path'
  }

  const beforeStart = (event: Element): void => {
    const el = event as HTMLElement
    el.style.setProperty('transition-duration', '0ms', 'important')
  }

  const start = (event: Element): void => {
    const el = event as HTMLElement

    const size = el[scrollName.value]
    if (size === 0) {
      return
    }
    const gap = getGap()

    prepareElement(el, size)
    el.classList.add(...expandClass.value)
    el.style.clipPath = getCollapsedClipPath()
    setNegativeMargin(el, size + gap)

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        el.style.setProperty('transition-duration', `${props.duration}ms`, 'important')
        el.style.clipPath = 'inset(0% 0% 0% 0%)'
        setNegativeMargin(el, 0)
      })
    })
  }

  const afterEnter = (event: Element): void => {
    release(event as HTMLElement)
  }

  const beforeLeave = (event: Element): void => {
    const el = event as HTMLElement

    const size = el[scrollName.value]
    el.dataset.transitionSize = String(size)
    el.dataset.transitionGap = String(getGap())

    prepareElement(el, size)
    el.style.clipPath = 'inset(0% 0% 0% 0%)'
    el.style.pointerEvents = 'none'
  }

  const leave = (event: Element): void => {
    const el = event as HTMLElement
    const size = Number(el.dataset.transitionSize || 0)
    const gap = Number(el.dataset.transitionGap || 0)

    if (size !== 0) {
      el.classList.add(...expandClass.value)

      requestAnimationFrame(() => {
        el.style.setProperty('transition-duration', `${props.duration}ms`, 'important')
        el.style.clipPath = getCollapsedClipPath()
        setNegativeMargin(el, size + gap)
      })
    }
  }

  const afterLeave = (event: Element): void => {
    release(event as HTMLElement)
  }

  function release(el: HTMLElement): void {
    el.classList.remove(...expandClass.value)
    el.style.transitionProperty = ''
    el.style.transitionDuration = ''
    el.style.flexGrow = ''
    el.style.flexShrink = ''
    el.style[sizeName.value] = ''
    el.style.clipPath = ''
    el.style.contain = ''
    el.style.willChange = ''
    el.style.pointerEvents = ''
    delete el.dataset.transitionSize
    delete el.dataset.transitionGap
    setNegativeMargin(el, 0)
  }
</script>
