/**
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */
/**
 * The registry always store the latest version of db.
 */
import type { IDBVersion } from './base'

export const enum DBName {
  Download = 'download',
}

const DBRegistry: Map<DBName, IDBVersion> = new Map([])

export const registerDB = (name: DBName, version: IDBVersion) => {
  const latestVersion = DBRegistry.get(name)
  if (latestVersion === undefined || version >= latestVersion)
    DBRegistry.set(name, version)
}

export const getDBversion = (name: DBName): IDBVersion | undefined =>
  DBRegistry.get(name)
