/**
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */

/*
 * Hashtag extraction ported from twitter-text's validHashtag and
 * endHashtagMatch (Copyright 2018 Twitter, Inc., Apache License 2.0):
 * https://github.com/twitter/twitter-text/tree/master/js/src/regexp
 *
 * Its generated letter/mark/numeral tables are replaced by Unicode property
 * escapes. They match code point for code point, except letters and digits
 * added to Unicode after 2018, which these escapes also accept.
 */

// hashtagSpecialChars: allowed inside a hashtag but not letters or digits.
const SPECIAL_CHARS = String.raw`_\u200c\u200d\ua67e\u05be\u05f3\u05f4\uff5e\u301c\u309b\u309c\u30a0\u30fb\u3003\u0f0b\u0f0c\u00b7`

// hashtagAlphaNumeric
const ALPHA_NUMERIC = String.raw`\p{L}\p{M}\p{Nd}${SPECIAL_CHARS}`

// - hashtagBoundary: `#` not after a hashtag char or `&`, except emoji
//   variation selectors (U+FE0E, U+FE0F)
// - hashSigns: `#` or fullwidth `＃`, but not the keycap emoji (U+FE0F/U+20E3)
// - at least one hashtagAlpha (letter or mark): `#16`, `#_` are not hashtags
// - endHashtagMatch: dropped when `#`/`＃` or `://` follows
const HASHTAG = new RegExp(
  // eslint-disable-next-line no-misleading-character-class -- marks and zero-width joiners are matched one by one on purpose, as twitter-text does
  String.raw`(?<=^|[\ufe0e\ufe0f]|[^${ALPHA_NUMERIC}&])[#＃](?![\ufe0f\u20e3])([${ALPHA_NUMERIC}]*[\p{L}\p{M}][${ALPHA_NUMERIC}]*)(?![${ALPHA_NUMERIC}#＃]|://)`,
  'gu'
)

/**
 * Hashtags in `text`, without the hash sign, as X would extract them.
 *
 * ponytail: twitter-text also drops hashtags inside URLs. Tweet text has its
 * URLs replaced by t.co links, so that check (and its TLD lists) is skipped.
 */
export const extractHashtags = (text: string): string[] =>
  Array.from(text.matchAll(HASHTAG), ([, hashtag]) => hashtag)
