// SPDX-License-Identifier: MPL-2.0
import { DBName, getDBversion, registerDB } from './registry'

describe('indexedDB registry', () => {
  it('always record latest version of database', () => {
    registerDB(DBName.Download, 1)
    registerDB(DBName.Download, 2)
    registerDB(DBName.Download, 6)
    registerDB(DBName.Download, 2)

    expect(getDBversion(DBName.Download)).toBe(6)
  })
})
