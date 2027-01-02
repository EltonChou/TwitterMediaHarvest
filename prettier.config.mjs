// SPDX-License-Identifier: MIT
import baseConfig from '@media-harvest-config/prettier'

/** @type {import('prettier').Config} */
const config = {
  ...baseConfig,
  // matches tsconfig `experimentalDecorators`
  importOrderParserPlugins: ['typescript', 'jsx', 'decorators-legacy'],
}

export default config
