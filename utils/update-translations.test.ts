/**
 * @jest-environment node
 */
// SPDX-License-Identifier: MIT
import { spawnSync } from 'child_process'
import fs from 'fs'
import os from 'os'
import path from 'path'

const script = path.resolve(__dirname, 'update-translations.mjs')

const header = `msgid ""
msgstr "Content-Type: text/plain; charset=utf-8\\n"
`

const entry = (msgid: string, msgstr: string) => `
msgctxt "options"
msgid "${msgid}"
msgstr "${msgstr}"
`

describe('update-translations', () => {
  let cwd: string

  const localePath = (file: string) => path.join(cwd, 'locales', file)
  const runScript = () =>
    spawnSync(process.execPath, [script], { cwd, encoding: 'utf8' })

  beforeEach(() => {
    cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'update-translations-'))
    fs.mkdirSync(path.join(cwd, 'locales'))
  })

  afterEach(() => {
    fs.rmSync(cwd, { recursive: true, force: true })
  })

  it.each([
    {
      name: 'removes a string that is not in the template',
      template: entry('Keep', ''),
      existing: entry('Keep', 'Behalten') + entry('Old', 'Alt'),
      expected: entry('Keep', 'Behalten'),
    },
    {
      name: 'adds a new string without a translation',
      template: entry('Keep', '') + entry('New', ''),
      existing: entry('Keep', 'Behalten'),
      expected: entry('Keep', 'Behalten') + entry('New', ''),
    },
  ])('$name', ({ template, existing, expected }) => {
    fs.writeFileSync(localePath('template.pot'), header + template)
    fs.writeFileSync(localePath('de.po'), header + existing)

    expect(runScript().status).toBe(0)
    expect(fs.readFileSync(localePath('de.po'), 'utf8').trim()).toBe(
      (header + expected).trim()
    )
  })

  it('exits with an error when the template is missing', () => {
    expect(runScript().status).toBe(1)
  })
})
