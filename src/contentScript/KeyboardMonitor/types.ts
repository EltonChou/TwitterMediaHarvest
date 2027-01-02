// SPDX-License-Identifier: MPL-2.0

export interface KeyboardMonitor {
  handleKeyDown(e: KeyboardEvent): void
  handleKeyUp(e: KeyboardEvent): void
}
