/**
 * @jest-environment jsdom
 */
// SPDX-License-Identifier: MPL-2.0
import { MockFeatureSettingsRepository } from '#mocks/repositories/fetureSettings'
import PopupFeatureBlock from './PopupFeatureBlock'
import { render } from '@testing-library/react'
import 'core-js/stable/structured-clone'
import React from 'react'

describe('unit test for PopupFeatureBlock component', () => {
  const featureSettingsRepo = new MockFeatureSettingsRepository()

  it('match snapshot', () => {
    const { container, unmount } = render(
      <PopupFeatureBlock featureSettingsRepo={featureSettingsRepo} />
    )

    expect(container).toMatchSnapshot()

    unmount()
  })
})
