// SPDX-License-Identifier: MPL-2.0
import type {
  ClientInfo,
  DownloadSettings,
  FeatureSettings,
  SentryExceptionRecord,
  SolutionQuotaCollection,
  V4Statistics,
  WarningSettings,
  XTransactionIdCollection,
} from '#schema'

export interface LocalStorageSchema
  extends
    FeatureSettings,
    DownloadSettings,
    ClientInfo,
    V4Statistics,
    SentryExceptionRecord,
    WarningSettings,
    SolutionQuotaCollection,
    XTransactionIdCollection {}
