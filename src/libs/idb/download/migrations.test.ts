/*
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */
import { generateDownloadRecordItem } from '#utils/test/downloadRecordItem'
import { DBName, getDBversion } from '../registry'
import './migrations'
import { upgrade } from './migrator'
import type { DownloadDBSchema } from './schema'
import { type IDBPDatabase, deleteDB, openDB } from 'idb'

const STEPWISE_DB = 'download-stepwise'
const latest = getDBversion(DBName.Download)!
const versions = Array.from({ length: latest }, (_, i) => i + 1)

const open = (version: number, name: string = DBName.Download) =>
  openDB<DownloadDBSchema>(name, version, { upgrade })

const dumpSchema = (db: IDBPDatabase<DownloadDBSchema>) => {
  const tx = db.transaction([...db.objectStoreNames], 'readonly')
  return Object.fromEntries(
    [...db.objectStoreNames].map(name => {
      const store = tx.objectStore(name)
      return [
        name,
        {
          keyPath: store.keyPath,
          autoIncrement: store.autoIncrement,
          indexes: Object.fromEntries(
            [...store.indexNames].map(indexName => {
              const { keyPath, unique, multiEntry } = store.index(indexName)
              return [indexName, { keyPath, unique, multiEntry }]
            })
          ),
        },
      ]
    })
  )
}

afterEach(async () => {
  await deleteDB(DBName.Download)
  await deleteDB(STEPWISE_DB)
})

describe('download IDB migrations', () => {
  it.each(versions)('schema at version %i', async version => {
    const db = await open(version)
    expect(dumpSchema(db)).toMatchSnapshot()
    db.close()
  })

  it('upgrading one version at a time matches a fresh install', async () => {
    for (const version of versions) (await open(version, STEPWISE_DB)).close()
    const stepwise = await open(latest, STEPWISE_DB)
    const fresh = await open(latest)

    expect(dumpSchema(stepwise)).toEqual(dumpSchema(fresh))

    stepwise.close()
    fresh.close()
  })

  it('keeps existing records when upgrading from version 1 to latest', async () => {
    const record = generateDownloadRecordItem()
    const v1 = await open(1)
    await v1.put('record', record)
    v1.close()

    const db = await open(latest)
    expect(await db.get('record', record.id)).toEqual(record)
    db.close()
  })

  it('indexes records saved before version 4 by tweet id', async () => {
    const record = generateDownloadRecordItem()
    const v3 = await open(3)
    await v3.put('record', record)
    v3.close()

    const db = await open(4)
    expect(
      await db.getAllFromIndex('record', 'byTweetId', record.tweetInfo.tweetId)
    ).toEqual([record])
    db.close()
  })
})
