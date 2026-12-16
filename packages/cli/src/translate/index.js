import { loadCliConfig } from '../shared/config.js'
import { generateAiContexts } from '../translate-context/ai-context.js'
import { syncTranslations } from '../translate-sync/sync.js'
import { parseLanguageCodes, translateData } from './data.js'
import { createTranslateRuntime } from './runtime-config.js'
import { listTranslationTargets, setTranslateApps } from './utils.js'

const { config, root: workspaceRoot } = await loadCliConfig()
const runtime = createTranslateRuntime(config.translate)
const languageCodes = parseLanguageCodes(config.translate.locales)
setTranslateApps(config.translate?.apps, workspaceRoot)

syncTranslations(workspaceRoot)
const targets = listTranslationTargets(workspaceRoot)
await generateAiContexts({ runtime, targets, workspaceRoot })
await translateData({ languageCodes, runtime, targets, workspaceRoot })
