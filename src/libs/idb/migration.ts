/**
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */
import { type IDBVersion, versionRange } from './base'
import { type DBName, registerDB } from './registry'
import type { DBSchema, OpenDBCallbacks } from 'idb'

export const Migrate: unique symbol = Symbol('migrate')

export type Upgrade<Schema extends DBSchema> = NonNullable<
  OpenDBCallbacks<Schema>['upgrade']
>

export interface Migration<Schema extends DBSchema> {
  [Migrate]: Upgrade<Schema>
}

/**
 * Creates a `@migration(version)` class decorator bound to one database
 * and the `upgrade` handler that runs the registered migrations in order.
 */
export const createMigrator = <
  Schema extends DBSchema,
  Version extends IDBVersion,
>(
  dbName: DBName
) => {
  const migrations = new Map<IDBVersion, Migration<Schema>>()

  const migration =
    (version: Version) =>
    <T extends new () => Migration<Schema>>(Target: T) => {
      const existing = migrations.get(version)
      if (existing)
        // ponytail: no file path at runtime; the stack trace points at the
        // decorated file (via source maps). Class names are mangled in prod.
        throw new Error(
          `Duplicate indexedDB migration. database: ${dbName}, version: ${version}, ` +
            `migration: ${Target.name} conflicts with ${existing.constructor.name}`
        )

      registerDB(dbName, version)
      migrations.set(version, new Target())
    }

  const upgrade: Upgrade<Schema> = (
    database,
    oldVersion,
    newVersion,
    transaction,
    event
  ) => {
    for (const version of versionRange(oldVersion, newVersion)) {
      migrations
        .get(version)
        ?.[Migrate](database, oldVersion, newVersion, transaction, event)
    }
  }

  return { migration, upgrade }
}
