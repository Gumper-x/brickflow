import { createGoogleGenerator } from './providers/google.js'
import { createOpenRouterGenerator } from './providers/openrouter.js'

export function createTranslateRuntime(config) {
  if (!config?.productContext) {
    throw new Error('Set translate.productContext in cli.config.ts')
  }

  const apiKey = config.apiKey?.trim()
  if (!apiKey) {
    throw new Error('Set translate.apiKey in cli.config.ts')
  }

  const modelOptions = { apiKey, model: config.model }
  const generateText =
    config.provider === 'openrouter'
      ? createOpenRouterGenerator(modelOptions)
      : createGoogleGenerator(modelOptions)

  return { generateText, productContext: config.productContext }
}
