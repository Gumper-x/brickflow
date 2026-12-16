import fs from 'fs'
import { globSync } from 'glob'
import path from 'path'

import { loadCliConfig } from '../shared/config.js'

const extensions = '.{png,jpg,jpeg,webp}'

const { config, root } = await loadCliConfig()
if (!config.avif?.pattern) {
  throw new Error('Set avif.pattern in cli.config.ts')
}

console.log('\x1b[32m', '\rIMG Optimize')

const patternPrefix = resolvePatternPrefix(config.avif.pattern)
const searchPattern = `${patternPrefix}${extensions}`
const imgList = globSync(searchPattern, { absolute: true, cwd: root })

if (imgList.length === 0) {
  console.log(`\nNothing found for pattern: ${searchPattern}`)
  console.log('\x1b[0m', '')
  process.exit(0)
}

const { default: sharp } = await import('sharp')

for (let i = 0; i < imgList.length; i++) {
  const imgPath = imgList[i]
  await sharp(imgPath)
    .avif({
      effort: 7,
      quality: 70,
    })
    .toFile(`${imgPath.replace(/\.(png|jpg|jpeg|webp)$/i, '')}.avif`)

  const percent = Math.round(((i + 1) * 100) / imgList.length)
  fs.unlinkSync(imgPath)
  process.stdout.write(`\r💎 Optimizing: [${'🌹'.repeat((percent * 10) / 100)}]  ${percent}%`)
}

console.log('\x1b[0m', '')

function resolvePatternPrefix(input) {
  if (/[?*[\]{}]/.test(input)) {
    return stripTrailingExtensionGroup(input)
  }

  if (/[\\/]$/.test(input)) {
    return `${input}**/*`
  }

  const resolvedPath = path.resolve(root, input)
  if (fs.existsSync(resolvedPath) && fs.statSync(resolvedPath).isDirectory()) {
    return path.join(input, '**/*').replace(/\\/g, '/')
  }

  return stripTrailingExtensionGroup(input)
}

function stripTrailingExtensionGroup(input) {
  return input.replace(/\.\{png,jpg,jpeg,webp\}$/i, '')
}
