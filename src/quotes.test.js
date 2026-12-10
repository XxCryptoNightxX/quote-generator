import { deepEqual, equal, notEqual, rejects } from 'node:assert/strict';
import { test } from 'node:test';
import { getOfflineQuote, parseHistory, QUOTE_URL, requestQuote } from './quotes.js';

test('loads legacy entries and persisted favorites, ignoring invalid records', () => {
  deepEqual(parseHistory(JSON.stringify([
    { id: 2, text: 'Legacy' },
    { id: 'new', text: 'Favorite', favorite: true, offline: true },
    { id: '2', text: 'Duplicate key' },
    { id: 1, text: '' },
  ])), [
    { id: 2, text: 'Legacy', favorite: false, offline: false },
    { id: 'new', text: 'Favorite', favorite: true, offline: true },
  ]);
  deepEqual(parseHistory(null), []);
});

test('requests a quote and rejects invalid live responses for the offline fallback', async (t) => {
  const request = t.mock.method(globalThis, 'fetch', async () => Response.json([' Live quote ']));
  const { signal } = new AbortController();
  equal(await requestQuote(signal), 'Live quote');
  deepEqual(request.mock.calls[0].arguments, [QUOTE_URL, { signal }]);
  request.mock.mockImplementation(async () => Response.json([' ']));
  await rejects(requestQuote(signal), /empty/);
  const fallback = getOfflineQuote();
  notEqual(getOfflineQuote(fallback), fallback);
});
