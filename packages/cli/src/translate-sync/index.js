import { loadCliConfig } from '../shared/config.js'
import { setTranslateApps } from '../translate/utils.js'
import { syncTranslations } from './sync.js'

const { config, root: workspaceRoot } = await loadCliConfig()
setTranslateApps(config.translate?.apps, workspaceRoot)
syncTranslations(workspaceRoot)
