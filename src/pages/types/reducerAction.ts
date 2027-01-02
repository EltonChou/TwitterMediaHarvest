// SPDX-License-Identifier: MPL-2.0

export type PureAction<T> = {
  type: T
}

export type PayloadAction<T, PT> = {
  type: T
  payload: PT
}
