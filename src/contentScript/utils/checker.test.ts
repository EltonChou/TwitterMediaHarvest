/**
 * @jest-environment <rootDir>/jest.environment.ts
 */
import {
  isAnonymousMode,
  isBetaTweetDeck,
  isBusinessRelatedTweet,
  isComposingTweet,
  isDefined,
  isFunctionablePath,
  isInTweetStatus,
  isStreamLoaded,
  isTweetDeck,
  isTwitter,
  isX,
} from './checker'

declare function setJSDOMURL(url: string): void

const setHost = (host: string) => setJSDOMURL(`http://${host}`)

const setPath = (path: string) => history.replaceState(null, '', path)

const setBody = (html: string) => {
  document.body.innerHTML = html
}

afterEach(() => {
  document.body.innerHTML = ''
})

describe('isStreamLoaded', () => {
  describe('on X (no #react-root)', () => {
    beforeEach(() => setHost('x.com'))

    it.each([
      {
        name: 'timeline section is rendered',
        html: '<section><div><ul><li><article /></li></ul></div></section>',
        expected: true,
      },
      {
        name: 'timeline section is not rendered',
        html: '<section><div id="other"></div></section>',
        expected: false,
      },
      {
        name: 'page is empty',
        html: '',
        expected: false,
      },
    ])('should return $expected when $name', ({ html, expected }) => {
      setBody(html)
      expect(isStreamLoaded()).toBe(expected)
    })
  })

  describe('in legacy anonymous mode', () => {
    beforeEach(() => setHost('example.com'))

    const loginLink =
      '<a data-interaction="mobile-top-bar-log-in" href="/login"></a>'

    it('should return true when profile posts are rendered', () => {
      setBody(loginLink)
      // <meta> is a void element in HTML parsing, so build the tree manually.
      const meta = document.createElement('meta')
      meta.setAttribute('content', 'Profile posts')
      meta.appendChild(document.createElement('article'))
      document.body.appendChild(meta)

      expect(isStreamLoaded()).toBe(true)
    })

    it('should return false when profile posts are not rendered', () => {
      setBody(loginLink + '<article></article>')
      expect(isStreamLoaded()).toBe(false)
    })
  })

  describe('on legacy twitter', () => {
    beforeEach(() => setHost('example.com'))

    it.each([
      {
        name: 'both region and article exist',
        html: '<div role="region"><article></article></div>',
        expected: true,
      },
      {
        name: 'only region exists',
        html: '<div role="region"></div>',
        expected: false,
      },
      {
        name: 'only article exists',
        html: '<div><article></article></div>',
        expected: false,
      },
      {
        name: 'neither exists',
        html: '',
        expected: false,
      },
    ])('should return $expected when $name', ({ html, expected }) => {
      setBody(html)
      expect(isStreamLoaded()).toBe(expected)
    })
  })
})

describe('isTweetDeck', () => {
  it.each([
    { host: 'tweetdeck.twitter.com', expected: true },
    { host: 'x.com', expected: false },
    { host: 'example.com', expected: false },
  ])('should return $expected for $host', ({ host, expected }) => {
    setHost(host)
    expect(isTweetDeck()).toBe(expected)
  })
})

describe('isTwitter', () => {
  it.each([
    { host: 'x.com', expected: true },
    { host: 'mobile.x.com', expected: true },
    { host: 'tweetdeck.twitter.com', expected: false },
    { host: 'example.com', expected: false },
  ])('should return $expected for $host', ({ host, expected }) => {
    setHost(host)
    expect(isTwitter()).toBe(expected)
  })
})

describe('isX', () => {
  it.each([
    {
      name: 'on x.com without #react-root',
      host: 'x.com',
      html: '',
      expected: true,
    },
    {
      name: 'on x.com with #react-root',
      host: 'x.com',
      html: '<div id="react-root"></div>',
      expected: false,
    },
    { name: 'not on twitter', host: 'example.com', html: '', expected: false },
  ])('should return $expected when $name', ({ host, html, expected }) => {
    setHost(host)
    setBody(html)
    expect(isX()).toBe(expected)
  })
})

