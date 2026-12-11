export const HISTORY_KEY = 'gary-app.quotes.v1';
export const QUOTE_URL = 'https://ron-swanson-quotes.herokuapp.com/v2/quotes';

const offlineQuotes = [
  'Let the first draft answer a question before you ask it to impress anyone.',
  'When a decision feels stuck, make the next step smaller.',
  'A good plan gives you something to revise when you learn more.',
  'Start with the part of the work you can explain to someone else.',
  'Leave a little room for the idea that shows up halfway through.',
];

export const SAMPLE_QUOTES = offlineQuotes.map((text, index) => ({
  id: 'sample-' + (index + 1),
  text,
  favorite: false,
  offline: true,
}));

export function parseHistory(raw) {
  const saved = JSON.parse(raw);
  if (saved === null) return [];
  if (!Array.isArray(saved)) throw new Error('Invalid quote history');
  const ids = new Set();
  return saved.flatMap((quote) => {
    if (!quote || (typeof quote.id !== 'string' && !Number.isSafeInteger(quote.id)) ||
      typeof quote.text !== 'string' || !quote.text.trim() || ids.has(String(quote.id))) {
      return [];
    }
    ids.add(String(quote.id));
    return [{
      id: quote.id,
      text: quote.text,
      favorite: quote.favorite === true,
      offline: quote.offline === true,
    }];
  });
}

export function getOfflineQuote(current) {
  const options = offlineQuotes.filter((quote) => quote !== current);
  return options[Math.floor(Math.random() * options.length)];
}

export async function requestQuote(signal) {
  const response = await fetch(QUOTE_URL, { signal });
  if (!response.ok) throw new Error('Quote request failed');
  const data = await response.json();
  const text = Array.isArray(data) && typeof data[0] === 'string' ? data[0].trim() : '';
  if (!text) throw new Error('Quote response is empty');
  return text;
}
