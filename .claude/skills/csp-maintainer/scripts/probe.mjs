#!/usr/bin/env node
// SPDX-License-Identifier: MIT
// Loads build/chrome in Chromium and reports CSP violations.
// Usage: probe.mjs [allow|block]:[img|connect|style|font|media]:<url> ...
// DNS is blocked: CSP is checked before the network, and the extension must not
// register clients or send telemetry during a test.
import { existsSync } from 'node:fs'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'

const CHECK = /^(allow|block):(img|connect|style|font|media):(\S+)$/
const checks = process.argv.slice(2).map(arg => {
  const match = arg.match(CHECK)
  if (!match) {
    console.error(`bad check "${arg}", expected allow:img:https://host/path`)
    process.exit(2)
  }
  return { arg, expected: match[1], type: match[2], url: match[3] }
})

const extension = resolve('build/chrome')
if (!existsSync(resolve(extension, 'manifest.json'))) {
  console.error('build/chrome not found. Run: yarn build:chrome:all:dev')
  process.exit(2)
}

const { chromium } = createRequire(resolve('package.json'))('@playwright/test')
const context = await chromium.launchPersistentContext('', {
  headless: false,
  args: [
    '--headless=new',
    '--host-resolver-rules=MAP * ~NOTFOUND',
    `--disable-extensions-except=${extension}`,
    `--load-extension=${extension}`,
  ],
})

let failed = false
try {
  const worker =
    context.serviceWorkers()[0] ?? (await context.waitForEvent('serviceworker'))
  const base = new URL('/', worker.url()).href
  await context.addInitScript(() => {
    window.__csp = []
    document.addEventListener('securitypolicyviolation', e =>
      window.__csp.push(`${e.effectiveDirective} blocked ${e.blockedURI}`)
    )
  })

  const visit = async path => {
    const page = await context.newPage()
    await page.goto(base + path, { waitUntil: 'domcontentloaded' })
    await page.waitForSelector('#root > *')
    await page.waitForTimeout(1500)
    const violations = await page.evaluate(() => [...new Set(window.__csp)])
    if (violations.length) failed = true
    console.log(`${violations.length ? 'FAIL' : 'ok  '} page ${path}`)
    violations.forEach(v => console.log(`       ${v}`))
    return page
  }

  const options = await visit('index.html')
  const routes = await options.$$eval('a[href^="#/"]', links => [
    ...new Set(links.map(a => a.getAttribute('href'))),
  ])
  for (const path of ['?tab=popup', ...routes.filter(r => r !== '#/')])
    await (await visit(`index.html${path}`)).close()

  for (const { arg, expected, type, url } of checks) {
    const blocked = await options.evaluate(
      async ({ type, url }) => {
        window.__csp.length = 0
        const load = {
          img: () => (new Image().src = url),
          connect: () => void fetch(url).catch(() => {}),
          media: () => (document.createElement('video').src = url),
          font: () =>
            void new FontFace('t', `url("${url}")`).load().catch(() => {}),
          style: () =>
            document.head.append(
              Object.assign(document.createElement('link'), {
                rel: 'stylesheet',
                href: url,
              })
            ),
        }
        load[type]()
        await new Promise(done => setTimeout(done, 500))
        return window.__csp.some(v => v.startsWith(`${type}-src`))
      },
      { type, url }
    )
    const ok = blocked === (expected === 'block')
    if (!ok) failed = true
    console.log(
      `${ok ? 'ok  ' : 'FAIL'} ${arg} (${blocked ? 'blocked' : 'allowed'})`
    )
  }
} finally {
  await context.close()
}
process.exit(failed ? 1 : 0)
