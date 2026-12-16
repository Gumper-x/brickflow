import { loadCliConfig } from '../shared/config.js'
import { parseLanguageCodes, translateData } from '../translate/data.js'
import { createTranslateRuntime } from '../translate/runtime-config.js'
import { listTranslationTargets, setTranslateApps } from '../translate/utils.js'

const { config, root: workspaceRoot } = await loadCliConfig()
const runtime = createTranslateRuntime(config.translate)
const languageCodes = parseLanguageCodes(config.translate.locales)
setTranslateApps(config.translate?.apps, workspaceRoot)

const targets = listTranslationTargets(workspaceRoot)
await translateData({ languageCodes, runtime, targets, workspaceRoot })
