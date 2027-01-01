/**
 * @jest-environment <rootDir>/jest.environment.ts
 */
import { TweetInfo } from '#domain/valueObjects/tweetInfo'
import {
  articleHasMedia,
  getLinksFromArticle,
  getScreenNameFromLink,
  getTweetIdFromLink,
  isArticleInStatus,
  isArticleInStream,
  isArticlePhotoMode,
  isMediaTile,
  isMediaViewerOpenFor,
  isOwnByEmbedded,
  parseLinks,
  parseTweetInfo,
  selectArtcleMode,
} from './article'
import { getAllByTestId } from '@testing-library/dom'
import 'core-js/actual/url/can-parse'
import * as E from 'fp-ts/Either'
import * as O from 'fp-ts/Option'
import { pipe } from 'fp-ts/lib/function'

declare function setJSDOMURL(url: string): void

const setPath = (path: string) => history.replaceState(null, '', path)
/** X frontend is detected by host (x.com) without a legacy `#react-root`. */
const setIsX = (value: boolean) =>
  setJSDOMURL(value ? 'https://x.com/' : 'http://localhost/')

/** `isArticleInStream` and `isArticleInStatus` read the class count. */
const classes = (count: number) =>
  Array.from({ length: count }, (_, i) => `c${i}`).join(' ')

describe.each([
  {
    context: 'timeline',
    html: `
    <article data-testid="tweet" class="${classes(9)}">
      <div data-testid="User-Name">
        <a href="/birdman46049238"></a>
        <a href="/birdman46049238/status/1852311426666537322"><time></time></a>
      </div>
      <video></video>
    </article>
    `,
    path: '/birdman46049238',
    statusPath: '/birdman46049238/status/1852311426666537322',
    screenName: 'birdman46049238',
    tweetId: '1852311426666537322',
    mode: 'stream',
  },
  {
    context: 'modal',
    html: `
    <div data-testid="tweet">
      <a href="/birdman46049238/status/1852311426666537322"><time></time></a>
      <a href="/birdman46049238/status/1852311426666537322/analytics"></a>
    </div>
    `,
    path: '/birdman46049238/status/1852311426666537322/video/1',
    statusPath: '/birdman46049238/status/1852311426666537322',
    screenName: 'birdman46049238',
    tweetId: '1852311426666537322',
    mode: 'photo',
  },
  {
    context: 'status',
    html: `
    <article data-testid="tweet" class="${classes(6)}">
      <div data-testid="User-Name"><a href="/birdman46049238"></a></div>
      <a href="/birdman46049238/status/1852311426666537322"><time></time></a>
      <video></video>
    </article>
    `,
    path: '/birdman46049238/status/1852311426666537322',
    statusPath: '/birdman46049238/status/1852311426666537322',
    screenName: 'birdman46049238',
    tweetId: '1852311426666537322',
    mode: 'status',
  },
  {
    context: 'edited-status',
    html: `
    <article data-testid="tweet" class="${classes(6)}">
      <div data-testid="User-Name"><a href="/seigura"></a></div>
      <a href="/seigura/status/1842037500065546723/history"><time></time></a>
      <a href="/seigura/status/1842037500065546723/photo/1"></a>
    </article>
    `,
    path: '/seigura/status/1842037500065546723',
    statusPath: '/seigura/status/1842037500065546723',
    screenName: 'seigura',
    tweetId: '1842037500065546723',
    mode: 'status',
  },
  {
    context: 'edited-modal',
    html: `
    <div data-testid="tweet">
      <a href="/seigura/status/1842037500065546723/history"><time></time></a>
      <a href="/seigura/status/1842037500065546723/analytics"></a>
    </div>
    `,
    path: '/seigura/status/1842037500065546723/photo/3',
    statusPath: '/seigura/status/1842037500065546723',
    screenName: 'seigura',
    tweetId: '1842037500065546723',
    mode: 'photo',
  },
  {
    context: 'edited-timeline',
    html: `
    <article data-testid="tweet" class="${classes(9)}">
      <div data-testid="User-Name">
        <a href="/seigura"></a>
        <a href="/seigura/status/1842037500065546723"><time></time></a>
      </div>
      <a href="/seigura/status/1842037500065546723/photo/1"></a>
    </article>
    `,
    path: '/seigura',
    statusPath: '/seigura/status/1842037500065546723',
    screenName: 'seigura',
    tweetId: '1842037500065546723',
    mode: 'stream',
  },
])(
  'unit test for Harvester in $context',
  ({ html, path, statusPath, screenName, tweetId, mode }) => {
    const getArticle = () => getAllByTestId(document.body, 'tweet')[0]

    beforeAll(() => {
      document.body.innerHTML = html
      setPath(path)
    })

    it('can get tweet status link from article', async () => {
      const links = getLinksFromArticle(getArticle())
      expect(links).toContain(statusPath)
    })

    it.each([
      {
        parserTarget: 'screen name',
        parser: getScreenNameFromLink,
        expectedValue: screenName,
      },
      {
        parserTarget: 'tweet id',
        parser: getTweetIdFromLink,
        expectedValue: tweetId,
      },
    ])('can parse $parserTarget from links', ({ parser, expectedValue }) => {
      const links = getLinksFromArticle(getArticle())
      expect(
        pipe(
          links,
          parseLinks(parser),
          O.getOrElse(() => '')
        )
      ).toBe(expectedValue)
    })

    it('can parse tweet info from article', () => {
      const expectedTweetInfo = new TweetInfo({
        screenName: screenName,
        tweetId: tweetId,
      })
      const canParseTweetInfo = pipe(
        getArticle(),
        parseTweetInfo,
        E.match(
          () => false,
          info => expectedTweetInfo.is(info)
        )
      )

      expect(canParseTweetInfo).toBeTruthy()
    })

    it('can check article mode', async () => {
      const article = getArticle()
      expect(isArticleInStatus(article)).toBe(mode === 'status')
      expect(isArticleInStream(article)).toBe(mode === 'stream')
      expect(selectArtcleMode(article)).toBe(mode)
    })

    it('can check article has media', () => {
      expect(articleHasMedia(getArticle())).toBeTrue()
    })
  }
)

