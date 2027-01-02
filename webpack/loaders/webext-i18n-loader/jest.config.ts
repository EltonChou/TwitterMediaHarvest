// SPDX-License-Identifier: MIT
import type { JestConfigWithTsJest } from 'ts-jest'
import { createJsWithBabelPreset } from 'ts-jest'

const presetConfig = createJsWithBabelPreset({
  //...options
  tsconfig: './tsconfig.test.json',
})

const jestConfig: JestConfigWithTsJest = {
  ...presetConfig,
  roots: ['<rootDir>'],
  coveragePathIgnorePatterns: ['dist/*'],
}

export default jestConfig
