// SPDX-License-Identifier: MPL-2.0

export interface Lock {
  readonly name: string
}

export interface WebLockHandle extends AsyncDisposable {
  /** `null` when `ifAvailable` was set and the lock was held elsewhere. */
  readonly lock: Lock | null
}

export type LockAcquirer = () => Promise<WebLockHandle>
