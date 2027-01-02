/**
 * @jest-environment jsdom
 */
// SPDX-License-Identifier: MPL-2.0

const TRACKED_URL =
  'https://api.x.com/graphql/aFq0sIZGLPFhDrTzq51DRg/UserOriginalsTimeline?variables=%7B%7D'
const TRACKED_PATH = '/graphql/aFq0sIZGLPFhDrTzq51DRg/UserOriginalsTimeline'

const makeResponse = (status: number, body: string) =>
  ({ status, clone: () => ({ text: async () => body }) }) as unknown as Response

const flushPromises = () => new Promise(resolve => setTimeout(resolve, 0))

describe('fetch response capturing', () => {
  const originalFetch = jest.fn<Promise<Response>, Parameters<typeof fetch>>()
  const listener = jest.fn<
    void,
    [CustomEvent<MediaHarvest.MediaResponseDetail>]
  >()

  const realFetch = window.fetch

  beforeAll(async () => {
    window.fetch = originalFetch
    await import('./injectFetch')
    document.addEventListener('mh:media-response', listener)
  })

  afterAll(() => {
    window.fetch = realFetch
    document.removeEventListener('mh:media-response', listener)
  })

  afterEach(() => jest.resetAllMocks())

  it.each([
    'UserRepliesTimeline',
    'UserRepostsTimeline',
    'UserVideoTimeline',
    'likesQuery',
    'BookmarkTimeline',
    'tweetNotificationsQuery',
    'ListTimeline',
    'HomeTimeline',
    'TweetResultByRestId',
  ])('should track %s', async queryName => {
    originalFetch.mockResolvedValue(makeResponse(200, '{}'))

    await fetch(`https://api.x.com/graphql/queryId/${queryName}`)
    await flushPromises()

    expect(listener).toHaveBeenCalledTimes(1)
    expect(listener.mock.calls[0][0].detail.path).toBe(
      `/graphql/queryId/${queryName}`
    )
  })

  it.each([
    { inputType: 'string', input: TRACKED_URL },
    { inputType: 'URL', input: new URL(TRACKED_URL) },
    { inputType: 'Request', input: { url: TRACKED_URL } as Request },
  ])(
    'should dispatch the body of a tracked 200 response ($inputType input)',
    async ({ input }) => {
      const response = makeResponse(200, '{"data":{}}')
      originalFetch.mockResolvedValue(response)

      await expect(fetch(input)).resolves.toBe(response)
      await flushPromises()

      expect(listener).toHaveBeenCalledTimes(1)
      expect(listener.mock.calls[0][0].detail).toEqual({
        path: TRACKED_PATH,
        status: 200,
        body: '{"data":{}}',
      })
    }
  )

  it.each([
    {
      reason: 'untracked path',
      url: 'https://api.x.com/graphql/a/Viewer',
      status: 200,
    },
    { reason: 'non-200 status', url: TRACKED_URL, status: 429 },
  ])('should not dispatch for $reason', async ({ url, status }) => {
    originalFetch.mockResolvedValue(makeResponse(status, '{}'))

    await fetch(url)
    await flushPromises()

    expect(listener).not.toHaveBeenCalled()
  })

  it('should pass a rejected fetch through unchanged', async () => {
    const error = new TypeError('Failed to fetch')
    originalFetch.mockRejectedValue(error)

    await expect(fetch(TRACKED_URL)).rejects.toBe(error)
    await flushPromises()

    expect(listener).not.toHaveBeenCalled()
  })
})

describe('XMLHttpRequest response capturing', () => {
  const listener = jest.fn<
    void,
    [CustomEvent<MediaHarvest.MediaResponseDetail>]
  >()
  const originalParse = URL.parse

  const loadXhr = (url: string, status: number, body: string) => {
    const xhr = new XMLHttpRequest()
    xhr.open('GET', url)
    Object.defineProperties(xhr, {
      status: { value: status },
      responseURL: { value: url },
      responseText: { value: body },
    })
    xhr.dispatchEvent(new ProgressEvent('load'))
  }

  beforeAll(async () => {
    await import('./injectFetch')
    document.addEventListener('mh:media-response', listener)
    // Chrome/Edge < 126 lack URL.parse; the injection must not depend on it.
    // @ts-expect-error simulate an older browser
    delete URL.parse
  })

  afterAll(() => {
    URL.parse = originalParse
    document.removeEventListener('mh:media-response', listener)
  })

  afterEach(() => jest.resetAllMocks())

  it('should dispatch the body of a tracked 200 response', () => {
    loadXhr(TRACKED_URL, 200, '{"data":{}}')

    expect(listener).toHaveBeenCalledTimes(1)
    expect(listener.mock.calls[0][0].detail).toEqual({
      path: TRACKED_PATH,
      status: 200,
      body: '{"data":{}}',
    })
  })

  it.each([
    {
      reason: 'untracked path',
      url: 'https://api.x.com/graphql/a/Viewer',
      status: 200,
    },
    { reason: 'non-200 status', url: TRACKED_URL, status: 429 },
  ])('should not dispatch for $reason', ({ url, status }) => {
    loadXhr(url, status, '{}')

    expect(listener).not.toHaveBeenCalled()
  })
})
