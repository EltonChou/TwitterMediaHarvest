/**
 * @jest-environment jsdom
 */
// SPDX-License-Identifier: MPL-2.0
import {
  type DiagnosticsResult,
  ExtensionStatus,
  WorkflowStatus,
  makeDownloadCheckingListener,
  useExtensionConflictDiagnostic,
} from './useExtensionConflictDiagnostic'
import { act, renderHook } from '@testing-library/react'
import {
  type Downloads,
  downloads,
  permissions,
  runtime,
} from 'webextension-polyfill'

describe('useExtensionConflictDiagnostic', () => {
  const setEnabled = jest.fn()
  const changeListeners = new Set<
    (delta: Downloads.OnChangedDownloadDeltaType) => void
  >()

  /**
   * Fake browser: every extension in `renamers` renames each download while its listener is registered.
   * Disabling drops the listener; enabling registers it again only when `registersOnEnable`.
   */
  const fakeBrowser = ({
    renamers,
    registersOnEnable,
  }: {
    renamers: string[]
    registersOnEnable: boolean
  }) => {
    const listening = new Set(renamers)
    setEnabled.mockImplementation(async (id: string, enabled: boolean) => {
      if (!enabled) listening.delete(id)
      else if (registersOnEnable && renamers.includes(id)) listening.add(id)
    })
    downloads.download = jest.fn(
      async ({
        filename: requested = '',
        conflictAction,
      }: Downloads.DownloadOptionsType) => {
        // A leftover test file exists: only `overwrite` keeps the requested name,
        // otherwise uniquify inserts a counter before the extension.
        const kept =
          conflictAction === 'overwrite'
            ? requested
            : requested.replace(/(\.[^.]+)$/, ' (1)$1')
        const filename =
          listening.size > 0 ? '/dl/renamed.mhtest' : `/dl/${kept}`
        downloads.search = jest.fn().mockResolvedValue([
          {
            id: 1,
            url: runtime.getURL('static/TEST.data'),
            filename,
          } as Downloads.DownloadItem,
        ])
        // Only listeners still registered when the download completes hear about it.
        setTimeout(() =>
          changeListeners.forEach(listener =>
            listener({
              id: 1,
              state: { previous: 'in_progress', current: 'complete' },
            })
          )
        )
        return 1
      }
    )
  }

  const runDiagnose = (result: { current: DiagnosticsResult }) =>
    act(async () => {
      const done = result.current.diagnose()
      await jest.runAllTimersAsync()
      await done
    })

  beforeAll(() => {
    permissions.request = jest.fn().mockResolvedValue(true)
    permissions.remove = jest.fn().mockResolvedValue(true)
    runtime.getURL = jest.fn(path => `chrome-extension://self/${path}`)
    // jest-webextension-mock provides neither `management` nor `downloads.onChanged`.
    Object.assign(chrome, {
      management: {
        getAll: jest.fn().mockResolvedValue([
          { id: 'ext-a', type: 'extension', enabled: true, name: 'A' },
          { id: 'ext-b', type: 'extension', enabled: true, name: 'B' },
        ]),
        setEnabled,
      },
    })
    Object.assign(downloads, {
      onChanged: {
        addListener: jest.fn(listener => changeListeners.add(listener)),
        removeListener: jest.fn(listener => changeListeners.delete(listener)),
      },
    })
  })

  beforeEach(() => jest.useFakeTimers())

  afterEach(() => {
    jest.useRealTimers()
    jest.clearAllMocks()
  })

  it.each<{
    name: string
    renamers: string[]
    registersOnEnable: boolean
    statuses: Record<string, ExtensionStatus>
    disablesExtensions: boolean
  }>([
    {
      name: 'no conflict: ends after the baseline without disabling anything',
      renamers: [],
      registersOnEnable: true,
      statuses: {
        'ext-a': ExtensionStatus.COMPATIBLE,
        'ext-b': ExtensionStatus.COMPATIBLE,
      },
      disablesExtensions: false,
    },
    {
      name: 'conflict: identifies the renaming extension',
      renamers: ['ext-b'],
      registersOnEnable: true,
      statuses: {
        'ext-a': ExtensionStatus.COMPATIBLE,
        'ext-b': ExtensionStatus.CONFLICTED,
      },
      disablesExtensions: true,
    },
    {
      name: 'conflict hidden by late listener registration: reported as unidentified',
      renamers: ['ext-b'],
      registersOnEnable: false,
      statuses: {
        'ext-a': ExtensionStatus.UNKNOWN,
        'ext-b': ExtensionStatus.UNKNOWN,
      },
      disablesExtensions: true,
    },
  ])(
    '$name',
    async ({ renamers, registersOnEnable, statuses, disablesExtensions }) => {
      fakeBrowser({ renamers, registersOnEnable })
      const { result } = renderHook(() => useExtensionConflictDiagnostic())

      await runDiagnose(result)

      expect(result.current.status).toBe(WorkflowStatus.COMPLETED)
      expect(
        Object.fromEntries(
          Object.entries(result.current.installed).map(([id, ext]) => [
            id,
            ext.status,
          ])
        )
      ).toEqual(statuses)
      expect(setEnabled.mock.calls.some(([, enabled]) => !enabled)).toBe(
        disablesExtensions
      )
    }
  )

  it.each<{
    name: string
    renamers: string[]
    failingCall: number
    statuses: Record<string, ExtensionStatus>
    message: string
  }>([
    {
      name: 'baseline download fails: still tests each extension',
      renamers: [],
      failingCall: 1,
      statuses: {
        'ext-a': ExtensionStatus.COMPATIBLE,
        'ext-b': ExtensionStatus.COMPATIBLE,
      },
      message: 'No conflicted extensions found.',
    },
    {
      name: "an extension's download fails: marks it unknown and tests the rest",
      renamers: ['ext-b'],
      failingCall: 2,
      statuses: {
        'ext-a': ExtensionStatus.UNKNOWN,
        'ext-b': ExtensionStatus.CONFLICTED,
      },
      message: 'conflicted extension(s) detected.',
    },
  ])(
    'completes when a test download cannot start ($name)',
    async ({ renamers, failingCall, statuses, message }) => {
      fakeBrowser({ renamers, registersOnEnable: true })
      const download = downloads.download
      let calls = 0
      downloads.download = jest.fn(options =>
        ++calls === failingCall
          ? Promise.reject(new Error('temporary'))
          : download(options)
      )
      const { result } = renderHook(() => useExtensionConflictDiagnostic())

      await runDiagnose(result)

      expect(result.current.status).toBe(WorkflowStatus.COMPLETED)
      expect(result.current.message).toContain(message)
      expect(
        Object.fromEntries(
          Object.entries(result.current.installed).map(([id, ext]) => [
            id,
            ext.status,
          ])
        )
      ).toEqual(statuses)
      expect(changeListeners.size).toBe(0)
    }
  )

  it('reports an error when installed extensions cannot be listed', async () => {
    fakeBrowser({ renamers: [], registersOnEnable: true })
    ;(chrome.management.getAll as jest.Mock).mockRejectedValueOnce(
      new Error('unavailable')
    )
    const { result } = renderHook(() => useExtensionConflictDiagnostic())

    await runDiagnose(result)

    expect(result.current.status).toBe(WorkflowStatus.ERROR)
    expect(result.current.message).toContain(
      'Failed to list installed extensions.'
    )
    expect(downloads.download).not.toHaveBeenCalled()
    expect(permissions.remove).toHaveBeenCalledOnce()
  })

  it('listens for download changes only while a test download runs', async () => {
    fakeBrowser({ renamers: ['ext-b'], registersOnEnable: true })
    const { result } = renderHook(() => useExtensionConflictDiagnostic())

    await runDiagnose(result)

    expect(result.current.status).toBe(WorkflowStatus.COMPLETED)
    expect(changeListeners.size).toBe(0)
  })

  /** Revoked once, and only after every management and download call has been made. */
  const expectRevokedLast = () => {
    expect(permissions.remove).toHaveBeenCalledOnce()
    expect(permissions.remove).toHaveBeenCalledWith({
      permissions: ['management'],
    })
    const [revoked] = jest.mocked(permissions.remove).mock.invocationCallOrder
    const lastBrowserCall = Math.max(
      ...jest.mocked(chrome.management.getAll).mock.invocationCallOrder,
      ...setEnabled.mock.invocationCallOrder,
      ...jest.mocked(downloads.download).mock.invocationCallOrder
    )
    expect(lastBrowserCall).toBeLessThan(revoked)
  }

  it.each<{ name: string; setup: () => void }>([
    {
      name: 'no conflict',
      setup: () => fakeBrowser({ renamers: [], registersOnEnable: true }),
    },
    {
      name: 'conflict identified',
      setup: () =>
        fakeBrowser({ renamers: ['ext-b'], registersOnEnable: true }),
    },
    {
      name: 'conflict unidentified',
      setup: () =>
        fakeBrowser({ renamers: ['ext-b'], registersOnEnable: false }),
    },
    {
      name: 'no test download can start',
      setup: () => {
        fakeBrowser({ renamers: [], registersOnEnable: true })
        downloads.download = jest.fn().mockRejectedValue(new Error('blocked'))
      },
    },
    {
      name: 'installed extensions cannot be listed',
      setup: () => {
        fakeBrowser({ renamers: [], registersOnEnable: true })
        ;(chrome.management.getAll as jest.Mock).mockRejectedValueOnce(
          new Error('unavailable')
        )
      },
    },
  ])(
    'revokes the management permission when the diagnosis ends ($name)',
    async ({ setup }) => {
      setup()
      const { result } = renderHook(() => useExtensionConflictDiagnostic())

      await runDiagnose(result)

      expectRevokedLast()
    }
  )

  it('revokes the management permission when the diagnosis is aborted', async () => {
    fakeBrowser({ renamers: ['ext-b'], registersOnEnable: true })
    const { result } = renderHook(() => useExtensionConflictDiagnostic())

    let done: Promise<void> = Promise.resolve()
    act(() => {
      done = result.current.diagnose()
    })
    act(() => result.current.abort())
    await act(async () => {
      await jest.runAllTimersAsync()
      await done
    })

    expect(result.current.status).toBe(WorkflowStatus.ABORTED)
    expectRevokedLast()
  })

  it('does not revoke a permission that was never granted', async () => {
    fakeBrowser({ renamers: ['ext-b'], registersOnEnable: true })
    jest.mocked(permissions.request).mockResolvedValueOnce(false)
    const { result } = renderHook(() => useExtensionConflictDiagnostic())

    await runDiagnose(result)

    expect(result.current.status).toBe(WorkflowStatus.ERROR)
    expect(permissions.remove).not.toHaveBeenCalled()
  })

  it.each<{ name: string; disableFails: boolean; status: WorkflowStatus }>([
    { name: 'all disabled', disableFails: false, status: WorkflowStatus.INIT },
    {
      name: 'disabling fails',
      disableFails: true,
      status: WorkflowStatus.ERROR,
    },
  ])(
    'revokes the management permission after disabling conflicted extensions ($name)',
    async ({ disableFails, status }) => {
      fakeBrowser({ renamers: ['ext-b'], registersOnEnable: true })
      const { result } = renderHook(() => useExtensionConflictDiagnostic())
      await runDiagnose(result)
      jest.clearAllMocks()
      if (disableFails) setEnabled.mockRejectedValueOnce(new Error('locked'))

      await act(() => result.current.disableConflicted())

      expect(setEnabled).toHaveBeenCalledExactlyOnceWith('ext-b', false)
      expect(result.current.status).toBe(status)
      expectRevokedLast()
    }
  )

  it('does not revoke when disabling conflicted extensions is not granted', async () => {
    fakeBrowser({ renamers: ['ext-b'], registersOnEnable: true })
    const { result } = renderHook(() => useExtensionConflictDiagnostic())
    await runDiagnose(result)
    jest.clearAllMocks()
    jest.mocked(permissions.request).mockResolvedValueOnce(false)

    await act(() => result.current.disableConflicted())

    expect(result.current.status).toBe(WorkflowStatus.ERROR)
    expect(setEnabled).not.toHaveBeenCalled()
    expect(permissions.remove).not.toHaveBeenCalled()
  })
})

