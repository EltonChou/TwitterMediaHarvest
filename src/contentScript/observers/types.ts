// SPDX-License-Identifier: MPL-2.0
export interface ObserverOptions {
  readonly autoRevealNsfw: boolean
}

export interface IHarvestObserver {
  initialize(): void
  observe(): void
}

export interface ObserverConstructor {
  new (options: ObserverOptions): IHarvestObserver
}