describe('isComposingTweet', () => {
  it.each([
    { path: '/compose/tweet', expected: true },
    { path: '/intent/tweet', expected: true },
    { path: '/home', expected: false },
  ])('should return $expected for $path', ({ path, expected }) => {
    setPath(path)
    expect(isComposingTweet()).toBe(expected)
  })
})

describe('isFunctionablePath', () => {
  it.each([
    { path: '/i/lists/add_member', expected: false },
    { path: '/12345/retweets', expected: false },
    { path: '/12345/likes', expected: false },
    { path: '/compose/tweet', expected: false },
    { path: '/home', expected: true },
  ])('should return $expected for $path', ({ path, expected }) => {
    setPath(path)
    expect(isFunctionablePath()).toBe(expected)
  })
})

describe('isInTweetStatus', () => {
  it.each([
    { path: '/user/status/12345', expected: true },
    { path: '/home', expected: false },
  ])('should return $expected for $path', ({ path, expected }) => {
    setPath(path)
    expect(isInTweetStatus()).toBe(expected)
  })
})

describe('isBetaTweetDeck', () => {
  it.each([
    {
      name: 'in TweetDeck with #react-root',
      host: 'tweetdeck.twitter.com',
      html: '<div id="react-root"></div>',
      expected: true,
    },
    {
      name: 'in TweetDeck without #react-root',
      host: 'tweetdeck.twitter.com',
      html: '',
      expected: false,
    },
    {
      name: 'not in TweetDeck',
      host: 'example.com',
      html: '<div id="react-root"></div>',
      expected: false,
    },
  ])('should return $expected when $name', ({ host, html, expected }) => {
    setHost(host)
    setBody(html)
    expect(isBetaTweetDeck()).toBe(expected)
  })
})

describe('isBusinessRelatedTweet', () => {
  it.each([
    {
      name: 'the element itself is placementTracking',
      html: '<article id="target" data-testid="placementTracking"></article>',
      expected: true,
    },
    {
      name: 'the element contains placementTracking',
      html: '<article id="target"><div data-testid="placementTracking"></div></article>',
      expected: true,
    },
    {
      name: 'the element is within placementTracking',
      html: '<div data-testid="placementTracking"><article id="target"></article></div>',
      expected: true,
    },
    {
      name: 'the element is unrelated to placementTracking',
      html: '<div data-testid="placementTracking"></div><article id="target"></article>',
      expected: false,
    },
  ])('should return $expected when $name', ({ html, expected }) => {
    setBody(html)
    const target = document.getElementById('target') as HTMLElement
    expect(isBusinessRelatedTweet(target)).toBe(expected)
  })
})

describe('isAnonymousMode', () => {
  it.each([
    {
      name: 'an article has a meta child',
      html: '<article><meta content="Profile posts"></article>',
      expected: true,
    },
    {
      name: 'the mobile log-in link exists',
      html: '<a data-interaction="mobile-top-bar-log-in" href="/login"></a>',
      expected: true,
    },
    {
      name: 'neither article meta nor log-in link exists',
      html: '<article></article><a href="/login"></a>',
      expected: false,
    },
  ])('should return $expected when $name', ({ html, expected }) => {
    setBody(html)
    expect(isAnonymousMode()).toBe(expected)
  })
})

describe('isDefined', () => {
  it.each([
    {
      name: 'all parameters are defined',
      params: [1, 'a', {}, []],
      expected: true,
    },
    {
      name: 'any parameter is undefined',
      params: [1, undefined, 'a'],
      expected: false,
    },
    { name: 'null is passed', params: [null], expected: true },
  ])('should return $expected when $name', ({ params, expected }) => {
    expect(isDefined(...params)).toBe(expected)
  })
})
