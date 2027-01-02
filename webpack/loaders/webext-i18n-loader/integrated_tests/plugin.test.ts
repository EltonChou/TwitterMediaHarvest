// SPDX-License-Identifier: MIT
import { getHashStore } from '../src/hashStore'
import { WebextI18nPlugin } from '../src/plugin'
import fs from 'fs/promises'
import { Volume, createFsFromVolume } from 'memfs'
import os from 'os'
import path from 'path'
import webpack from 'webpack'

const LOCALES = ['en', 'ja', 'zh_TW']

const makePo = (message: string) => `msgid ""
msgstr ""
"Content-Type: text/plain; charset=UTF-8\\n"

msgctxt "page"
msgid "greeting"
msgstr "${message}"
`

describe('integrated test for plugin emitting', () => {
  let rootDir: string
  let compiler: webpack.Compiler
  let emitted: string[]
  let written: string[]

  const writePo = (locale: string, message: string) =>
    fs.writeFile(path.join(rootDir, `${locale}.po`), makePo(message))

  const build = () => {
    emitted = []
    written = []
    return new Promise<void>((resolve, reject) => {
      compiler.run((err, stats) => {
        if (err) return reject(err)
        if (stats?.hasErrors()) return reject(stats.toJson().errors)
        resolve()
      })
    })
  }

  const readMessages = (locale: string) =>
    JSON.parse(
      (
        compiler.outputFileSystem as unknown as {
          readFileSync: (file: string, encoding: string) => string
        }
      ).readFileSync(
        path.join(rootDir, 'out', '_locales', locale, 'messages.json'),
        'utf8'
      )
    )

  const filesOf = (locales: string[]) =>
    locales.map(locale => `_locales/${locale}/messages.json`)

  beforeEach(async () => {
    getHashStore().msgIdHash.clear()
    rootDir = await fs.mkdtemp(path.join(os.tmpdir(), 'webext-i18n-plugin-'))
    await fs.writeFile(path.join(rootDir, 'index.js'), '')
    await Promise.all(LOCALES.map(locale => writePo(locale, 'hello')))

    compiler = webpack({
      mode: 'development',
      context: rootDir,
      entry: './index.js',
      output: {
        path: path.join(rootDir, 'out'),
        // Same as the extension build: webpack must not hide needless writes.
        compareBeforeEmit: false,
      },
      plugins: [new WebextI18nPlugin({ poDir: rootDir })],
    })
    compiler.outputFileSystem = createFsFromVolume(
      new Volume()
    ) as unknown as webpack.OutputFileSystem

    compiler.hooks.thisCompilation.tap('test', compilation => {
      const emitAsset = compilation.emitAsset.bind(compilation)
      compilation.emitAsset = (file, ...args) => {
        if (file.startsWith('_locales/')) emitted.push(file)
        emitAsset(file, ...args)
      }
    })
    compiler.hooks.assetEmitted.tap('test', file => {
      if (file.startsWith('_locales/')) written.push(file)
    })

    await build()
  })

  afterEach(async () => {
    await new Promise(resolve => compiler.close(resolve))
    await fs.rm(rootDir, { recursive: true, force: true })
  })

  it('emits and writes each locale once in the initial build', () => {
    expect(emitted.sort()).toEqual(filesOf(LOCALES))
    expect(written.sort()).toEqual(filesOf(LOCALES))
  })

  it('does not rewrite unchanged locales, but keeps them as assets', async () => {
    await build()

    expect(emitted.sort()).toEqual(filesOf(LOCALES))
    expect(written).toEqual([])
  })

  it('rewrites only the locale whose po file changed', async () => {
    await writePo('ja', 'konnichiwa')
    await build()

    expect(written).toEqual(filesOf(['ja']))
    expect(readMessages('ja')).toEqual({
      page_greeting: { message: 'konnichiwa' },
    })
  })

  it('rewrites every locale when message ids change', async () => {
    const hash = getHashStore().saveMsgId('greeting')
    await build()

    expect(written.sort()).toEqual(filesOf(LOCALES))
    expect(readMessages('en')).toEqual({
      [`page_${hash}`]: { message: 'hello' },
    })
  })
})
