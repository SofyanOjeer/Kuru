
/**
 * Simple translation utility using LibreTranslate.
 * Config via env:
 *  - LIBRETRANSLATE_URL (default: https://libretranslate.de/translate)
 *  - LIBRETRANSLATE_API_KEY (optional)
 *
 * Caches results in-memory to avoid repeated calls.
 */
const URL = process.env.LIBRETRANSLATE_URL || 'https://libretranslate.de/translate';
const API_KEY = process.env.LIBRETRANSLATE_API_KEY || null;

const cache = new Map(); // key: sha of text|en->fr, value: { text, at }

function makeKey(text) {
  return 'en->fr|' + text;
}

async function translateToFrench(text) {
  if (!text || typeof text !== 'string') return text || '';
  const key = makeKey(text);
  if (cache.has(key)) {
    return cache.get(key).text;
  }
  try {
    const body = {
      q: text,
      source: 'en',
      target: 'fr',
      format: 'text'
    };
    if (API_KEY) body.api_key = API_KEY;

    const resp = await fetch(URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (!resp.ok) {
      const t = await resp.text();
      console.error('LibreTranslate error', resp.status, t.slice(0,200));
      return text; // fallback
    }
    const data = await resp.json();
    const translated = (data && (data.translatedText || data.translation || data.text)) || text;
    cache.set(key, { text: translated, at: Date.now() });
    return translated;
  } catch (err) {
    console.error('translateToFrench failed:', err.message);
    return text; // fallback
  }
}

module.exports = { translateToFrench };
