/*
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */
import { Migrate, type Migration, type Upgrade } from '#libs/idb/migration'
import { migration } from '../migrator'
import type { DownloadDBSchema } from '../schema'

@migration(4)
export class AddRecordTweetIdIndex implements Migration<DownloadDBSchema> {
  [Migrate]: Upgrade<DownloadDBSchema> = (_db, _old, _new, transaction) => {
    // A tweet can have several media records, so the index is not unique.
    transaction
      .objectStore('record')
      .createIndex('byTweetId', 'tweetInfo.tweetId')
  }
}
