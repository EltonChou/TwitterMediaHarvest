// SPDX-License-Identifier: MPL-2.0

export interface IExternalStore<T> {
  getSnapShot(): T
  subscribe(onStoreChange: () => void): () => void
}
