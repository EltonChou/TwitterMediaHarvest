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
 * Creates a `@migration(version, name?)` class decorator bound to one database
 * and the `upgrade` handler that runs the registered migrations in order.
 */
export const createMigrator = <
  Schema extends DBSchema,
  Version extends IDBVersion,
>(
  dbName: DBName
) => {
  const migrations = new Map<
    IDBVersion,
    { name: string; instance: Migration<Schema> }
  >()

  /**
   * @param name Shown in errors. Defaults to the class name, which is
   * mangled in production builds.
   */
  const migration =
    (version: Version, name?: string) =>
    <T extends new () => Migration<Schema>>(Target: T) => {
      const migrationName = name ?? Target.name
      const existing = migrations.get(version)
      if (existing)
        // ponytail: no file path at runtime; the stack trace points at the
        // decorated file (via source maps).
        throw new Error(
          `Duplicate indexedDB migration. database: ${dbName}, version: ${version}, ` +
            `migration: ${migrationName} conflicts with ${existing.name}`
        )

      registerDB(dbName, version)
      migrations.set(version, { name: migrationName, instance: new Target() })
    }

  const upgrade: Upgrade<Schema> = (
    database,
    oldVersion,
    newVersion,
    transaction,
    event
  ) => {
    for (const version of versionRange(oldVersion, newVersion)) {
      const migrate = migrations.get(version)?.instance[Migrate]
      migrate?.(database, oldVersion, newVersion, transaction, event)
    }
  }

  return { migration, upgrade }
}