it('can check element is own by embedded tweet or not', () => {
  document.body.innerHTML = `
    <article id="main">
      <div data-slot="embedded-tweet-frame">
        <article id="quoted" />
      </div>
    </article>
  `

  const owner = document.getElementById('main')
  const ele = document.getElementById('quoted')

  if (!ele || !owner) throw new Error('HTML is wrongly set')
  expect(isOwnByEmbedded(owner)).toBeFalse()
  expect(isOwnByEmbedded(ele)).toBeTrue()
})

it.each([
  `
  <div data-harvest-observe-id="Media Viewer">
    <div>
      <a href="/someone/status/1/analytics"></a>
    </div>
    <div>
      <ul>
        <li>
          <div>
            <article id="target">
              <a href="/someone/status/1"></a>
            </article>
          </div>
        </li>
        <li>
          <div>
            <article>
              <a href="/someone/status/2"></a>
            </article>
          </div>
        </li>
      </ul>
    </div>
  </div>
  `,
  `
  <div data-harvest-observe-id="Media Viewer">
    <div>
      <a href="/someone/status/1/analytics"></a>
    </div>
    <div>
      <ul>
        <li>
          <div>
            <article>
              <a href="/someone/status/2"></a>
            </article>
          </div>
        </li>
        <li>
          <div>
            <article id="target">
              <a href="/someone/status/1"></a>
            </article>
          </div>
        </li>
      </ul>
    </div>
  </div>
  `,
])('can check media viewer is open for article or not', (html: string) => {
  document.body.innerHTML = html

  const targetArticle = document.getElementById('target')
  const anotherArticle =
    document.querySelector<HTMLElement>('article:not([id])')

  if (!targetArticle) throw new Error('HTML is wrongly set')
  if (!anotherArticle) throw new Error('HTML is wrongly set')

  expect(isMediaViewerOpenFor(targetArticle)).toBeTrue()
  expect(isMediaViewerOpenFor(anotherArticle)).toBeFalse()
})

describe('media viewer without its action bar', () => {
  afterEach(() => setPath('/'))

  it.each([
    {
      name: 'photo url in portal',
      path: '/someone/status/1/photo/1',
      inPortal: true,
      expected: true,
    },
    {
      name: 'video url in portal',
      path: '/someone/status/1/video/1',
      inPortal: true,
      expected: true,
    },
    {
      name: 'other tweet url',
      path: '/someone/status/2/photo/1',
      inPortal: true,
      expected: false,
    },
    {
      name: 'status url',
      path: '/someone/status/1',
      inPortal: true,
      expected: false,
    },
    {
      name: 'article behind viewer',
      path: '/someone/status/1/photo/1',
      inPortal: false,
      expected: false,
    },
  ])(
    'should detect viewer by url when its action bar is gone: $name',
    ({ path, inPortal, expected }) => {
      setPath(path)
      const article =
        '<article id="target"><a href="/someone/status/1/analytics"></a></article>'
      document.body.innerHTML = inPortal
        ? `<div data-base-ui-portal><div data-harvest-observe-id="Media Viewer">${article}</div></div>`
        : `<main>${article}</main>`

      const target = document.getElementById('target')
      if (!target) throw new Error('HTML is wrongly set')

      expect(isMediaViewerOpenFor(target)).toBe(expected)
    }
  )
})

