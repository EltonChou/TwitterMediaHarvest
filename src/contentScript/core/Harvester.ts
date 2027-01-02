/*
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */
import downloadButtonSVG from '#assets/icons/twitter-download.svg'
import { toErrorResult, toSuccessResult } from '#utils/result'
import { TweetMode, selectArtcleMode } from '../utils/article'
import { checkButtonStatus, makeButtonListener } from '../utils/button'
import { isAnonymousMode, isX } from '../utils/checker'
import { createElementFromHTML } from '../utils/helper'
import * as E from 'fp-ts/Either'
import * as IOE from 'fp-ts/IOEither'
import { flow, pipe } from 'fp-ts/function'
import { $ } from 'select-dom'

const removeButtonStatsText = (btnContainer: HTMLElement) => {
  if (isAnonymousMode()) {
    const buttoneElement = $('[aria-label="Reply', btnContainer)
    buttoneElement?.nextElementSibling?.remove()
    buttoneElement?.removeAttribute('aria-label')
  } else {
    $(
      '[data-testid="app-text-transition-container"] > span > span',
      btnContainer
    )?.remove()
  }
}

/** Identity and state of the sample button (e.g. id, menu trigger, expanded). */
const isStateAttribute = (name: string) =>
  name === 'id' || name.startsWith('aria-') || name.startsWith('data-')

const removeButtonState = (button: HTMLElement) => {
  for (const ele of [button, ...button.querySelectorAll('*')])
    for (const { name } of [...ele.attributes])
      if (isStateAttribute(name)) ele.removeAttribute(name)

  // The wrapper is the focusable control.
  button.setAttribute('tabindex', '-1')
}

export const bleachButton = <T extends HTMLElement>(sampleButton: T) => {
  const emptyButton = sampleButton.cloneNode(true) as T
  removeButtonStatsText(emptyButton)
  removeButtonState(emptyButton)

  return emptyButton
}

const getIcon = <T extends HTMLElement>(button: T) =>
  pipe($('svg', button), E.fromNullable('Failed to get icon svg.'))

const getIconStyle = <T extends HTMLElement>(icon: T) =>
  icon?.classList?.value ??
  'r-4qtqp9 r-yyyyoo r-1xvli5t r-dnmrzs r-bnwqim r-1plcrui r-lrvibr r-1hdv0qi'

const swapIcon = <T extends HTMLElement>(icon: T) =>
  pipe(
    E.of(icon),
    E.flatMap(flow(getIconStyle, makeButtonIcon)),
    E.tap(buttonIcon => pipe(icon.replaceWith(buttonIcon), E.of))
  )

const richIconSibling =
  (mode: TweetMode) =>
  <T extends HTMLElement>(icon: T) =>
    icon.previousElementSibling?.classList.add(`${mode}BG`)

const getActionBar = (article: HTMLElement) =>
  pipe(
    isX()
      ? $('[data-engagement-action="share"]', article)?.parentElement
      : $('.\\@container', article) ||
          $('[role="group"][aria-label]', article) ||
          $('[role="group"][id^="id__"]', article),
    E.fromNullable('Failed to get action bar.')
  )

const getSampleButton = (article: HTMLElement) =>
  pipe(
    $('[data-testid="reply"] > div', article) ||
      $('[data-engagement-action="share"]', article), // For anonymous mode
    E.fromNullable('Failed to get sample button')
  )

/** A media tile has no action bar, so there is no button to copy the look from. */
const makeTileButton = () =>
  pipe(
    createElementFromHTML('<div><svg class="tileIcon"></svg></div>'),
    E.fromPredicate(
      (el): el is HTMLElement => el instanceof HTMLElement,
      () => 'Failed to create tile button.'
    )
  )

const makeWipButton = (mode: TweetMode) => (article: HTMLElement) =>
  mode === TweetMode.Tile
    ? makeTileButton()
    : pipe(article, getSampleButton, E.map(bleachButton))

/**
 * The tile itself holds the button: inside the tile's link, X would open the
 * tweet on key presses and middle clicks.
 */
const getButtonContainer = (mode: TweetMode) => (article: HTMLElement) =>
  mode === TweetMode.Tile ? E.right(article) : getActionBar(article)

const makeButton = (mode: TweetMode) => (article: HTMLElement) =>
  pipe(
    E.Do,
    E.bind('wipButton', () => makeWipButton(mode)(article)),
    E.tap(({ wipButton }) =>
      pipe(wipButton, getIcon, E.flatMap(flow(swapIcon)))
    ),
    E.bind('fullButton', ({ wipButton }) => pipe(wipButton, wrapButton(mode))),
    E.tap(({ fullButton }) =>
      pipe(fullButton, getIcon, E.flatMap(flow(richIconSibling(mode), E.of)))
    ),
    E.tap(({ fullButton }) => pipe(fullButton, makeButtonListener, E.of)),
    E.map(ctx => ctx.fullButton)
  )

export const makeHarvestButton = (article: HTMLElement) =>
  pipe(
    IOE.Do,
    IOE.bind('mode', () => pipe(article, selectArtcleMode, IOE.of)),
    IOE.bind('container', ({ mode }) =>
      pipe(article, getButtonContainer(mode), IOE.fromEither)
    ),
    IOE.bind('button', ctx =>
      pipe(makeButton(ctx.mode)(article), IOE.fromEither)
    ),
    IOE.tap(ctx => pipe(ctx.container.appendChild(ctx.button), IOE.of)),
    IOE.tap(ctx => pipe(checkButtonStatus(ctx.button), IOE.of)),
    IOE.match(
      e => toErrorResult(new Error(e)),
      () => toSuccessResult('ok')
    )
  )

const wrapButton = (mode: TweetMode) => (button: HTMLElement) =>
  pipe(
    createElementFromHTML(`
      <div class="harvester ${mode} ${isX() ? 'x' : ''}" data-testid="harvester-button" data-harvest-ref="U2FsdGVkX18434vXoO+1oS21I0YQm8zFX6xy775AvdCpmSEOQHO9ns7wa518zD8t">
        <div aria-haspopup="true" aria-label="Media Harvest" role="button" data-focusable="true" tabindex="0" \
        style="display: flex;justify-content: center;"></div>
      </div>
      `),
    E.fromPredicate(
      (el): el is HTMLElement => el instanceof HTMLElement,
      () => 'Failed to create button wrapper.'
    ),
    E.bindTo('wrapper'),
    E.tap(({ wrapper }) =>
      pipe(
        wrapper.querySelector('.harvester > div'),
        E.fromNullable('Failed to get inner wrapper.'),
        E.tap(innerWrapper => pipe(innerWrapper.appendChild(button), E.of))
      )
    ),
    E.map(ctx => ctx.wrapper)
  )

const makeButtonIcon = (svgStyle: string) =>
  pipe(
    createElementFromHTML(downloadButtonSVG),
    E.fromNullable('Failed to create button icon.'),
    E.tap(icon => {
      icon.setAttribute('class', svgStyle)
      // this style can prevent the appearance changed when the reply is restricted.
      icon.setAttribute('style', 'opacity: unset !important;')
      return E.right(icon)
    })
  )
