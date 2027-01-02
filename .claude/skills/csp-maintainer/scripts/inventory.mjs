#!/usr/bin/env node
// SPDX-License-Identifier: MIT
// Lists leads for a CSP audit: current policies, origins, env hosts and
// resource-loading code. It reports evidence only; it does not decide.
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

const SKIP = /\.(test|spec)\.|[\\/](mocks|test|tests|test-data|__\w+__)[\\/]/
const NOISE = /^https?:\/\/(mozilla\.org|www\.w3\.org|developer\.)/
const ORIGIN = /\b(?:https?|wss?):\/\/[\w*.-]+/g
const LOADERS =
  /\bfetch\(|XMLHttpRequest|sendBeacon|new (Request|WebSocket|EventSource|Worker|FontFace|Image)\(|importScripts|WebAssembly|createObjectURL|readAsDataURL|<(img|Image|iframe|video|audio|Avatar)\b|\bfallbackSrc=|@import|url\(|\bhostname:|\b(?:data:(?:image|font)|blob:)/

const read = file => readFileSync(file, 'utf8')
const section = title => console.log(`\n# ${title}`)

section('Policies')
for (const name of readdirSync('src').filter(f =>
  /^manifest.*\.json$/.test(f)
)) {
  const manifest = JSON.parse(read(join('src', name)))
  const csp = manifest.content_security_policy
  console.log(`\n## src/${name} (MV${manifest.manifest_version})`)
  const policies = typeof csp === 'string' ? { '(string)': csp } : (csp ?? {})
  if (!csp) console.log('no policy: the browser default applies')
  if (csp && (typeof csp === 'string') !== (manifest.manifest_version === 2))
    console.log('WARNING: wrong policy format for this manifest version')
  for (const [key, policy] of Object.entries(policies)) {
    const known = ['(string)', 'extension_pages', 'sandbox'].includes(key)
    console.log(known ? key : `WARNING: browsers ignore unknown key "${key}"`)
    for (const directive of policy.split(';').filter(d => d.trim()))
      console.log(`  ${directive.trim()}`)
  }
  console.log(
    `host_permissions: ${(manifest.host_permissions ?? []).join(' ')}`
  )
}

const origins = new Map()
const loaders = []
for (const entry of readdirSync('src', { recursive: true })) {
  const file = join('src', entry)
  if (!/\.(tsx?|jsx?|html|s?css)$/.test(file) || SKIP.test(file)) continue
  read(file)
    .split('\n')
    .forEach((line, i) => {
      const at = `${file.replaceAll('\\', '/')}:${i + 1}`
      for (const [origin] of line.matchAll(ORIGIN))
        if (!NOISE.test(origin))
          origins.set(origin, (origins.get(origin) ?? new Set()).add(at))
      if (LOADERS.test(line))
        loaders.push(`${at}  ${line.trim().slice(0, 100)}`)
    })
}

section('Origins in source (comments and links included)')
for (const [origin, places] of [...origins].sort())
  console.log(`${origin}\n  ${[...places].join('\n  ')}`)

section('Env hosts (values are not printed)')
for (const file of ['.env', 'dev.env', 'sample.env'].filter(existsSync))
  for (const line of read(file).split('\n')) {
    const [, name, value] =
      line.match(/^(\w*(?:HOST|DSN|URL|REGION)\w*)\s*=\s*["']?([^"'\s]*)/) ?? []
    if (!name) continue
    const host = value.replace(/^\w+:\/\//, '').replace(/^[^@/]*@/, '')
    console.log(`${file} ${name}: ${host.split('/')[0] || '(empty)'}`)
  }

section('Code that can load a resource')
console.log(loaders.join('\n'))
