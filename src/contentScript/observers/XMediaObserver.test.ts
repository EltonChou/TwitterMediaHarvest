/**
 * @jest-environment jsdom
 * @jest-environment-options {"url": "https://x.com/"}
 */
// SPDX-License-Identifier: MPL-2.0
import { sleep } from '#helpers/time'
import makeHarvester from '../core'
import XMediaObserver from './XMediaObserver'
import { waitFor } from '@testing-library/dom'

jest.mock('../core', () => ({ __esModule: true, default: jest.fn() }))

/**
 * Let pending observer callbacks run. Only for staging separate mutation
 * batches or asserting nothing happened; use `waitFor` to await an outcome.
 */
const flush = () => sleep(0)

/**
 * Observers mark `<body>` and keep watching it, so swap in a fresh one:
 * the old observers stay on a detached body that nothing mutates again,
 * not even jsdom's teardown.
 */
afterEach(() => {
  document.documentElement.replaceChild(
    document.createElement('body'),
    document.body
  )
  jest.mocked(makeHarvester).mockClear()
  history.replaceState(null, '', '/')
})

it('should check an article again when its video mounts later', async () => {
  document.body.innerHTML = `
  <main>
    <section><div><ul>
      <li><article>
        <a href="/someone/status/1"><time></time></a>
        <div id="media"></div>
      </article></li>
    </ul></div></section>
  </main>
  `
  const observer = new XMediaObserver()
  observer.observeContentSection()
  await flush()
  expect(makeHarvester).not.toHaveBeenCalled()

  document.getElementById('media')?.append(document.createElement('video'))

  await waitFor(() =>
    expect(makeHarvester).toHaveBeenCalledWith(
      document.querySelector('article')
    )
  )
})

it('should handle every article in a thread item', async () => {
  document.body.innerHTML = `
  <main>
    <section><div><ul><li><article /></li></ul></div></section>
  </main>
  `
  const observer = new XMediaObserver()
  observer.observeContentSection()

  const item = document.createElement('li')
  item.innerHTML = [1, 2]
    .map(
      id => `
      <div><article>
        <a href="/someone/status/${id}"><time></time></a>
        <a href="/someone/status/${id}/photo/1"></a>
      </article></div>`
    )
    .join('')
  document.querySelector('ul')?.append(item)

  await waitFor(() => expect(makeHarvester).toHaveBeenCalledTimes(2))
})

describe('articles changing inside a mounted list item', () => {
  const photo = '<a href="/someone/status/1/photo/1"></a>'
  const post = (media: string) => `
    <div><a href="/someone/status/1"></a><article>
      <a href="/someone/status/1"></a>${media}
    </article></div>`
  const repost = (media: string) => `
    <div><a href="/someone/status/1"></a><article>
      <article>
        <a href="/someone/status/1"></a><div class="media">${media}</div>
      </article>
    </article></div>`
  const item = () => document.querySelector('li')!
  const replaceContent = (html: string) => () => {
    item().innerHTML = html
  }

  it.each([
    {
      name: 'a post is replaced',
      initial: post(photo),
      change: replaceContent(post(photo)),
    },
    {
      name: 'a repost is replaced',
      initial: repost(photo),
      change: replaceContent(repost(photo)),
    },
    {
      name: 'an empty item is filled',
      initial: '',
      change: replaceContent(repost(photo)),
    },
    {
      name: 'the video of a repost mounts later',
      initial: repost(''),
      change: () =>
        item().querySelector('.media')!.append(document.createElement('video')),
    },
  ])(
    'should handle the outer article when $name',
    async ({ initial, change }) => {
      document.body.innerHTML = `
    <main><section><div><ul>
      <li>${initial}</li><li><article></article></li>
    </ul></div></section></main>`
      const observer = new XMediaObserver()
      observer.observeContentSection()
      await flush()
      expect(makeHarvester).not.toHaveBeenCalled()

      change()

      await waitFor(() => expect(makeHarvester).toHaveBeenCalledTimes(1))
      expect(makeHarvester).toHaveBeenCalledWith(
        item().querySelector('article')
      )
    }
  )
})