it('should treat the media viewer bar container as photo mode in X', () => {
  setIsX(true)
  document.body.innerHTML = `
  <div aria-label="Media Viewer">
    <div id="bar">
      <div role="group"><a href="/someone/status/1/analytics"></a></div>
    </div>
  </div>
  `

  const bar = document.getElementById('bar')
  if (!bar) throw new Error('HTML is wrongly set')

  expect(isArticlePhotoMode(bar)).toBeTrue()
  expect(getLinksFromArticle(bar)).toEqual(['/someone/status/1/analytics'])
  setIsX(false)
})

describe('media viewer thread in legacy frontend', () => {
  beforeEach(() => {
    document.body.innerHTML = `
    <article id="background">
      <a href="/someone/status/1"><time></time></a>
    </article>
    <div aria-labelledby="modal-header">
      <div><a href="/someone/status/1/analytics"></a></div>
      <div aria-expanded="true">
        <article id="focused">
          <a href="/someone/status/1"><time></time></a>
          <a href="/someone/status/1/analytics"></a>
        </article>
        <article id="reply">
          <a href="/fan/status/2"><time></time></a>
        </article>
      </div>
    </div>
    `
  })

  it.each([
    { context: 'focused tweet', id: 'focused', expected: true },
    { context: 'reply without media', id: 'reply', expected: false },
    { context: 'background tweet', id: 'background', expected: false },
  ])('should check $context is in photo mode', ({ id, expected }) => {
    const article = document.getElementById(id)
    if (!article) throw new Error('HTML is wrongly set')

    expect(isArticlePhotoMode(article)).toBe(expected)
    expect(articleHasMedia(article)).toBe(expected)
  })

  it('should parse tweet info of the focused tweet', () => {
    const article = document.getElementById('focused')
    if (!article) throw new Error('HTML is wrongly set')

    expect(
      pipe(article, getLinksFromArticle, parseLinks(getTweetIdFromLink))
    ).toEqual(O.some('1'))
  })
})

it.each([
  { context: 'native video', link: '', expected: true },
  {
    context: 'link card video',
    link: '<a href="https://example.com" target="_blank"></a>',
    expected: false,
  },
  {
    context: 'live broadcast video',
    link: '<a href="/i/broadcasts/2ybValyRzPnQvQ"></a>',
    expected: false,
  },
])('should check $context has media', ({ link, expected }) => {
  setIsX(true)
  document.body.innerHTML = `
  <article>
    <a href="/someone/status/1"><time></time></a>
    <div><div><video></video></div>${link}</div>
  </article>
  `
  const article = document.querySelector('article')
  if (!article) throw new Error('HTML is wrongly set')

  expect(articleHasMedia(article)).toBe(expected)
  setIsX(false)
})

it('should get links from the analytics link of the article in media viewer thread', () => {
  setIsX(true)
  document.body.innerHTML = `
  <div aria-label="Media Viewer">
    <div>
      <article id="target">
        <div>
          <article>
            <a href="/analytics_fan/status/2"></a>
            <a href="/analytics_fan/status/2/photo/1"></a>
          </article>
        </div>
        <a href="/someone/status/1"></a>
        <a href="/someone/status/1/analytics"></a>
      </article>
    </div>
  </div>
  `

  const article = document.getElementById('target')
  if (!article) throw new Error('HTML is wrongly set')

  expect(getLinksFromArticle(article)).toEqual(['/someone/status/1/analytics'])
  setIsX(false)
})

it('should keep the video of a tweet quoting a card tweet', () => {
  setIsX(true)
  document.body.innerHTML = `
  <article id="target">
    <a href="/someone/status/1"><time></time></a>
    <video></video>
    <div>
      <article>
        <div><div></div><a href="https://example.com" target="_blank"></a></div>
      </article>
    </div>
  </article>
  `
  const article = document.getElementById('target')
  if (!article) throw new Error('HTML is wrongly set')

  expect(articleHasMedia(article)).toBeTrue()
  setIsX(false)
})

it('should not treat a card tweet with a photo link as having media', () => {
  setIsX(true)
  document.body.innerHTML = `
  <article id="target">
    <a href="/someone/status/1"><time></time></a>
    <div>
      <div><a href="/someone/status/1/photo/1"></a></div>
      <a href="https://example.com" target="_blank"></a>
    </div>
  </article>
  `
  const article = document.getElementById('target')
  if (!article) throw new Error('HTML is wrongly set')

  expect(articleHasMedia(article)).toBeFalse()
  setIsX(false)
})

