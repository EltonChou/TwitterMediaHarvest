/*
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */
import { BaseIDB } from '../base'
import { DBName } from '../registry'
import './migrations'
import { upgrade } from './migrator'
import type { DownloadDBSchema } from './schema'

export class DownloadIDB extends BaseIDB<DownloadDBSchema> {
  databaseName = DBName.Download
}

export const downloadIDB = new DownloadIDB().onUpgrade(upgrade)
