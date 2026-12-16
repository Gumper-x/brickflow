import { loadCliConfig } from '../shared/config.js'
import { createTranslateRuntime } from '../translate/runtime-config.js'
import { listTranslationTargets, setTranslateApps } from '../translate/utils.js'
import { generateAiContexts } from './ai-context.js'

const { config, root: workspaceRoot } = await loadCliConfig()
const runtime = createTranslateRuntime(config.translate)
setTranslateApps(config.translate?.apps, workspaceRoot)
const targets = listTranslationTargets(workspaceRoot)
await generateAiContexts({ runtime, targets, workspaceRoot })