describe('full scans', () => {
  const article = `<article>
    <a href="/someone/status/1"><time></time></a>
    <a href="/someone/status/1/photo/1"></a>
  </article>`

  beforeEach(() => {
    document.head.innerHTML = '<title>Home</title>'
    document.body.innerHTML = `<main><section><ul><li>${article}</li></ul></section></main>`
  })

  afterEach(() => {
    document.head.innerHTML = ''
  })

  it('should handle articles rendered before observing', async () => {
    new XMediaObserver().observe()

    await waitFor(() =>
      expect(makeHarvester).toHaveBeenCalledWith(
        document.querySelector('article')
      )
    )
  })

  it('should keep following the title after X replaces its node', async () => {
    new XMediaObserver().observe()
    await waitFor(() => expect(makeHarvester).toHaveBeenCalled())

    document.head.innerHTML = '<title>Profile</title>'
    jest.mocked(makeHarvester).mockClear()
    // Any change in `main` finds the new title.
    document.querySelector('main')!.append(document.createElement('div'))
    await waitFor(() => expect(makeHarvester).toHaveBeenCalledTimes(1))

    document.title = 'Post'
    await waitFor(() => expect(makeHarvester).toHaveBeenCalledTimes(2))
  })
})

it('should follow a stream that replaces the old one', async () => {
  const stream = (id: number) => `<section><ul><li><article>
    <a href="/someone/status/${id}"><time></time></a>
    <a href="/someone/status/${id}/photo/1"></a>
  </article></li></ul></section>`
  const main = document.createElement('main')
  main.innerHTML = stream(1)
  document.body.append(main)
  new XMediaObserver().observe()
  await waitFor(() => expect(makeHarvester).toHaveBeenCalledTimes(1))

  main.innerHTML = stream(2)
  await waitFor(() => expect(makeHarvester).toHaveBeenCalledTimes(2))

  // The new stream is observed too, not only scanned.
  const article = document.querySelector('article')!
  article.replaceWith(article.cloneNode(true))
  await waitFor(() => expect(makeHarvester).toHaveBeenCalledTimes(3))
})

it('should not check articles for changes outside the stream', async () => {
  document.body.innerHTML = `<main><div id="header"></div><section><ul><li><article>
    <a href="/someone/status/1"><time></time></a>
    <a href="/someone/status/1/photo/1"></a>
  </article></li></ul></section></main>`
  new XMediaObserver().observe()
  await waitFor(() => expect(makeHarvester).toHaveBeenCalledTimes(1))

  document.getElementById('header')!.append(document.createElement('div'))

  // A full scan would run in the next animation frame.
  await sleep(50)
  expect(makeHarvester).toHaveBeenCalledTimes(1)
})

it('should reveal a sensitive quoted article in a new item', async () => {
  document.body.innerHTML = '<main><section><ul></ul></section></main>'
  const onClick = jest.fn()
  document.body.addEventListener('click', e => {
    onClick()
    // X unmounts the button once clicked.
    if (e.target instanceof Element) e.target.remove()
  })
  new XMediaObserver({ autoRevealNsfw: true }).observeContentSection()

  const button = '<div role="button" style="filter: blur(1px)"></div>'
  document.querySelector('ul')!.innerHTML =
    `<li><article>${button}<article>${button}</article></article></li>`

  await waitFor(() => expect(onClick).toHaveBeenCalledTimes(2))
})

const viewerBar = `
  <div id="viewer-bar"><div role="group">
    <button data-engagement-action="share"></button>
  </div></div>`

const mountViewerPortal = (content: string) => {
  const portal = document.createElement('div')
  portal.setAttribute('data-base-ui-portal', '')
  portal.innerHTML = `<div role="presentation">${content}</div>`
  document.body.append(portal)
  return portal
}

it('should handle the media viewer bar when its thread is collapsed', async () => {
  new XMediaObserver().observePortal()

  mountViewerPortal(viewerBar)

  await waitFor(() =>
    expect(makeHarvester).toHaveBeenCalledWith(
      document.getElementById('viewer-bar')
    )
  )
})

it('should only check the touched article when the media viewer is open', async () => {
  const article = (id: number) => `
    <li><article>
      <a href="/someone/status/${id}"><time></time></a>
      <a href="/someone/status/${id}/photo/1"></a>
    </article></li>`
  document.body.innerHTML = `
  <main><section><div><ul>${article(1)}${article(2)}</ul></div></section></main>`
  mountViewerPortal(viewerBar)
  const observer = new XMediaObserver()
  observer.observeContentSection()

  const touched = document.querySelector('article')!
  touched.append(document.createElement('div'))

  await waitFor(() => expect(makeHarvester).toHaveBeenCalledWith(touched))
  // A full scan would run in the next animation frame.
  await sleep(50)
  expect(makeHarvester).toHaveBeenCalledTimes(1)
})

