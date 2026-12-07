import { setChromium } from './src/utils/test/global.js'
import '@testing-library/jest-dom'
import { TextDecoder, TextEncoder } from 'util'
import 'whatwg-fetch'

setChromium()
Object.assign(global, {
  TextDecoder,
  TextEncoder,
})

// Monkey patch for webextension-polyfill
chrome.runtime.id = 'TEST'

process.env.IDENTITY_POOL_ID = 'pool-id'
process.env.IDENTITY_POOL_REGION = 'region'
process.env.API_KEY = 'api_key'
process.env.API_HOSTNAME = 'somewhere.com'
