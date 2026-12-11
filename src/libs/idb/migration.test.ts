/**
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */
import { Migrate, type Migration, createMigrator } from './migration'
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
    class M implements Migration<TestSchema> {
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

  it('registers the latest version of the database', () => {
    setup('test-register')
    expect(getDBversion('test-register' as DBName)).toBe(3)
  })

  it('rejects a duplicate version', () => {
    const { migration } = setup('test-duplicate')
    expect(() => {
      @migration(2)
      class Dup implements Migration<TestSchema> {
        [Migrate] = () => {}
      }
      void Dup
    }).toThrow(/migration: Dup conflicts with M/)
  })
})
