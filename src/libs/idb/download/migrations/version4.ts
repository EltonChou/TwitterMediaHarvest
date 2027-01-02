// SPDX-License-Identifier: MPL-2.0
import { Migrate, type Migration, type UpgradeArgs } from '#libs/idb/migration'
import { migration } from '../migrator'
import type { DownloadDBSchema } from '../schema'

@migration(4)
export class AddRecordTweetIdIndex implements Migration {
  private readonly transaction: UpgradeArgs<DownloadDBSchema>[3]

  constructor(...[, , , transaction]: UpgradeArgs<DownloadDBSchema>) {
    this.transaction = transaction
  }

  [Migrate]() {
    // A tweet can have several media records, so the index is not unique.
    this.transaction
      .objectStore('record')
      .createIndex('byTweetId', 'tweetInfo.tweetId')
  }
}
