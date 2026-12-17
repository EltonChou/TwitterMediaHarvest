/**
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */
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
