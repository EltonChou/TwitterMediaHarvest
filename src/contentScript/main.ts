/*
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */
import type { Factory } from '#domain/factories/base'
import { FeatureSettingsRepository } from '#infra/repositories/featureSettings'
import { LocalExtensionStorageProxy } from '#infra/storageProxy'
import type { FeatureSettings } from '#schema'
import {
  KeyboardMonitor,
  TweetDeckBetaKeyboardMonitor,
  TwitterKeyboardMonitor,
} from './KeyboardMonitor'
import './captureResponse'
import './downloadStatus'
import './generateTxId'
import './main.sass'
import TweetDeckBetaObserver from './observers/TweetDeckBetaObserver'
import TwitterMediaObserver from './observers/TwitterMediaObserver'
import XMediaObserver from './observers/XMediaObserver'
import type { IHarvestObserver, ObserverOptions } from './observers/types'
import { isBetaTweetDeck, isTwitter, isX } from './utils/checker'

const useObserver = (observerOptions: ObserverOptions): IHarvestObserver => {
  if (isX()) return new XMediaObserver(observerOptions)
  if (isTwitter()) return new TwitterMediaObserver(observerOptions)
  if (isBetaTweetDeck()) return new TweetDeckBetaObserver(observerOptions)
  return new TwitterMediaObserver(observerOptions)
}

const useKeboardMonitor = () => {
  if (isTwitter()) return new TwitterKeyboardMonitor()
  if (isBetaTweetDeck()) return new TweetDeckBetaKeyboardMonitor()
  return new TwitterKeyboardMonitor()
}

const featureToObserverOptions: Factory<FeatureSettings, ObserverOptions> = ({
  autoRevealNsfw,
}) => ({
  autoRevealNsfw: autoRevealNsfw,
})

class ObserverManager {
  private observer: IHarvestObserver
  private keyboardMonitor: KeyboardMonitor
  private hasMonitoredKeyboard: boolean
  private shouldMonitorKeyboard: boolean

  constructor(feature: FeatureSettings) {
    this.observer = useObserver(featureToObserverOptions(feature))
    this.keyboardMonitor = useKeboardMonitor()
    this.shouldMonitorKeyboard = feature.keyboardShortcut ?? false
    this.hasMonitoredKeyboard = false
  }

  initialize() {
    this.monitorKeyboard()
    this.observer.observe()

    window.addEventListener('focus', () => {
      this.monitorKeyboard()
      this.observer.observe()
    })
  }

  monitorKeyboard() {
    if (!this.shouldMonitorKeyboard) return
    if (this.hasMonitoredKeyboard) return
    window.addEventListener('keyup', e => this.keyboardMonitor.handleKeyUp(e))
    window.addEventListener('keydown', e =>
      this.keyboardMonitor.handleKeyDown(e)
    )
    this.hasMonitoredKeyboard = true
  }
}

// Built here, not imported from `#provider`: that barrel pulls the AWS SDK into
// the content script bundle.
const featureSettingsRepo = new FeatureSettingsRepository(
  new LocalExtensionStorageProxy()
)
const feature = await featureSettingsRepo.get()
const observerManager = new ObserverManager(feature)
observerManager.initialize()
