// Pure helpers for preparing a post. Kept free of React so they can be tested.

export function toHashtags(text) {
  return (text || '')
    .split(/[\s,]+/)
    .map((tag) => tag.replace(/^#+/, ''))
    .filter(Boolean)
    .map((tag) => `#${tag}`);
}

// One editable draft per selected platform. The API keys captions in lower case.
export function buildDrafts(post) {
  const hashtags = toHashtags(post.hashtags).join(' ');
  return Object.fromEntries(
    post.platforms.map((platform) => {
      const generated = post.aiGeneratedContent?.[platform.toLowerCase()];
      return [platform, { caption: generated || post.caption || '', hashtags, aiGenerated: Boolean(generated) }];
    }),
  );
}

// Final text to publish: the caption plus any hashtags it does not already contain.
export function composeCaption(caption, hashtags) {
  const present = new Set((caption.match(/#[^\s#,]+/g) || []).map((t) => t.toLowerCase()));
  const extra = toHashtags(hashtags).filter((t) => !present.has(t.toLowerCase()));
  return [caption.trim(), extra.join(' ')].filter(Boolean).join('\n\n');
}

// Converts a <input type="datetime-local"> value to the UTC format the API expects.
export function toScheduleIso(localValue) {
  const date = new Date(localValue);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

export function formatSchedule(iso) {
  if (!iso) return 'Publish Immediately';
  return new Date(iso).toLocaleString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}
