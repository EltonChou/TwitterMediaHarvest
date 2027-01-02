// SPDX-License-Identifier: MIT
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import LicensePlugin from 'webpack-license-plugin'

const ROOT_DIR = resolve(import.meta.dirname, '..')

/** @param {string} file - File in webpack/third-party-licenses */
const readText = file =>
  readFileSync(
    resolve(import.meta.dirname, 'third-party-licenses', file),
    'utf8'
  )

/**
 * SPDX expressions reviewed as compatible with an MPL-2.0 extension.
 * Review the obligations of a license before you add it here.
 */
const APPROVED_LICENSES = new Set([
  '0BSD',
  'Apache-2.0',
  'BSD-3-Clause',
  'ISC',
  'MIT',
  'MPL-2.0',
  'WTFPL',
  'WTFPL OR ISC',
  '(WTFPL OR MIT)',
])

/** Packages published without a license file. */
const MISSING_TEXTS = {
  '@aws-sdk/nested-clients': readText('Apache-2.0.txt'),
  'truncate-utf8-bytes': readText('WTFPL.txt'),
}

/** Packages in the bundles that webpack does not report as modules. */
export const hiddenPackages = [
  // Compiled into joi's published bundle. To check the list, read `sources` in
  // joi/dist/joi-browser.min.js.map.
  '@hapi/address',
  '@hapi/formula',
  '@hapi/hoek',
  '@hapi/topo',
  // Adds its runtime code to the bundles.
  'webpack',
]

/**
 * @typedef {object} Notice
 * @property {string} title
 * @property {string} source - Where recipients can get the source code
 * @property {string} text - License text
 */

const ICON_NOTE = 'converted to React components by react-icons'

/**
 * Code in the service bundles that is not an npm package of its own.
 * Add an entry when you import a new icon set from react-icons, which only
 * links to the licenses of its sets.
 * @type {Notice[]}
 */
export const serviceNotices = [
  {
    title: 'BoxIcons 2.1.4 (MIT)',
    source: 'https://github.com/atisawd/boxicons',
    text: readText('boxicons.txt'),
  },
  {
    title: `Font Awesome Free 5.15.4 by Fonticons, Inc. (CC BY 4.0, https://creativecommons.org/licenses/by/4.0/), ${ICON_NOTE}`,
    source: 'https://fontawesome.com',
    text: readText('font-awesome-5.txt'),
  },
  {
    title: `Font Awesome Free 6.5.2 by Fonticons, Inc. (CC BY 4.0, https://creativecommons.org/licenses/by/4.0/), ${ICON_NOTE}`,
    source: 'https://fontawesome.com',
    text: readText('font-awesome-6.txt'),
  },
  {
    title: 'Ionicons 4.6.3 (MIT)',
    source: 'https://github.com/ionic-team/ionicons',
    text: readText('ionicons-4.txt'),
  },
  {
    title: 'Lucide 0.462.0 (ISC)',
    source: 'https://github.com/lucide-icons/lucide',
    text: readText('lucide.txt'),
  },
  {
    title: `Material Design icons 4.0.0 (Apache-2.0), ${ICON_NOTE}`,
    source: 'https://github.com/google/material-design-icons',
    text: readText('Apache-2.0.txt'),
  },
  {
    title: `Remix Icon 4.2.0 (Apache-2.0), ${ICON_NOTE}`,
    source: 'https://github.com/Remix-Design/RemixIcon',
    text: readText('Apache-2.0.txt'),
  },
  {
    title: 'Tabler Icons 3.2.0 (MIT)',
    source: 'https://github.com/tabler/tabler-icons',
    text: readText('tabler-icons.txt'),
  },
  {
    title: 'turbo-stream 2 (MIT), included in react-router',
    source: 'https://github.com/jacob-ebey/turbo-stream',
    text: readText('turbo-stream.txt'),
  },
  {
    title:
      'twitter-text (Apache-2.0), Copyright 2018 Twitter, Inc., hashtag matching ported and modified',
    source: 'https://github.com/twitter/twitter-text',
    text: readText('Apache-2.0.txt'),
  },
]

/**
 * @param {{ name: string, version: string, license: string, licenseText: string | null }} packageMeta
 * @returns {Notice}
 */
const toNotice = ({ name, version, license, licenseText }) => {
  const text = licenseText || MISSING_TEXTS[name]
  if (!text)
    throw new Error(
      `${name}@${version} has no license file. Add its text to webpack/third-party-licenses.mjs`
    )
  return {
    title: `${name}@${version} (${license})`,
    source: `https://www.npmjs.com/package/${name}/v/${version}`,
    text,
  }
}

/**
 * Notices with the same license text share one copy of it.
 * @param {Notice[]} notices
 */
const render = notices => {
  if (notices.length === 0) return ''

  /** @type {Map<string, string[]>} */
  const titlesByText = new Map()
  for (const { title, source, text } of notices) {
    const key = text.replace(/\r\n/g, '\n').trim()
    const titles = titlesByText.get(key) ?? []
    titlesByText.set(key, [...titles, `${title}\n  ${source}`])
  }

  return [
    'Third-party software included in this extension\n',
    ...[...titlesByText].map(
      ([text, titles]) => `${titles.join('\n')}\n\n${text}\n`
    ),
  ].join(`\n${'='.repeat(80)}\n\n`)
}

/**
 * Ships the licenses of bundled third-party code with the extension.
 * Fails the build when a license is missing or not reviewed.
 * Emits no file when there is nothing to list.
 *
 * @param {object} options
 * @param {string} options.name - Unique per config: they share one output directory
 * @param {string[]} [options.packages] - Packages to list besides the bundled ones
 * @param {Notice[]} [options.notices] - Code that is not an npm package
 */
export const makeLicensePlugin = ({ name, packages = [], notices = [] }) => {
  const outputFilename = `THIRD_PARTY_LICENSES.${name}.txt`

  const plugin = new LicensePlugin({
    unacceptableLicenseTest: license => !APPROVED_LICENSES.has(license),
    includePackages: () =>
      packages.map(packageName =>
        resolve(ROOT_DIR, 'node_modules', packageName)
      ),
    outputFilename,
    additionalFiles: {
      // The same name replaces the plugin's default JSON output.
      [outputFilename]: bundled =>
        render([
          ...bundled.map(toNotice).sort((a, b) => (a.title < b.title ? -1 : 1)),
          ...notices,
        ]),
    },
  })

  return {
    /** @param {import('webpack').Compiler} compiler */
    apply(compiler) {
      plugin.apply(compiler)
      // The plugin always writes its file, even without packages.
      compiler.hooks.emit.tap('EmptyLicenseFile', compilation => {
        if (compilation.getAsset(outputFilename)?.source.size() === 0)
          compilation.deleteAsset(outputFilename)
      })
    },
  }
}
