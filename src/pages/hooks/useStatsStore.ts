// SPDX-License-Identifier: MPL-2.0
import type { StatsStore } from '#pages/stores/StatsStore'
import { useSyncExternalStore } from 'react'

const useStatsStore = (statsStore: StatsStore) =>
  useSyncExternalStore(statsStore.subscribe, statsStore.getSnapShot)

export default useStatsStore
