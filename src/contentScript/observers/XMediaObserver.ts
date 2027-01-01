/*
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */
import makeHarvester from '../core'
import {
  MEDIA_TILE_QUERY,
  articleHasMedia,
  canArticleBeAppended,
  isMediaTile,
} from '../utils/article'
import { revealGridTiles, revealNsfw } from '../utils/helper'
import observeElement from './observer'
import type { IHarvestObserver, ObserverOptions } from './types'
import { $, $$ } from 'select-dom'

const enum Query {
  Root = 'main',
  /** Holds every article and media grid, even a post outside the list. */
  ContentSection = 'main section',
  ShareAction = '[data-engagement-action="share"]',
}

/** The media tab's grid of tiles. It holds no article, so it isn't a stream. */
const Grid = '[role="list"]'

/**
 * The viewer's own action bar holds the only share button outside the thread
 * articles. It shows even when the thread is collapsed.
 */
const getMediaViewerShare = () =>
  $$(`[data-base-ui-portal] ${Query.ShareAction}`).find(
    share => !share.closest('article')
  )

/** A multi-image tweet adds another group (the carousel) without a share button. */
const getMediaViewerBarContainer = () =>
  getMediaViewerShare()?.closest('[role="group"]')?.parentElement

/** Mutations caused by appending our own button. */
const isOwnMutation = (mutations: MutationRecord[]) =>
  mutations.every(
    m =>
      m.removedNodes.length === 0 &&
      [...m.addedNodes].every(
        n => n instanceof HTMLElement && n.classList.contains('harvester')
      )
  )

/**
 * Elements matching `selector` that the mutations changed: the one around the
 * change, or else those inside the added nodes.
 */
const getTouched = (mutations: MutationRecord[], selector: string) => {
  const touched = new Set<HTMLElement>()
  for (const { target, addedNodes } of mutations) {
    if (!(target instanceof Element)) continue
    const container = target.closest<HTMLElement>(selector)
    if (container) {
      touched.add(container)
      continue
    }
    for (const node of addedNodes) {
      if (!(node instanceof HTMLElement)) continue
      if (node.matches(selector)) touched.add(node)
      else $$<HTMLElement>(selector, node).forEach(ele => touched.add(ele))
    }
  }
  return touched
}

/** A repost nests the original article inside its own; the outer one gets the button. */
const getOutermostArticle = (article: HTMLElement): HTMLElement => {
  const outer = article.parentElement?.closest<HTMLElement>('article')
  return outer ? getOutermostArticle(outer) : article
}

/** Outermost articles that changed and have no button yet. */
const getTouchedArticles = (mutations: MutationRecord[]) =>
  new Set(
    [...getTouched(mutations, 'article')]
      .map(getOutermostArticle)
      .filter(canArticleBeAppended)
  )

const canTileBeAppended = (tile: HTMLElement) =>
  isMediaTile(tile) && canArticleBeAppended(tile)

/** Media grid tiles that changed and have no button yet. */
const getTouchedTiles = (mutations: MutationRecord[]) =>
  [...getTouched(mutations, MEDIA_TILE_QUERY)].filter(canTileBeAppended)

/** Failed media unmounts the viewer's action bar; its thread still shows. */
const getMediaViewer = () =>
  (
    getMediaViewerShare() ?? $('[data-base-ui-portal] article')
  )?.closest<HTMLElement>('[role="presentation"]')

export default class XMediaObserver implements IHarvestObserver {
  private isInitializeScheduled = false

  constructor(readonly options: ObserverOptions = { autoRevealNsfw: false }) {}

  /** Run `initialize` once per frame, however many observers ask for it. */
  scheduleInitialize() {
    if (this.isInitializeScheduled) return
    this.isInitializeScheduled = true
    requestAnimationFrame(() => {
      this.isInitializeScheduled = false
      this.initialize()
    })
  }

  observe() {
    this.observeRoot()
    this.observeContentSection()
    this.observeHead()
    // The viewer has its own observers, so the root callback needn't look for it.
    this.observePortal()
    // Articles already in place: no mutation will announce them.
    this.scheduleInitialize()
  }

  /** @param article an outermost article */
  private handleArticle(article: HTMLElement) {
    // A quoted article has its own warning.
    if (this.options.autoRevealNsfw)
      [article, ...$$('article', article)].forEach(revealNsfw)
    if (articleHasMedia(article)) makeHarvester(article)
  }

  /** Navigation swaps the content section and may swap the title, which drops their observers. */
  observeRoot() {
    const rootMutationCallback: MutationCallback = () => {
      this.observeHead()
      // Its articles may already be in place: no mutation will announce them.
      if (this.observeContentSection()) this.scheduleInitialize()
    }

    observeElement('Root', Query.Root, rootMutationCallback, {
      childList: true,
      subtree: true,
    })
  }

  /**
   * Media such as videos mounts after its article, and the virtualized stream
   * swaps articles inside list items that stay mounted, so watch the subtree.
   *
   * @returns whether a new section is observed
   */
  observeContentSection(): boolean {
    const sectionMutationCallback: MutationCallback = mutations => {
      if (isOwnMutation(mutations)) return

      getTouchedArticles(mutations).forEach(a => this.handleArticle(a))
      getTouchedTiles(mutations).forEach(makeHarvester)
      if (this.options.autoRevealNsfw)
        getTouched(mutations, Grid).forEach(grid => revealGridTiles(grid))
    }

    const section = $(Query.ContentSection)
    return Boolean(
      section &&
      observeElement('Content Section', section, sectionMutationCallback, {
        childList: true,
        subtree: true,
      })
    )
  }

  initialize() {
    const viewerBar = getMediaViewerBarContainer()
    if (viewerBar) makeHarvester(viewerBar)

    $$('article:not(article article)').forEach(a => this.handleArticle(a))
    $$(`${Query.ContentSection} ${MEDIA_TILE_QUERY}`)
      .filter(canTileBeAppended)
      .forEach(makeHarvester)
    if (this.options.autoRevealNsfw) $$(Grid).forEach(revealGridTiles)
  }

  observeHead() {
    // Navigation changes the title. Other `head` children (prefetch links) are noise.
    const options: MutationObserverInit = {
      childList: true,
      characterData: true,
      subtree: true,
    }

    const titleMutationCallback: MutationCallback = () => {
      this.scheduleInitialize()
      this.observeRoot()
    }

    const observer = observeElement(
      'Title',
      'head > title',
      titleMutationCallback,
      options
    )
    // A new title node means a navigation that the old observer missed.
    if (observer) this.scheduleInitialize()
  }

  /**
   * The media viewer is a portal under `body`, outside `main`. Its thread is
   * virtualized, so articles remount while scrolling.
   */
  observePortal() {
    // ponytail: rescans all articles, coalesced per frame; scope to the viewer if it shows in profiles.
    const observeViewer = () => {
      const viewer = getMediaViewer()
      if (!viewer) return
      const observer = observeElement(
        'Media Viewer',
        viewer,
        mutations => {
          if (!isOwnMutation(mutations)) this.scheduleInitialize()
        },
        { childList: true, subtree: true }
      )
      // Its thread is already in place: no mutation will announce it.
      if (observer) this.scheduleInitialize()
    }

    // The portal mounts before its thread loads, so watch it until the viewer shows.
    const observePortals = () => {
      observeViewer()
      for (const portal of $$('body > [data-base-ui-portal]'))
        observeElement('Portal', portal, observeViewer, {
          childList: true,
          subtree: true,
        })
    }

    observePortals()
    observeElement('Body', document.body, observePortals)
  }
}
