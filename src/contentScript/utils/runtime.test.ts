/** @jest-environment jsdom */
// SPDX-License-Identifier: MPL-2.0
import { setChromium, setFirefox } from '#utils/test/global'
import { makePageScriptSharedObject } from './runtime'

describe('runtime world object cloning in firefox', () => {
  const mockClone = jest.fn()
  beforeAll(() => {
    setFirefox()
    Object.assign(global, {
      cloneInto: mockClone,
    })
  })

  afterAll(() => {
    Object.assign(global, {
      cloneInto: undefined,
    })
    setChromium()
  })

  it('can clone object in firefox', () => {
    const sharedObj = { a: 1 }
    makePageScriptSharedObject(sharedObj)
    expect(mockClone).toHaveBeenCalledOnce()
  })
})

describe('runtime world object are shared by default in chromium', () => {
  const mockClone = jest.fn()
  beforeAll(() => {
    setChromium()
    Object.assign(global, {
      cloneInto: mockClone,
    })
  })

  afterAll(() => {
    Object.assign(global, {
      cloneInto: undefined,
    })
    setChromium()
  })

  it('can clone object in firefox', () => {
    const sharedObj = { a: 1 }
    makePageScriptSharedObject(sharedObj)
    expect(mockClone).not.toHaveBeenCalled()
  })
})