describe('makeDownloadCheckingListener', () => {
  const testDataUrl = 'chrome-extension://self/static/TEST.data'
  const onCompatible = jest.fn()
  const onConflicted = jest.fn()
  const onInterrupted = jest.fn()
  const listener = makeDownloadCheckingListener({
    onCompatible,
    onConflicted,
    onInterrupted,
  })

  beforeAll(() => {
    runtime.getURL = jest.fn(path => `chrome-extension://self/${path}`)
    downloads.removeFile = jest.fn().mockResolvedValue(undefined)
    downloads.erase = jest.fn().mockResolvedValue([])
  })

  afterEach(() => jest.clearAllMocks())

  // `DownloadDelta.state` is a StringDelta: real deltas carry both sides of the transition.
  const completed = { previous: 'in_progress', current: 'complete' }
  const interrupted = { previous: 'in_progress', current: 'interrupted' }
  const resumed = { previous: 'interrupted', current: 'in_progress' }

  it.each<{
    name: string
    state: Downloads.StringDelta
    url: string
    filename: string
    result: 'compatible' | 'conflicted' | 'unknown' | 'ignored'
  }>([
    {
      name: 'test file keeps its name',
      state: completed,
      url: testDataUrl,
      filename: '/dl/mh-conflict-test.mhtest',
      result: 'compatible',
    },
    {
      name: 'test file keeps its name on Windows',
      state: completed,
      url: testDataUrl,
      filename: 'C:\\Users\\me\\Downloads\\mh-conflict-test.mhtest',
      result: 'compatible',
    },
    {
      // `overwrite` is requested, so a uniquify counter means another extension's suggestion won.
      name: 'test file gets a uniquify counter',
      state: completed,
      url: testDataUrl,
      filename: '/dl/mh-conflict-test (1).mhtest',
      result: 'conflicted',
    },
    {
      name: 'test file name kept only as a suffix',
      state: completed,
      url: testDataUrl,
      filename: '/dl/renamed-mh-conflict-test.mhtest',
      result: 'conflicted',
    },
    {
      name: 'test file renamed by another extension',
      state: completed,
      url: testDataUrl,
      filename: '/dl/renamed.mhtest',
      result: 'conflicted',
    },
    {
      name: 'unrelated download completes',
      state: completed,
      url: 'https://example.com/photo.jpg',
      filename: '/dl/photo.jpg',
      result: 'ignored',
    },
    {
      name: 'test file resumed after interruption',
      state: resumed,
      url: testDataUrl,
      filename: '/dl/mh-conflict-test.mhtest',
      result: 'ignored',
    },
    {
      name: 'test file interrupted',
      state: interrupted,
      url: testDataUrl,
      filename: '/dl/mh-conflict-test.mhtest',
      result: 'unknown',
    },
    {
      name: 'unrelated download interrupted',
      state: interrupted,
      url: 'https://example.com/photo.jpg',
      filename: '/dl/photo.jpg',
      result: 'ignored',
    },
  ])('$name -> $result', async ({ state, url, filename, result }) => {
    downloads.search = jest
      .fn()
      .mockResolvedValue([{ id: 1, url, filename } as Downloads.DownloadItem])

    await listener({ id: 1, state })

    const judged = result === 'compatible' || result === 'conflicted'
    expect(onCompatible).toHaveBeenCalledTimes(result === 'compatible' ? 1 : 0)
    expect(onConflicted).toHaveBeenCalledTimes(result === 'conflicted' ? 1 : 0)
    expect(onInterrupted).toHaveBeenCalledTimes(result === 'unknown' ? 1 : 0)
    // Interrupted downloads may have no file on disk, so only erase the record.
    expect(downloads.removeFile).toHaveBeenCalledTimes(judged ? 1 : 0)
    expect(downloads.erase).toHaveBeenCalledTimes(result === 'ignored' ? 0 : 1)
  })

  it.each<{
    name: string
    state: Downloads.StringDelta
    fail: 'search' | 'removeFile' | 'erase'
    reported: jest.Mock
  }>([
    {
      // Can't tell whether it was the test download: report no answer instead of hanging.
      name: 'looking up the download fails',
      state: completed,
      fail: 'search',
      reported: onInterrupted,
    },
    {
      name: 'removing the test file fails',
      state: completed,
      fail: 'removeFile',
      reported: onCompatible,
    },
    {
      name: 'erasing the interrupted record fails',
      state: interrupted,
      fail: 'erase',
      reported: onInterrupted,
    },
  ])(
    'still reports once and resolves when $name',
    async ({ state, fail, reported }) => {
      downloads.search = jest.fn().mockResolvedValue([
        {
          id: 1,
          url: testDataUrl,
          filename: '/dl/mh-conflict-test.mhtest',
        } as Downloads.DownloadItem,
      ])
      jest.mocked(downloads[fail]).mockRejectedValueOnce(new Error(fail))

      await expect(listener({ id: 1, state })).resolves.toBeUndefined()

      expect(reported).toHaveBeenCalledOnce()
      expect(
        onCompatible.mock.calls.length +
          onConflicted.mock.calls.length +
          onInterrupted.mock.calls.length
      ).toBe(1)
    }
  )
})
