// SPDX-License-Identifier: MPL-2.0
import { extractHashtags } from './hashtag'
import { isTweet } from './v2/refinements'
import fs from 'node:fs'
import path from 'node:path'

const v2TestData = path.resolve(__dirname, 'v2', 'test-data')

/** Full tweets that carry X's own hashtag_entities, unique by id. */
const findTweetsWithHashtags = (node: unknown): XApi.V2.Tweet[] => {
  const found = new Map<string, XApi.V2.Tweet>()
  const walk = (node: unknown) => {
    if (!node || typeof node !== 'object') return
    if (isTweet(node) && node.details.hashtag_entities?.length)
      found.set(node.rest_id, node)
    Object.values(node).forEach(walk)
  }
  walk(node)
  return [...found.values()]
}

describe('unit test for hashtag extraction', () => {
  it.each([
    {
      name: 'hashtags after text',
      text: 'Coming with the rising Tide. \n\n#WutheringWaves #WuWafanart https://t.co/x',
      hashtags: ['WutheringWaves', 'WuWafanart'],
    },
    { name: 'a fullwidth hashtag', text: '＃絵 x', hashtags: ['絵'] },
    {
      name: 'a trailing zero-width non-joiner',
      text: '#ArknightsEndfield\u200c #祀',
      hashtags: ['ArknightsEndfield\u200c', '祀'],
    },
    // Rows below are twitter-text conformance cases (conformance/extract.yml)
    // or rules from its js/src/regexp sources.
    {
      name: 'a full-width alnum hashtag',
      text: '全角英数字ハッシュタグ ＃ｈａｓｈｔａｇ１２３',
      hashtags: ['ｈａｓｈｔａｇ１２３'],
    },
    {
      name: 'a full-width ＃ after full-width ！',
      text: 'できましたよー！＃日本語ハッシュタグ。',
      hashtags: ['日本語ハッシュタグ'],
    },
    {
      name: 'no preceding space',
      text: '日本語ハッシュタグ#日本語ハッシュタグ',
      hashtags: [],
    },
    { name: 'an all-numeric tag', text: 'On the #16 bus', hashtags: [] },
    { name: 'no letter', text: '#_ #1_2 #122 #〃', hashtags: [] },
    {
      name: 'punctuation before',
      text: ':#hashtag ;#hashtag ,#hashtag .#hashtag !#hashtag ?#hashtag',
      hashtags: Array(6).fill('hashtag'),
    },
    {
      name: 'an emoji variation selector before',
      text: 'a ✌\ufe0f#hashtag here',
      hashtags: ['hashtag'],
    },
    {
      name: 'Hindi marks and digits',
      text: '#महात्मा #महात्मा_१२३४ #१२३४ गांधी',
      hashtags: ['महात्मा', 'महात्मा_१२३४'],
    },
    {
      name: 'a zero-width joiner',
      text: '#ශ්\u200dරීලංකා',
      hashtags: ['ශ්\u200dරීලංකා'],
    },
    { name: 'a middle dot', text: '#il·lusió', hashtags: ['il·lusió'] },
    {
      name: 'a URL after #',
      text: '#http://twitter.com #https://twitter.com',
      hashtags: [],
    },
    { name: 'another # right after', text: '#a#b', hashtags: [] },
    { name: 'the keycap emoji', text: '#\ufe0f\u20e3 x', hashtags: [] },
    { name: 'an & before', text: 'it&#39;s', hashtags: [] },
    { name: 'a superscript digit', text: '#abc² x', hashtags: ['abc'] },
  ])('should extract hashtags from text with $name', ({ text, hashtags }) => {
    expect(extractHashtags(text)).toEqual(hashtags)
  })

  it.each(
    findTweetsWithHashtags(
      fs
        .readdirSync(v2TestData)
        .map(file =>
          JSON.parse(fs.readFileSync(path.join(v2TestData, file), 'utf8'))
        )
    )
  )(
    'should extract the same hashtags as X for tweet $rest_id',
    ({ details }) => {
      expect(extractHashtags(details.full_text)).toEqual(
        details.hashtag_entities!.map(({ text }) => text)
      )
    }
  )
})
