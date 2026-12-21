<script setup lang="ts">
  import { computed, type FunctionalComponent } from 'vue'

  import List, { type SelectListProps } from './List.vue'

  /**
   * The dialog host renders this component, not the select,
   * so the select passes its `option`, `group` and `empty` slots as a prop.
   */
  const props = defineProps<
    SelectListProps & {
      slots: { empty?: FunctionalComponent; group?: FunctionalComponent; option?: FunctionalComponent }
      title?: string
    }
  >()

  const listProps = computed<SelectListProps>(() => {
    const { slots: _slots, title: _title, ...rest } = props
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
    <p
      v-if="props.title"
      :class="UI_STYLE.dialogTitle"
    >
      {{ props.title }}
    </p>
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
