#!/usr/bin/env node

import { autocomplete, cancel, intro, isCancel } from '@clack/prompts'
import { access, readdir } from 'node:fs/promises'
import path from 'node:path'
import { createInterface } from 'node:readline'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { styleText } from 'node:util'

import { loadCliConfig } from './src/shared/config.js'

const cliDir = path.dirname(fileURLToPath(import.meta.url))
const commandsDir = path.join(cliDir, 'src')
const debugCommands = ['translate-sync', 'translate-context', 'translate-data']
const commandHints = new Map([
  ['avif', 'Convert images to AVIF and remove the originals'],
  ['clear', 'Remove dependencies, lockfiles, build output and .DS_Store files'],
  ['component-unused', 'Find unused Nuxt components'],
  ['filename', 'Check filenames and remove .DS_Store files'],
  ['graph', 'Show dependency version differences'],
  ['icon-duplicate', 'Find matching icons within each project'],
  ['icon-unused', 'Find unused SVG icons in each project'],
  ['latest', 'Update dependency versions in package.json files'],
  ['size', 'Check SVG and WebP file sizes'],
  ['svg', 'Optimize SVG files in place'],
  ['svg-fix', 'Convert SVG strokes and text to outlines'],
  ['translate', 'Extract strings, generate context, and translate'],
  ['translate-context', 'Generate context for translations'],
  ['translate-data', 'Translate existing samples using their saved context'],
  ['translate-sync', 'Extract translatable strings from source'],
  ['types', 'Generate a TypeScript union from filenames'],
])

async function getAvailableCommands() {
  const entries = await readdir(commandsDir, { withFileTypes: true })

  const commands = await Promise.all(
    entries
      .filter((entry) => entry.isDirectory())
      .map(async (entry) => ((await hasCommandEntry(entry.name)) ? entry.name : null)),
  )

  return commands.filter(Boolean).sort()
}

async function hasCommandEntry(command) {
  const commandEntry = path.join(commandsDir, command, 'index.js')

  try {
    await access(commandEntry)
    return true
  } catch {
    return false
  }
}

async function main() {
  let requestedCommand
  let configPath

  for (const arg of process.argv.slice(2)) {
    if (arg.startsWith('--config=') && configPath === undefined) {
      configPath = arg.slice('--config='.length)
      if (configPath.trim()) {
        continue
      }
    } else if (!arg.startsWith('-') && requestedCommand === undefined) {
      requestedCommand = arg
      continue
    }

    throw new Error('Usage: brick [command] [--config=./cli.config.ts]')
  }

  const commands = await getAvailableCommands()
  if (requestedCommand !== undefined && !commands.includes(requestedCommand)) {
    throw new Error(`Unknown command: ${requestedCommand}`)
  }

  await loadCliConfig(configPath)
  const command = requestedCommand ?? (await selectCommand(commands))
  if (!command) {
    return
  }

  const commandEntry = path.join(commandsDir, command, 'index.js')
  await import(pathToFileURL(commandEntry).href)
}

function matchScore(name, query) {
  if (name === query) {
    return 0
  }
  if (name.startsWith(query)) {
    return 1
  }
  if (name.includes(query)) {
    return 2
  }

  let position = -1
  for (const character of query) {
    position = name.indexOf(character, position + 1)
    if (position === -1) {
      return Infinity
    }
  }

  return 3 + position + 1 - query.length
}

function promptCommand(commands, { debug, signal, withGuide }) {
  const options = commands.map((name) => ({ hint: commandHints.get(name), value: name }))
  let lastQuery = ''

  return autocomplete({
    filter: () => true,
    initialValue: debug ? commands[0] : commands.find((name) => name === 'component-unused'),
    message: debug ? 'Debug commands · Ctrl+T: main menu' : 'Choose a command · Ctrl+T: debug commands',
    options() {
      const query = this.userInput.toLowerCase().replace(/[-\s]+/g, '')
      const matches = query
        ? options
            .map((option) => ({ option, score: matchScore(option.value.replaceAll('-', ''), query) }))
            .filter(({ score }) => Number.isFinite(score))
            .sort((a, b) => a.score - b.score || a.option.value.length - b.option.value.length)
            .map(({ option }) => option)
        : options

      // Clack normally keeps the prior selection when it still matches the query.
      if (query && query !== lastQuery) {
        this.focusedValue = matches[0]?.value
      }
      lastQuery = query

      return matches
    },
    signal,
    validate: (value) => (value ? undefined : 'Choose a matching command'),
    withGuide,
  })
}

async function readPipedCommand(commands) {
  const reader = createInterface({ input: process.stdin, terminal: false })

  try {
    const { done, value } = await reader[Symbol.asyncIterator]().next()
    if (done) {
      throw new Error('No command selected. Run brick in a terminal or pass a command name as an argument.')
    }

    const choice = value.trim()
    const command = commands.find((name, index) => name === choice || String(index + 1) === choice)
    if (command) {
      return command
    }

    throw new Error(choice ? `Unknown command: ${choice}` : 'Pass a command name as an argument.')
  } finally {
    reader.close()
  }
}

async function selectCommand(commands) {
  if (!process.stdin.isTTY || !process.stdout.isTTY) {
    return readPipedCommand(commands)
  }

  const withGuide = false
  intro(styleText(['bold', 'cyan'], 'Brick'), { withGuide })
  const mainCommands = commands.filter((name) => !debugCommands.includes(name))
  const availableDebugCommands = debugCommands.filter((name) => commands.includes(name))
  let debug = false

  while (true) {
    const controller = new AbortController()
    const onKeypress = (_input, key) => {
      if (key?.ctrl && key.name === 't') {
        queueMicrotask(() => controller.abort())
      }
    }

    process.stdin.on('keypress', onKeypress)
    let command
    try {
      command = await promptCommand(debug ? availableDebugCommands : mainCommands, {
        debug,
        signal: controller.signal,
        withGuide,
      })
    } finally {
      process.stdin.off('keypress', onKeypress)
    }

    if (controller.signal.aborted) {
      debug = !debug
      continue
    }

    if (isCancel(command)) {
      cancel('No command run', { withGuide })
      process.exitCode = 130
      return undefined
    }

    return command
  }
}

try {
  await main()
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error))
  process.exitCode = 1
}
