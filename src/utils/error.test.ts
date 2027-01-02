// SPDX-License-Identifier: MPL-2.0
import { ensureError } from './error'

describe('error util', () => {
  it.each([1, 'error string', { a: 10 }])(
    'can ensure unknown error is instance of error',
    (error: unknown) => {
      expect(ensureError(error) instanceof Error).toBeTrue()
    }
  )
})
