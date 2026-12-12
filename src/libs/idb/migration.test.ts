/**
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */
import {
  Migrate,
  type Migration,
  type UpgradeArgs,
  createMigrator,
} from './migration'
import { type DBName, getDBversion } from './registry'
import type { DBSchema, IDBPDatabase, IDBPTransaction } from 'idb'

interface TestSchema extends DBSchema {
  store: { key: string; value: string }
}

const setup = (dbName: string) => {
  const { migration, upgrade } = createMigrator<TestSchema, number>(
    dbName as DBName
  )
  const ran: number[] = []

  for (const version of [1, 2, 3]) {
    @migration(version)
    class M implements Migration {
      [Migrate] = () => {
        ran.push(version)
      }
    }
    void M
  }

  const run = (oldVersion: number, newVersion: number) =>
    upgrade(
      {} as IDBPDatabase<TestSchema>,
      oldVersion,
      newVersion,
      {} as IDBPTransaction<TestSchema, 'store'[], 'versionchange'>,
      {} as IDBVersionChangeEvent
    )

  return { migration, ran, run }
}

describe('createMigrator', () => {
  it.each([
    {
      name: 'fresh install',
      oldVersion: 0,
      newVersion: 3,
      expected: [1, 2, 3],
    },
    { name: 'partial upgrade', oldVersion: 1, newVersion: 3, expected: [2, 3] },
    { name: 'up to date', oldVersion: 3, newVersion: 3, expected: [] },
  ])(
    'runs pending migrations in order: $name',
    ({ oldVersion, newVersion, expected }) => {
      const { ran, run } = setup(`test-run-${oldVersion}`)
      run(oldVersion, newVersion)
      expect(ran).toEqual(expected)
    }
  )

  it('constructs migrations with the upgrade arguments', () => {
    const { migration, upgrade } = createMigrator<TestSchema, number>(
      'test-arguments' as DBName
    )
    const constructed = jest.fn()
    const migrated = jest.fn()

    @migration(1)
    class M implements Migration {
      constructor(...args: UpgradeArgs<TestSchema>) {
        constructed(...args)
      }

      [Migrate](...args: unknown[]) {
        migrated(...args)
      }
    }
    void M
    expect(constructed).not.toHaveBeenCalled()

    const args: UpgradeArgs<TestSchema> = [
      {} as IDBPDatabase<TestSchema>,
      0,
      1,
      {} as IDBPTransaction<TestSchema, 'store'[], 'versionchange'>,
      {} as IDBVersionChangeEvent,
    ]
    upgrade(...args)

    expect(constructed.mock.calls).toEqual([args])
    expect(migrated.mock.calls).toEqual([[]])
  })

  it('registers the latest version of the database', () => {
    setup('test-register')
    expect(getDBversion('test-register' as DBName)).toBe(3)
  })

  it.each([
    {
      case: 'given names',
      firstName: 'first',
      secondName: 'second',
      expected: /migration: second conflicts with first/,
    },
    {
      case: 'class names when unnamed',
      firstName: undefined,
      secondName: undefined,
      expected: /migration: Second conflicts with First/,
    },
  ])(
    'rejects a duplicate version, reporting $case',
    ({ firstName, secondName, expected }) => {
      const { migration } = createMigrator<TestSchema, number>(
        `test-duplicate-${firstName}` as DBName
      )

      @migration(1, firstName)
      class First implements Migration {
        [Migrate] = () => {}
      }
      void First

      expect(() => {
        @migration(1, secondName)
        class Second implements Migration {
          [Migrate] = () => {}
        }
        void Second
      }).toThrow(expected)
    }
  )
})
