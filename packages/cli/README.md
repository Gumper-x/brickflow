# @brickflow/cli

## Configuration

Put `cli.config.ts` at the workspace root and export a default object. The CLI finds it when invoked from the root or a subdirectory. Use `--config=./path/to/cli.config.ts` to select a different file. This flag resolves from the current directory. Paths and globs inside the config resolve from the config file's directory. Node.js 24 loads the TypeScript config directly. You can import the config type with `import type { BrickCliConfig } from '@brickflow/cli/config'` and use `satisfies BrickCliConfig`.

Run `brick` to open the menu. Type part of a command name to filter the list. Use ↑ and ↓ to move between matches, Enter to run a command, or Esc to close the menu. In CI, pass the command name directly.

Press Ctrl+T to switch between the main menu and the translation debug commands.

```sh
brick
brick icon-unused
brick icon-unused --config=./path/to/cli.config.ts
```

| Command | Settings in `cli.config.ts` |
| --- | --- |
| `avif` | `avif.pattern` is a directory or a glob prefix. |
| `component-unused` | Optional `componentUnused.root` sets the scan directory. Optional `componentUnused.app` limits the report to one app. |
| `icon-duplicate` | `iconDuplicate.apps` lists the Nuxt project paths to check for duplicate SVGs. |
| `icon-unused` | `iconUnused.apps` lists the Nuxt project paths to check for unused SVGs. |
| `latest` | In a terminal, choose all packages or only `@brickflow/*`. In CI, all dependencies are considered. Set `latest.ignore` to skip package names or wildcard patterns in either mode. |
| `svg-fix` | `svgFix.paths` lists directories or SVG files. Optional `svgFix.verbose` shows applied auto-fixes. |
| `translate-sync`, `translate-context`, `translate` | `translate.apps` lists application paths or globs. The AI commands use the configured `translate.provider`, `translate.model`, `translate.apiKey`, and `translate.productContext`. `translate` requires `translate.locales`, including `en`. |
| `types` | Set `types.paths`, `types.typeName`, `types.outputFile`, and `types.replacePattern`. The replacement pattern can be a string or a regular expression. |

`filename`, `size`, and `svg` scan the current directory. `graph` scans the workspace. These commands have no settings.

Run `brick clear` to remove `node_modules`, `.nuxt`, `dist`, `pnpm-lock.yaml`, `package-lock.json`, and `.DS_Store` from the workspace and its subdirectories. The command works on Windows, macOS, and Linux.

The icon checks read `brickflowUi.iconsPath` from each project's `nuxt.config.ts`. Each command scans the listed projects independently and exits with code 1 if any project fails its check.

## Unused Nuxt components

Select `component-unused` in the Brick menu.

The command checks auto-imported `.vue` files in `components/` and `app/components/` across local Nuxt projects. It finds component tags (including kebab-case and `Lazy` names), `#components` imports, `resolveComponent` calls, and component references in scripts and template expressions. Local `extends` links make a layer's components available to its consumers. A component used only in a consuming project is reported separately from components unused everywhere. With `componentUnused.app` set, the report covers components owned by that app and the scan still checks usage in all local projects. The command exits with code 1 when unused components exist. Dynamic component names and components registered by arbitrary module code cannot be resolved statically.

From this repository, run `pnpm lint:component`.

## Fix SVG files

Recursively expand SVG strokes to filled outlines. The command uses SVGO to resolve CSS and [@napi-rs/canvas](https://github.com/Brooooooklyn/canvas) for vector stroke geometry. It does not rasterize or trace artwork.

```ts
export default {
  svgFix: {
    paths: ['./icons', './assets/icons', './logo.svg'],
    verbose: true,
  },
}
```

Select `svg-fix` in the Brick menu.

Each configured path can be a directory or an individual SVG file. Directories are searched recursively, and files with an `.svg` extension (case-insensitive) are processed. Other files and symbolic links discovered inside directories are skipped.

SVG files are overwritten at their original paths. Each file is processed once, even when configured paths overlap. All input paths are scanned before any files are changed. A file that cannot be converted is reported without rewriting it, and processing continues with the remaining files. The final summary includes failed files separately from unchanged files, and the command exits with code 1 if any file failed.

`svg-fix` converts SVG text and elements with a visible computed `stroke` to filled outline paths. SVGs without text or visible strokes remain byte-for-byte unchanged. Text conversion uses the available system fonts and may normalize other markup in the same SVG; the root SVG attributes are retained.

Stroke detection includes inline CSS, CSS classes, CSS variables, and inherited presentation attributes. Expansion supports paths, lines, polygons, polylines, circles, ellipses, and rectangles, including line caps, joins, miter limits, arbitrary dash arrays, and dash offsets. Transforms are preserved and apply to the generated outline exactly where they applied to the original element.

If a stroked element also has a visible fill, its original fill geometry is kept and a separate outline path is inserted beside it. If it has no fill, only that element is replaced by its outline. SVG files with no visible strokes are returned byte-for-byte unchanged. Repeated runs are idempotent.

Select `svg` first for general SVGO optimization and `svg-fix` last for stroke expansion. After all strokes are expanded, later `svg-fix` runs do nothing.

Geometry and stroke lengths must be unitless or use `px`. Non-scaling strokes are rejected because expanding them correctly would require changing transforms; the original file is left untouched on failure.

## Translation directories

`translate-sync`, `translate-context` and `translate` look for translatable sources in `packages/brick` and `apps/*` by default. Set `translate.apps` to select other applications.

```ts
export default {
  translate: {
    apiKey: '',
    apps: ['packages/stem', 'apps/*'],
    locales: ['en', 'pl', 'de'],
    model: 'google/gemini-3.5-flash-lite-20260721',
    productContext: 'Creators sell goods packs.',
    provider: 'openrouter',
  },
}
```

Set `translate.provider` to `google` or `openrouter` and fill in `translate.apiKey` with that provider's key. Both generation commands use the same provider and model. Google is the default provider. When `translate.model` is omitted, Google uses `gemini-3.5-flash-lite` and OpenRouter uses `google/gemini-3.5-flash-lite-20260721`.

Run `brick translate` to extract strings into `sample.json`, generate or refresh `ai-context.json`, and write translations to `data.json`. Existing translations are reused when their source text is unchanged.

For debugging, run `brick translate-sync` to extract strings, `brick translate-context` to refresh context for existing samples, or `brick translate-data` to translate existing samples with their saved context. These commands are also available in the Ctrl+T menu.