it('should watch for the media viewer before any stream loads', async () => {
  new XMediaObserver().observe()

  mountViewerPortal(viewerBar)

  await waitFor(() =>
    expect(makeHarvester).toHaveBeenCalledWith(
      document.getElementById('viewer-bar')
    )
  )
})

it('should handle the media viewer when its thread mounts after the portal', async () => {
  new XMediaObserver().observePortal()

  // The viewer portal mounts first; the conversation loads later.
  const portal = mountViewerPortal(viewerBar)
  await flush()

  portal.firstElementChild!.insertAdjacentHTML(
    'beforeend',
    `
  <div><article>
    <a href="/someone/status/1"><time></time></a>
    <a href="/someone/status/1/photo/1"></a>
  </article></div>`
  )

  await waitFor(() =>
    expect(makeHarvester).toHaveBeenCalledWith(portal.querySelector('article'))
  )
})

it('should handle the media viewer thread when its media fails to load', async () => {
  history.pushState(null, '', '/someone/status/1/photo/1')
  new XMediaObserver().observePortal()

  // Failed media unmounts the viewer's action bar.
  const portal = mountViewerPortal('<button>Retry</button>')
  await flush()

  portal.firstElementChild!.insertAdjacentHTML(
    'beforeend',
    `
  <div><article>
    <a href="/someone/status/1/analytics"></a>
  </article></div>`
  )

  await waitFor(() =>
    expect(makeHarvester).toHaveBeenCalledWith(portal.querySelector('article'))
  )
})

describe('media grid with auto reveal', () => {
  const tile = `
    <div role="listitem"><div role="link"><div>
      <div class="size-full blur-2xl"><img /></div>
      <div class="bg-black/55">Content warning</div>
    </div></div></div>`
  const gridItem = `<li><div><div role="list">${tile}</div></div></li>`
  const blurs = () => [...document.querySelectorAll<HTMLElement>('.blur-2xl')]

  beforeEach(() => {
    document.body.innerHTML = `<main><section><div><ul></ul></div></section></main>`
  })

  it.each([
    {
      name: 'a grid item mounting with its tiles',
      grow: () =>
        document.querySelector('ul')!.insertAdjacentHTML('beforeend', gridItem),
    },
    {
      name: 'tiles appended to a mounted grid',
      grow: async () => {
        document.querySelector('ul')!.innerHTML = gridItem
        await flush()
        document
          .querySelector('[role="list"]')!
          .insertAdjacentHTML('beforeend', tile)
      },
    },
  ])('should reveal $name', async ({ grow }) => {
    new XMediaObserver({ autoRevealNsfw: true }).observeContentSection()

    await grow()

    await waitFor(() => {
      expect(blurs().length).toBeGreaterThan(0)
      blurs().forEach(b => expect(b.style.filter).toBe('none'))
    })
  })
})

describe('download buttons in the media grid', () => {
  const tile = (id: number) => `
    <div role="listitem"><div role="link">
      <a href="/someone/status/${id}"></a>
      <a href="/someone/status/${id}/photo/1"><img /></a>
    </div></div>`
  const grid = `<li><div><div role="list">${tile(1)}</div></div></li>`
  const tiles = () => [...document.querySelectorAll('[role="listitem"]')]
  const handled = () => jest.mocked(makeHarvester).mock.calls.map(([t]) => t)

  it.each([
    { name: 'rendered before observing', initial: grid, grow: () => {} },
    {
      name: 'of a grid mounting later',
      initial: '',
      grow: () => {
        document.querySelector('ul')!.innerHTML = grid
      },
    },
    {
      name: 'appended to a mounted grid',
      initial: grid,
      grow: () =>
        document
          .querySelector('[role="list"]')!
          .insertAdjacentHTML('beforeend', tile(2)),
    },
  ])('should handle tiles $name', async ({ initial, grow }) => {
    document.body.innerHTML = `<main><section><ul>${initial}</ul></section></main>`
    new XMediaObserver().observe()
    await flush()

    grow()

    await waitFor(() => expect(new Set(handled())).toEqual(new Set(tiles())))
  })

  it('should skip a tile that has a button', async () => {
    document.body.innerHTML = `<main><section><ul>${grid}</ul></section></main>`
    tiles()[0].insertAdjacentHTML('beforeend', '<div class="harvester"></div>')
    new XMediaObserver().observe()

    // A full scan runs in the next animation frame.
    await sleep(50)
    expect(makeHarvester).not.toHaveBeenCalled()
  })
})
