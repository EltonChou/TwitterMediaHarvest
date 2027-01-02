// SPDX-License-Identifier: MIT
'use strict'
// Replaces core-js/internals/object-get-prototype-of.js.
// The original carries an IE-only `IE_PROTO` fallback that pairs with the
// `Object.create` one. Every supported browser ships a correct native
// `Object.getPrototypeOf`, so the fallback is dead code.
module.exports = Object.getPrototypeOf
