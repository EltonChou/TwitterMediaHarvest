/**
 * @jest-environment jsdom
 */
// SPDX-License-Identifier: MPL-2.0
import { blobToUrlWithFileReader } from './blob'

const mockReaderEvent = (type: 'error' | 'load') =>
  jest
    .spyOn(FileReader.prototype, 'readAsDataURL')
    .mockImplementation(function (this: FileReader) {
      this.dispatchEvent(new ProgressEvent(type))
    })

describe('blobToUrlWithFileReader', () => {
  it('resolves to the data url of the blob', async () => {
    const blob = new Blob(['hello'], { type: 'text/plain' })

    await expect(blobToUrlWithFileReader(blob)).resolves.toBe(
      'data:text/plain;base64,aGVsbG8='
    )
  })

  it('rejects with the error event when reading fails', async () => {
    mockReaderEvent('error')

    await expect(blobToUrlWithFileReader(new Blob())).rejects.toHaveProperty(
      'type',
      'error'
    )
  })

  it('rejects when the reader loads without a result', async () => {
    mockReaderEvent('load')

    await expect(blobToUrlWithFileReader(new Blob())).rejects.toThrow(
      'Failed to load'
    )
  })
})
