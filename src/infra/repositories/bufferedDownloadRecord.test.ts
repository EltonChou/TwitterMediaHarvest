// SPDX-License-Identifier: MPL-2.0
import { MockDownloadRecordRepo } from '#mocks/repositories/downloadRecord'
import { toErrorResult, toSuccessResult } from '#utils/result'
import { generateDownloadRecord } from '#utils/test/downloadRecord'
import { BufferedDownloadRecordRepository } from './bufferedDownloadRecord'

const setup = () => {
  const persisted = new MockDownloadRecordRepo()
  const save = jest.spyOn(persisted, 'save').mockResolvedValue(undefined)
  const removeById = jest
    .spyOn(persisted, 'removeById')
    .mockResolvedValue(undefined)
  const getById = jest
    .spyOn(persisted, 'getById')
    .mockResolvedValue(toErrorResult(new Error('not found')))
  const record = generateDownloadRecord()
  const id = record.mapBy(props => props.downloadId)
  return {
    repo: new BufferedDownloadRecordRepository(persisted),
    save,
    removeById,
    getById,
    record,
    id,
  }
}

it('keeps a saved record in memory without persisting it', async () => {
  const { repo, save, record, id } = setup()

  await repo.save(record)

  expect(save).not.toHaveBeenCalled()
  expect((await repo.getById(id)).value).toBe(record)
})

it('reads the persisted record when nothing is buffered', async () => {
  const { repo, getById, record, id } = setup()
  getById.mockResolvedValueOnce(toSuccessResult(record))

  expect((await repo.getById(id)).value).toBe(record)
})

it.each([
  { name: 'a buffered record', buffered: true, persists: true },
  { name: 'an unknown id', buffered: false, persists: false },
])('flushes $name', async ({ buffered, persists }) => {
  const { repo, save, getById, record, id } = setup()
  if (buffered) await repo.save(record)

  await repo.flush(id)

  expect(save.mock.calls).toEqual(persists ? [[record]] : [])
  expect((await repo.getById(id)).value).toBeUndefined()
  expect(getById).toHaveBeenCalledWith(id)
})

it.each([
  { name: 'before the flush', flushFirst: false },
  { name: 'after the flush', flushFirst: true },
])(
  'removes the record from memory and storage $name',
  async ({ flushFirst }) => {
    const { repo, save, removeById, record, id } = setup()
    await repo.save(record)
    if (flushFirst) await repo.flush(id)

    await repo.removeById(id)
    await repo.flush(id)

    expect(removeById).toHaveBeenCalledWith(id)
    expect(save).toHaveBeenCalledTimes(flushFirst ? 1 : 0)
    expect((await repo.getById(id)).value).toBeUndefined()
  }
)

describe('write ordering', () => {
  const deferred = () => {
    let resolve!: (value: UnsafeTask) => void
    const promise = new Promise<UnsafeTask>(r => (resolve = r))
    return { promise, resolve }
  }

  const setupHeldSave = () => {
    const context = setup()
    const pendingSave = deferred()
    const calls: string[] = []
    context.save.mockImplementationOnce(async () => {
      calls.push('save:start')
      const result = await pendingSave.promise
      calls.push('save:end')
      return result
    })
    context.removeById.mockImplementation(async () => {
      calls.push('remove')
    })
    return { ...context, pendingSave, calls }
  }

  it('deletes from storage only after a pending flush is saved', async () => {
    const { repo, record, id, pendingSave, calls } = setupHeldSave()
    await repo.save(record)

    const flushed = repo.flush(id)
    const removed = repo.removeById(id)
    await Promise.resolve()
    expect(calls).toEqual(['save:start'])

    pendingSave.resolve(undefined)
    await Promise.all([flushed, removed])

    expect(calls).toEqual(['save:start', 'save:end', 'remove'])
    expect((await repo.getById(id)).value).toBeUndefined()
  })

  it('still serves the record from memory while its flush is saving', async () => {
    const { repo, record, id, pendingSave } = setupHeldSave()
    await repo.save(record)

    const flushed = repo.flush(id)

    expect((await repo.getById(id)).value).toBe(record)
    pendingSave.resolve(undefined)
    await flushed
  })

  it('keeps writing after a save fails', async () => {
    const { repo, save, removeById, record, id } = setup()
    save.mockRejectedValueOnce(new Error('idb'))
    await repo.save(record)

    await expect(repo.flush(id)).rejects.toThrow('idb')
    await repo.removeById(id)

    expect(removeById).toHaveBeenCalledWith(id)
  })
})
