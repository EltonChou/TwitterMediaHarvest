/**
 * @jest-environment jsdom
 */
// SPDX-License-Identifier: MPL-2.0
import { createElementFromHTML, revealGridTiles } from './helper'

/** A tile of X's media grid (a `role="list"` inside one stream `li`). */
const gridTile = (sensitive: boolean) => `
  <div role="listitem">
    <div role="link">
      <a></a>
      <div>
        <div class="${sensitive ? 'size-full blur-2xl' : 'size-full'}">
          <img class="size-full" />
        </div>
        ${sensitive ? '<div class="absolute inset-0 bg-black/55">Content warning</div>' : ''}
      </div>
    </div>
  </div>`

const makeGrid = (...tiles: boolean[]) => {
  const li = document.createElement('li')
  li.innerHTML = `<div><div role="list">${tiles.map(gridTile).join('')}</div></div>`
  return li
}

describe('createElementFromHTML', () => {
  it.each([
    {
      name: 'HTML with surrounding whitespace',
      html: '\n  <div class="a b"><span></span></div>\n',
      tag: 'DIV',
      namespace: 'http://www.w3.org/1999/xhtml',
    },
    {
      name: 'SVG',
      html: '<svg viewBox="0 0 24 24"><g><path d="M0,0"/></g></svg>',
      tag: 'svg',
      namespace: 'http://www.w3.org/2000/svg',
    },
  ])('creates an element from $name', ({ html, tag, namespace }) => {
    const element = createElementFromHTML(html)

    expect(element?.tagName).toBe(tag)
    expect(element?.namespaceURI).toBe(namespace)
    expect(element?.outerHTML).toBe(
      html.trim().replace('<path d="M0,0"/>', '<path d="M0,0"></path>')
    )
  })

  it.each([
    { name: 'an empty string', html: '' },
    { name: 'whitespace only', html: '  \n ' },
    { name: 'plain text', html: 'not html' },
    { name: 'a comment', html: '<!-- comment -->' },
    { name: 'a stray closing tag', html: '</div>' },
  ])('returns null for $name', ({ html }) => {
    expect(createElementFromHTML(html)).toBeNull()
  })

  it('does not assign to innerHTML', () => {
    const setter = jest.spyOn(Element.prototype, 'innerHTML', 'set')
    createElementFromHTML('<div></div>')
    expect(setter).not.toHaveBeenCalled()
    setter.mockRestore()
  })
})

describe('revealGridTiles', () => {
  it('unblurs sensitive tiles and hides their warning', () => {
    const li = makeGrid(true, true)
    revealGridTiles(li)

    li.querySelectorAll<HTMLElement>('.blur-2xl').forEach(blur => {
      expect(blur.style.filter).toBe('none')
      expect((blur.nextElementSibling as HTMLElement).style.display).toBe(
        'none'
      )
    })
  })

  it('reveals tiles appended later to the same grid', () => {
    const li = makeGrid(true)
    revealGridTiles(li)
    li.querySelector('[role="list"]')!.insertAdjacentHTML(
      'beforeend',
      gridTile(true)
    )
    revealGridTiles(li)

    const blurs = li.querySelectorAll<HTMLElement>('.blur-2xl')
    expect(blurs).toHaveLength(2)
    blurs.forEach(blur => expect(blur.style.filter).toBe('none'))
  })

  it('leaves non-sensitive tiles untouched', () => {
    const li = makeGrid(false)
    const before = li.innerHTML
    revealGridTiles(li)
    expect(li.innerHTML).toBe(before)
  })
})
