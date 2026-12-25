import { deepEqual, equal, rejects, throws } from 'node:assert/strict';
import { test } from 'node:test';
import { MAX_BACKUP_BYTES, parseQuoteBackup, readQuoteBackup, restoreQuotes, serializeQuoteBackup } from './quoteBackup.js';

const quote = { id: 'one', text: 'Keep a copy.', favorite: true, offline: true };
const backup = (quotes = [quote], extra = {}) => JSON.stringify({ app: 'quote-generator', version: 1, quotes, ...extra });

test('round-trips favorites and empty collections without retaining unsupported fields', () => {
  deepEqual(parseQuoteBackup(serializeQuoteBackup([quote])), [quote]);
  deepEqual(parseQuoteBackup(serializeQuoteBackup([])), []);
  deepEqual(parseQuoteBackup(backup([{ ...quote, ignored: 'not part of the collection' }])), [quote]);
});

test('rejects malformed, unrelated, unsupported and invalid records as a whole', () => {
  for (const raw of ['{', 'null', '[]', backup([quote], { version: 2 }), backup([quote], { app: 'other' }),
    backup(null), backup([quote, { ...quote, id: 'bad', text: ' ' }]),
    backup([{ ...quote, favorite: 'yes' }]), backup([{ ...quote, offline: null }]),
    backup([{ ...quote, id: {} }]), backup([{ ...quote, id: '' }]),
    backup([quote, { ...quote }]), backup([{ ...quote, text: 'x'.repeat(10001) }])]) {
    throws(() => parseQuoteBackup(raw), /supported quote backup/);
  }
});

test('enforces byte and record limits before importing or reading large files', async () => {
  throws(() => parseQuoteBackup('x'.repeat(MAX_BACKUP_BYTES + 1)), /2 MB/);
  throws(() => parseQuoteBackup(backup(Array.from({ length: 10001 }, (_, id) => ({ ...quote, id })))), /supported/);
  throws(() => serializeQuoteBackup(Array.from({ length: 300 }, (_, id) => ({ ...quote, id, text: 'é'.repeat(5000) }))), /2 MB/);
  let read = false;
  await rejects(readQuoteBackup({ size: MAX_BACKUP_BYTES + 1, text: () => { read = true; } }), /2 MB/);
  equal(read, false);
  await rejects(readQuoteBackup({ size: 2, text: async () => '[]' }), /supported/);
});

test('treats markup and prototype-shaped keys as data, copying only known fields', () => {
  const markup = '<img src=x onerror="window.injected=true">';
  const raw = '{"app":"quote-generator","version":1,"__proto__":{"polluted":true},"quotes":[{"id":"__proto__","text":' + JSON.stringify(markup) + ',"favorite":false,"offline":false,"__proto__":{"polluted":true}}]}';
  const [parsed] = parseQuoteBackup(raw);
  equal(parsed.text, markup);
  equal(Object.hasOwn(parsed, '__proto__'), false);
  equal({}.polluted, undefined);
});

test('merge preserves current order/data and favorite flags while resolving id collisions', () => {
  const current = [{ ...quote, favorite: false }, { id: 'collision', text: 'Existing', favorite: true, offline: false }];
  const incoming = [{ ...quote, id: 'different-id' }, { ...quote, id: 'collision', text: 'New text', favorite: false }];
  const original = structuredClone(current);
  deepEqual(restoreQuotes(current, incoming, 'merge', () => 'fresh-id'), [
    quote, current[1], { ...incoming[1], id: 'fresh-id' },
  ]);
  deepEqual(current, original);
  throws(() => restoreQuotes(current, incoming, 'merge', () => 'collision'), /Could not merge/);
});

test('replacement and empty replacement require explicit mode; merge never clears existing quotes', () => {
  deepEqual(restoreQuotes([quote], [], 'merge'), [quote]);
  deepEqual(restoreQuotes([quote], [], 'replace'), []);
  deepEqual(restoreQuotes([], [quote], 'replace'), [quote]);
  throws(() => restoreQuotes([quote], [], undefined), /Choose Merge or Replace/);
});
