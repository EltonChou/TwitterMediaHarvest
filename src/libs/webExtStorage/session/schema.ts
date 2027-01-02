// SPDX-License-Identifier: MPL-2.0
import type { TweetDownloadAttemptCollection } from '#schema'

/**
 * `storage.session`: survives service worker restarts, cleared when the
 * browser or extension restarts.
 */
export type SessionStorageSchema = TweetDownloadAttemptCollection
