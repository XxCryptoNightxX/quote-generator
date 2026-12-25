export const MAX_BACKUP_BYTES = 2 * 1024 * 1024;
const MAX_QUOTES = 10000;
const unsupported = () => new Error('This file is not a supported quote backup.');

function normalizeQuotes(quotes) {
  if (!Array.isArray(quotes) || quotes.length > MAX_QUOTES) throw unsupported();
  const ids = new Set();
  return quotes.map((quote) => {
    if (!quote || typeof quote !== 'object' || Array.isArray(quote) ||
      !((typeof quote.id === 'string' && quote.id.length > 0 && quote.id.length <= 128) || Number.isSafeInteger(quote.id)) ||
      typeof quote.text !== 'string' || !quote.text.trim() || quote.text.length > 10000 ||
      typeof quote.favorite !== 'boolean' || typeof quote.offline !== 'boolean' || ids.has(String(quote.id))) {
      throw unsupported();
    }
    ids.add(String(quote.id));
    // Copy only supported data. Imported content is always rendered as text.
    return { id: quote.id, text: quote.text, favorite: quote.favorite, offline: quote.offline };
  });
}

export function parseQuoteBackup(raw) {
  if (typeof raw !== 'string' || new TextEncoder().encode(raw).length > MAX_BACKUP_BYTES) {
    throw new Error('Quote backups must be no larger than 2 MB.');
  }
  let value;
  try {
    value = JSON.parse(raw);
  } catch {
    throw unsupported();
  }
  if (!value || value.app !== 'quote-generator' || value.version !== 1) throw unsupported();
  return normalizeQuotes(value.quotes);
}

export async function readQuoteBackup(file) {
  if (file.size > MAX_BACKUP_BYTES) throw new Error('Quote backups must be no larger than 2 MB.');
  return parseQuoteBackup(await file.text());
}

export function serializeQuoteBackup(quotes) {
  const raw = JSON.stringify({ app: 'quote-generator', version: 1, quotes: normalizeQuotes(quotes) }, null, 2);
  if (new TextEncoder().encode(raw).length > MAX_BACKUP_BYTES) {
    throw new Error('This collection is too large for a 2 MB quote backup.');
  }
  return raw;
}

export function restoreQuotes(current, incoming, mode, makeId = () => crypto.randomUUID()) {
  if (!['merge', 'replace'].includes(mode)) throw new Error('Choose Merge or Replace before importing.');
  const imported = normalizeQuotes(incoming);
  if (mode === 'replace') return imported;
  const merged = current.map((quote) => ({ ...quote }));
  const ids = new Set(merged.map((quote) => String(quote.id)));
  const identity = (quote) => JSON.stringify([quote.text, quote.offline]);
  const byContent = new Map(merged.map((quote) => [identity(quote), quote]));
  for (const quote of imported) {
    const same = byContent.get(identity(quote));
    if (same) {
      same.favorite = same.favorite || quote.favorite;
    } else {
      const id = ids.has(String(quote.id)) ? makeId() : quote.id;
      if (ids.has(String(id))) throw new Error('Could not merge this backup. Please try again.');
      ids.add(String(id));
      const added = { ...quote, id };
      merged.push(added);
      byContent.set(identity(added), added);
    }
  }
  if (merged.length > MAX_QUOTES) throw new Error('A merged collection can contain at most 10,000 quotes.');
  return merged;
}

export function downloadQuoteBackup(quotes) {
  const raw = serializeQuoteBackup(quotes);
  const url = URL.createObjectURL(new Blob([raw], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = `quote-collection-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}
