/**
 * @jest-environment jsdom
 * @jest-environment-options {"url": "https://x.com/"}
 */
// SPDX-License-Identifier: MPL-2.0
import DownloadKey from './DownloadKey'
import { TweetDeckBetaKeyboardMonitor } from './tweetDeckKeyboardMonitor'
import { TwitterKeyboardMonitor } from './twitterKeyboardMonitor'

describe.each([
  {
    KeyboardMonitor: TweetDeckBetaKeyboardMonitor,
    downloadKey: DownloadKey.BetaTweetDeck,
  },
  { KeyboardMonitor: TwitterKeyboardMonitor, downloadKey: DownloadKey.Twitter },
])(
  'unit test for twitter keyboard monitor',
  ({ KeyboardMonitor, downloadKey }) => {
    const getElement = (query: string) => {
      const element = document.querySelector(query)
      if (!element) throw new Error(`Failed to get ${query}`)
      return element as HTMLElement
    }
    const getArticle = () => getElement('#article')
    const getButton = () => getElement('#button')
    const getInput = () => getElement('#input')
    const getTextArea = () => getElement('#textArea')
    const getEditor = () => getElement('#editor')

    const keyDownEvent = new KeyboardEvent('keydown', {
      code: downloadKey,
      bubbles: true,
    })
    const keyUpEvent = new KeyboardEvent('keyup', {
      code: downloadKey,
      bubbles: true,
    })

    const mockButtonClick = jest.fn()

    const pressDownloadKeyOn = (ele: Element) => {
      ele.dispatchEvent(keyDownEvent)
      ele.dispatchEvent(keyUpEvent)
    }

    beforeAll(() => {
      const keyboardMonitor = new KeyboardMonitor()
      document.body.innerHTML = `
      <article id="article" data-harvest-article>
        <button id="button" class="harvester"></button>
        <div id="editor" class="Some-Editor"></div>
      </article>
      <input id="input" />
      <textarea id="textArea"></textarea>
      `

      document.addEventListener('keydown', e =>
        keyboardMonitor.handleKeyDown(e)
      )
      document.addEventListener('keyup', e => keyboardMonitor.handleKeyUp(e))

      const button = getButton()
      button.addEventListener('click', () => mockButtonClick())
    })

    afterEach(() => jest.resetAllMocks())

    it('can trigger download when the download key up', () => {
      const article = getArticle()
      article.focus()
      pressDownloadKeyOn(article)

      expect(mockButtonClick).toHaveBeenCalledTimes(1)
    })

    it('can trigger download when the focused wrapper holds the article', () => {
      // In X, the focusable tweet element wraps the article.
      const wrapper = document.createElement('div')
      wrapper.tabIndex = 0
      const article = getArticle()
      article.replaceWith(wrapper)
      wrapper.append(article)

      wrapper.focus()
      pressDownloadKeyOn(wrapper)

      wrapper.replaceWith(article)
      expect(mockButtonClick).toHaveBeenCalledTimes(1)
    })

    it.each([
      { elementName: 'input', getElement: getInput },
      { elementName: 'textarea', getElement: getTextArea },
      { elementName: 'editor', getElement: getEditor },
    ])('can ignore $elementName keyboard event', ({ getElement }) => {
      const article = getArticle()
      article.focus()
      pressDownloadKeyOn(getElement())

      expect(mockButtonClick).not.toHaveBeenCalled()
    })
  }
)
