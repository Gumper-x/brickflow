# Select

`Select` is a single-value select. On wide screens it opens a dropdown teleported to `body`; on narrow screens it opens a bottom sheet through `useDialog`. The mode for each screen range comes from `uiConfig.select.placement`, like `uiConfig.dialog.placement`.

```vue
<script setup lang="ts">
  const currencies = [
    { title: 'US Dollar', value: 'USD' },
    { title: 'Euro', value: 'EUR' },
    { disabled: true, title: 'Bitcoin', value: 'BTC' },
  ]
  const currency = ref<number | string | null>('USD')
</script>

<template>
  <!-- Controlled -->
  <Select
    :options="currencies"
    :value="currency"
    @change="currency = $event"
  />
  <!-- v-model -->
  <Select
    v-model="currency"
    :options="currencies"
  />
</template>
```

## Options and value

- `options` is an array of objects. `valueKey` and `labelKey` pick the value and the label; the defaults are `value` and `title`. `option.disabled` disables an option.
- The value is `string | number`. `null` means nothing is selected.
- Pass `value` and `onChange(value, option)` for controlled mode, or use `v-model`. `value` wins when both are passed.

## Search

`searchable` adds one search field. In the dropdown it is placed by `uiConfig.select.searchPlacement` (`trigger` or `list`); in the sheet it is always at the top. `uiConfig.select.autofocusSearch` sets autofocus separately for `dropdown` and `sheet`. The query resets when the list closes.

The default filter matches the label and the value, ignoring case. Pass `filter(option, query)` to replace it. For server search pass `search`, `onSearch` and `:filter="false"`, and show `loading` while the request runs.

## Opening and closing

- `v-model:open` and `onOpenChange(open)` follow the open state. A ref exposes `open()`, `close()`, `toggle()`, `isOpen`, `focus()` and `validate()`.
- `onTriggerClick(event)` runs before opening by click or keyboard. Call `event.preventDefault()` to keep the list closed and open something else instead (this replaces `preventDropdown`).
- The dropdown closes on a click outside, on Escape and after a choice (`closeOnSelect`, default from `uiConfig`). Inside a dialog, Escape and a click on the backdrop close only the select.
- The sheet is a dialog with `placement: 'bottom'`: swipe, backdrop and Escape close it. `bodyScrollLock` (default from `uiConfig.select.bodyScrollLock`) controls page scroll locking; `useDialog` accepts the same `lockScroll` option.

## Keyboard and accessibility

The trigger is a `combobox` and the list is a `listbox`. Arrow keys move through enabled options, Home and End jump to the first and last, Enter or Space selects, Escape closes, and Tab closes and moves on. Focus returns to the trigger. Options get `aria-selected` and `data-selected`, `data-highlighted` and `data-disabled` attributes for styling.

## Field

`label`, `required`, `placeholder`, `description`, `descriptionError`, `disabled`, `readonly`, `loading` and `rules` behave like in `Input`. Rules receive the value (`null` when empty) and register with `Form`.

The component has no built-in text. Pass `searchPlaceholder`, `emptyText`, `closeLabel` (the `aria-label` of the sheet close button) and `title` (the sheet header), or use the `empty` slot.

## Slots

`label`, `leading`, `trailing`, `trigger({ option, open })`, `value({ option })`, `option({ option, selected, active, disabled })`, `header`, `footer({ close })`, `empty({ query })`, `description` and `error({ error })`.

## Styles

Behaviour and defaults live in `uiConfig.select`; classes live in `uiStyles.select`, one key per part: `base`, `label`, `required`, `trigger`, `value`, `placeholder`, `leading`, `trailing`, `arrow`, `list`, `options`, `option`, `optionCheck`, `searchField`, `searchIcon`, `searchInput`, `sheet`, `sheetHeader`, `sheetTitle`, `sheetClose`, `sheetSearch`, `empty`, `loading` and `description`, plus `state.*`, `size.*`, `variant.*` and `animation.*`. `uiConfig.select.sizeClasses` and `variantClasses` map each size and variant to part classes, like `uiConfig.input`.

The `ui` prop overrides classes for one instance with the same part keys; it is merged with `twMerge` after the config:

```vue
<Select :options="currencies" :ui="{ list: 'w-72', options: 'grid grid-cols-3' }" align="end" />
```

The component sets two internal CSS variables on the list, `--select-trigger-width` and `--select-available-height`, and `--select-viewport-height` on the sheet, so the config can size them, for example `w-(--select-trigger-width)`.
