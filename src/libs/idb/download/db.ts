// SPDX-License-Identifier: MPL-2.0
import { BaseIDB } from '../base'
import { DBName } from '../registry'
import './migrations'
import { upgrade } from './migrator'
import type { DownloadDBSchema } from './schema'

export class DownloadIDB extends BaseIDB<DownloadDBSchema> {
  databaseName = DBName.Download
}

export const downloadIDB = new DownloadIDB().onUpgrade(upgrade)
