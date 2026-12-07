import assert from 'node:assert/strict';
import { test } from 'node:test';

import { errorDetail } from '../src/lib/api.js';
import { buildDrafts, composeCaption, toHashtags, toScheduleIso } from '../src/lib/post.js';

test('AI captions keyed in lower case reach the matching platform tab', () => {
  const drafts = buildDrafts({
    caption: 'original',
    platforms: ['Instagram', 'Twitter/X', 'LinkedIn'],
    aiGeneratedContent: { instagram: 'for insta', 'twitter/x': 'for x' },
  });
  assert.equal(drafts.Instagram.caption, 'for insta');
  assert.equal(drafts['Twitter/X'].caption, 'for x');
  assert.equal(drafts.LinkedIn.caption, 'original');
  assert.equal(drafts.LinkedIn.aiGenerated, false);
});

test('hashtags are normalised from commas, spaces and # prefixes', () => {
  assert.deepEqual(toHashtags('#one, two  ##three,'), ['#one', '#two', '#three']);
});

test('published text does not repeat hashtags already in the caption', () => {
  assert.equal(composeCaption('Hello #News', 'news, launch'), 'Hello #News\n\n#launch');
  assert.equal(composeCaption('Hello', ''), 'Hello');
});

test('a local date-time input becomes an ISO time with a timezone', () => {
  const iso = toScheduleIso('2030-07-27T09:00');
  assert.match(iso, /^2030-07-2[67]T\d\d:00:00\.000Z$/);
  assert.equal(new Date(iso).getHours(), 9);
  assert.equal(toScheduleIso('Mon, soon'), null);
});

test('validation errors are shown as text, not [object Object]', async () => {
  const response = new Response(
    JSON.stringify({ detail: [{ loc: ['body', 'password'], msg: 'too short' }] }),
    { status: 422 },
  );
  assert.equal(await errorDetail(response), 'password: too short');
  assert.equal(await errorDetail(new Response('oops', { status: 502 })), 'Server error (502)');
});
