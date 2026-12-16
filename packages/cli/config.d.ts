export interface BrickCliConfig {
  avif?: { pattern: string }
  componentUnused?: { app?: string; root?: string }
  iconDuplicate?: { apps: readonly string[] }
  iconUnused?: { apps: readonly string[] }
  latest?: { filters?: readonly string[] }
  svgFix?: { paths: readonly string[]; verbose?: boolean }
  translate?: {
    apiKey?: string
    apps?: readonly string[]
    locales?: readonly string[]
    model?: string
    productContext?: string
    provider?: 'google' | 'openrouter'
  }
  types?: {
    outputFile: string
    paths: readonly string[]
    replacePattern: RegExp | string
    typeName: string
  }
}
