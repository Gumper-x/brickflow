# Brick

#### UI, CLI, LINT, CODE STYLE

Run `pnpm brick` from the repository root to open the command menu. Type to find a command, use ↑ and ↓ to move between matches, and press Enter to run it. In CI, run a command directly with `pnpm brick icon-unused`. Add `--config=./path/to/cli.config.ts` to use a different config.

### Unused icons

Run `pnpm lint:icon` to check unused and duplicate SVGs in the playground, in that order. The duplicate check runs only when the unused check passes. Set `iconUnused.apps` and `iconDuplicate.apps` in [cli.config.ts](cli.config.ts) to check other Nuxt projects. Both checks read `brickflowUi.iconsPath` from each project's `nuxt.config.ts` and report results per project.

Run `pnpm lint:component` to find unused auto-imported Nuxt components across local projects. Set `componentUnused.app` in `cli.config.ts` to report one project's components while still checking its layer consumers.

The check counts literal values passed to component props typed as `IconName`, fields typed as `IconName` in `defineUiConfig`, and the declared results of `parseIcon`. Unrelated text and UI component demos do not count. Unused SVGs, unknown names, and dynamic icon expressions without a declaration fail the command. Terminal output uses colors and links to each SVG; when redirected, it prints plain `path:line` references. `NO_COLOR` disables colors.

For icon names from an API or a composed value, declare every expected result:

```ts
import { parseIcon } from '#brickflow-ui'

const icon = parseIcon(apiItem.icon, {
  allowed: ['cart', 'rocket'],
  fallback: 'x',
})
```

At runtime, `parseIcon` returns the input when it is allowed and returns `fallback` otherwise. The `allowed` list and `fallback` must contain literal SVG names so the check can read them. ESLint rejects `as IconName` assertions.
