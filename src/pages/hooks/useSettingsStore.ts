// SPDX-License-Identifier: MPL-2.0
import type { ISettingsRepository } from '#domain/repositories/settings'
import { createSettingsStore } from '#pages/stores/SettingsStore'
import { useMemo, useSyncExternalStore } from 'react'

/**
 * Read settings stored as plain key-value pairs, staying in sync with
 * `browser.storage`.
 */
const useSettingsStore = <T extends object>(repo: ISettingsRepository<T>) => {
  const store = useMemo(
    () =>
      createSettingsStore({
        get: () => repo.get(),
        getDefault: () => repo.getDefault(),
        keys: new Set(Object.keys(repo.getDefault())),
      }),
    [repo]
  )
  return useSyncExternalStore(store.subscribe, store.getSnapShot)
}

export default useSettingsStore
