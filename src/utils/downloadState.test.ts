// SPDX-License-Identifier: MPL-2.0
import { isDownloadCompleted, isDownloadInterrupted } from './downloadState'

describe('download state util', () => {
  it.each([
    {
      name: 'in progress -> interrupted',
      delta: { previous: 'in_progress', current: 'interrupted' },
      interrupted: true,
      completed: false,
    },
    {
      name: 'in progress -> complete',
      delta: { previous: 'in_progress', current: 'complete' },
      interrupted: false,
      completed: true,
    },
    {
      name: 'interrupted -> in progress',
      delta: { previous: 'interrupted', current: 'in_progress' },
      interrupted: false,
      completed: false,
    },
    {
      name: 'interrupted without previous state',
      delta: { current: 'interrupted' },
      interrupted: false,
      completed: false,
    },
    {
      name: 'complete without previous state',
      delta: { current: 'complete' },
      interrupted: false,
      completed: false,
    },
    {
      name: 'empty delta',
      delta: {},
      interrupted: false,
      completed: false,
    },
  ])('can check state delta: $name', ({ delta, interrupted, completed }) => {
    expect(isDownloadInterrupted(delta)).toBe(interrupted)
    expect(isDownloadCompleted(delta)).toBe(completed)
  })
})