describe('card detection in legacy frontend', () => {
  const hasMedia = (html: string) => {
    document.body.innerHTML = `<article id="target">${html}</article>`
    const article = document.getElementById('target')
    if (!article) throw new Error('HTML is wrongly set')
    return articleHasMedia(article)
  }

  it('should keep the video of a tweet quoting a card tweet', () => {
    expect(
      hasMedia(`
      <a href="/someone/status/1"><time></time></a>
      <video></video>
      <div role="link"><div data-testid="card.wrapper"></div></div>
      `)
    ).toBeTrue()
  })

  it('should ignore the video in a card', () => {
    expect(
      hasMedia(`
      <a href="/someone/status/1"><time></time></a>
      <div data-testid="card.wrapper"><video></video></div>
      `)
    ).toBeFalse()
  })

  it('should keep the video followed by an absolute link', () => {
    expect(
      hasMedia(`
      <a href="/someone/status/1"><time></time></a>
      <div><video></video></div>
      <a href="https://example.com" target="_blank"></a>
      `)
    ).toBeTrue()
  })
})

describe('parseTweetInfo cache', () => {
  const setArticle = (inner: string) => {
    document.body.innerHTML = `<article>${inner}</article>`
    return document.querySelector('article') as HTMLElement
  }
  const link = (href: string) =>
    `<div data-testid="User-Name"><a href="${href}"></a></div>`

  beforeEach(() => {
    setIsX(false)
    setPath('/alice')
  })

  it('returns the cached info on repeated calls', () => {
    const article = setArticle(link('/alice/status/1'))
    const first = parseTweetInfo(article)
    const second = parseTweetInfo(article)

    if (!E.isRight(first) || !E.isRight(second)) throw new Error('parse failed')
    expect(second.right).toBe(first.right)
  })

  it('does not cache failures', () => {
    const article = setArticle('')
    expect(E.isLeft(parseTweetInfo(article))).toBeTrue()

    article.innerHTML = link('/alice/status/1')
    expect(E.isRight(parseTweetInfo(article))).toBeTrue()
  })

  it('re-parses after the page path changes', () => {
    const article = setArticle(link('/alice/status/1'))
    const first = parseTweetInfo(article)

    article.innerHTML = link('/bob/status/2')
    setPath('/bob')
    const second = parseTweetInfo(article)

    if (!E.isRight(first) || !E.isRight(second)) throw new Error('parse failed')
    expect(second.right.tweetId).toBe('2')
  })
})

describe('media grid tile in X', () => {
  const status = '/SpaceX/status/2138757863585546620'
  const tile = (links: string) => `
    <div role="list"><div role="listitem" data-testid="tile">
      <div role="link">${links}</div>
    </div></div>`
  const mediaTile = (kind: string) =>
    tile(`<a href="${status}"></a><a href="${status}/${kind}/1"><img /></a>`)
  const getTile = () => getAllByTestId(document.body, 'tile')[0]

  beforeEach(() => setIsX(true))

  afterEach(() => {
    document.body.innerHTML = ''
    setIsX(false)
  })

  it.each([
    { name: 'a photo tile', kind: 'photo', path: '/SpaceX/media' },
    { name: 'a video tile', kind: 'video', path: '/SpaceX/media' },
    {
      name: 'a tile behind its open media viewer',
      kind: 'photo',
      path: `${status}/photo/1`,
      viewer: `<div data-harvest-observe-id="Media Viewer">
        <a href="${status}/analytics"></a></div>`,
    },
  ])('can parse $name', ({ kind, path, viewer = '' }) => {
    document.body.innerHTML = mediaTile(kind) + viewer
    setPath(path)

    expect(selectArtcleMode(getTile())).toBe('tile')
    expect(isArticlePhotoMode(getTile())).toBeFalse()
    expect(parseTweetInfo(getTile())).toEqual(
      E.right(
        new TweetInfo({ screenName: 'SpaceX', tweetId: '2138757863585546620' })
      )
    )
  })

  it.each([
    { name: 'without a tweet link', html: tile('<a href="/SpaceX"></a>') },
    { name: 'without media', html: tile(`<a href="${status}"></a>`) },
    {
      name: 'inside an article',
      html: `<article>${mediaTile('photo')}</article>`,
    },
  ])('should not treat a list item $name as a tile', ({ html }) => {
    document.body.innerHTML = html

    expect(isMediaTile(getTile())).toBeFalse()
  })
})
