// SPDX-License-Identifier: MIT
'use strict'
// Replaces core-js/internals/object-create.js.
// The original carries an IE-only fallback (ActiveX / `javascript:` iframe) that
// store reviewers flag as obfuscated code. Every supported browser ships a
// native `Object.create`, so the fallback is dead code.
module.exports = Object.create
