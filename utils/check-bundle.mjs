#!/usr/bin/env node
// SPDX-License-Identifier: MIT
// Fails when built bundles contain code that store reviewers flag as obfuscated.
// Example: core-js's IE-only `Object.create` fallback ("java" + "script:" iframe,
// ActiveX "htmlfile"). It is swapped out in webpack.common.config.mjs; this guards
// against a dependency or config change bringing it back.
import { readFile, readdir } from 'fs/promises'
import { join, resolve } from 'path'

const BUILD_DIR = resolve(process.argv[2] ?? 'build')

const FORBIDDEN = [
  { name: 'ActiveX fallback', pattern: /ActiveXObject/ },
  { name: 'ActiveX htmlfile document', pattern: /["']htmlfile["']/ },
  { name: 'split "javascript:" URL', pattern: /["']java["']\s*\+/ },
]

const files = (await readdir(BUILD_DIR, { recursive: true })).filter(f =>
  f.endsWith('.js')
)

if (files.length === 0) {
  console.error(`error: no .js files found in ${BUILD_DIR}; build first`)
  process.exit(1)
}

let failed = false
for (const file of files) {
  const code = await readFile(join(BUILD_DIR, file), 'utf8')
  for (const { name, pattern } of FORBIDDEN) {
    const match = code.match(pattern)
    if (!match) continue
    failed = true
    const snippet = code.slice(Math.max(0, match.index - 60), match.index + 60)
    console.error(`error: ${name} in ${file}\n  ...${snippet}...`)
  }
}

if (failed) process.exit(1)
console.log(`ok: ${files.length} bundle files in ${BUILD_DIR} are clean`)
