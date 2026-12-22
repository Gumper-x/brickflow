<script setup lang="ts">
  import { computed, type FunctionalComponent } from 'vue'

  import type { IconName } from '#brickflow-ui'

  import type { SelectCloseButton } from './index.vue'

  import Button from '../Button/index.vue'
  import List, { type SelectListProps } from './List.vue'

  /**
   * The dialog host renders this component, not the select,
   * so the select passes its `option`, `group` and `empty` slots as a prop.
   */
  const props = defineProps<
    SelectListProps & {
      onClose: () => void
      slots: { empty?: FunctionalComponent; group?: FunctionalComponent; option?: FunctionalComponent }
      title?: string
      withClose?: boolean
    }
  >()

  const UI_CONFIG = defineUiConfig<{ closeButton: SelectCloseButton; closeIconName: IconName }>()

  const listProps = computed<SelectListProps>(() => {
    const { onClose: _onClose, slots: _slots, title: _title, withClose: _withClose, ...rest } = props
    return rest
  })
</script>

<template>
  <!-- Focus goes to the panel, not the search field: no on-screen keyboard on open. -->
  <div
    :class="UI_STYLE.dialog"
    tabindex="-1"
    data-dialog-autofocus
  >
    <div
      v-if="props.title || props.withClose"
      class="flex items-center gap-2"
    >
      <p
        v-if="props.title"
        class="min-w-0 flex-1"
        :class="UI_STYLE.dialogTitle"
      >
        {{ props.title }}
      </p>
      <Button
        v-if="props.withClose"
        class="ml-auto shrink-0"
        :icon="UI_CONFIG.closeIconName"
        v-bind="UI_CONFIG.closeButton"
        square
        @click="props.onClose"
      />
    </div>
    <List v-bind="listProps">
      <template
        v-if="props.slots.option"
        #option="scope"
      >
        <component
          :is="props.slots.option"
          v-bind="scope"
        />
      </template>
      <template
        v-if="props.slots.group"
        #group="scope"
      >
        <component
          :is="props.slots.group"
          v-bind="scope"
        />
      </template>
      <template
        v-if="props.slots.empty"
        #empty="scope"
      >
        <component
          :is="props.slots.empty"
          v-bind="scope"
        />
      </template>
    </List>
  </div>
</template>
