// SPDX-License-Identifier: MPL-2.0
import { waitFor as rtlWaitFor } from '@testing-library/react'

/**
 * `waitFor` for hook tests. Hooks render no DOM, so nothing triggers a re-check
 * before the next poll (50ms by default); poll fast instead.
 */
export const waitFor = (assertion: () => void) =>
  rtlWaitFor(assertion, { interval: 1 })
