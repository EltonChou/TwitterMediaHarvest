/*
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */
import { Migrate, type Migration } from '#libs/idb/migration'
import { migration } from '../migrator'
import type { DownloadDBSchema } from '../schema'
import type { IDBPDatabase } from 'idb'

@migration(2)
export class AddHistory implements Migration {
  constructor(private readonly database: IDBPDatabase<DownloadDBSchema>) {}

  [Migrate]() {
    const historyStore = this.database.createObjectStore('history', {
      keyPath: 'tweetId',
    })
    historyStore.createIndex('byUserName', ['displayName', 'screenName'])
    historyStore.createIndex('byTweetTime', 'tweetTime')
    historyStore.createIndex('byDownloadTime', 'downloadTime')
  }
}
