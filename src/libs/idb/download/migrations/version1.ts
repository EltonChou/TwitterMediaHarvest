// SPDX-License-Identifier: MPL-2.0
import { Migrate, type Migration } from '#libs/idb/migration'
import { migration } from '../migrator'
import type { DownloadDBSchema } from '../schema'
import type { IDBPDatabase } from 'idb'

@migration(1)
export class Initial implements Migration {
  constructor(private readonly database: IDBPDatabase<DownloadDBSchema>) {}

  [Migrate]() {
    this.database.createObjectStore('record', { keyPath: 'id' })
  }
}
