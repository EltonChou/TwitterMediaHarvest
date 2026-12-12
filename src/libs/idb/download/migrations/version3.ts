/*
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */
import type { Migration } from '#libs/idb/migration'
import { Migrate } from '#libs/idb/migration'
import { migration } from '../migrator'
import type { DownloadDBSchema } from '../schema'
import type { IDBPDatabase } from 'idb'

@migration(3)
export class AddHashtag implements Migration {
  constructor(private readonly database: IDBPDatabase<DownloadDBSchema>) {}

  [Migrate]() {
    this.database.createObjectStore('hashtag', { keyPath: 'name' })
  }
}
