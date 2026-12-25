import React, { useEffect, useRef, useState } from 'react';
import { getOfflineQuote, HISTORY_KEY, parseHistory, requestQuote, SAMPLE_QUOTES } from './quotes.js';
import QuoteAccent from './QuoteAccent.jsx';
import QuoteBackup from './QuoteBackup.jsx';
import { restoreQuotes } from './quoteBackup.js';
import './App.css';

function readHistory(includeSamples) {
  try {
    const saved = window.localStorage.getItem(HISTORY_KEY);
    return { quotes: saved === null && includeSamples ? SAMPLE_QUOTES : parseHistory(saved), warning: '' };
  } catch {
    return { quotes: [], warning: 'Your saved quotes could not be read.' };
  }
}

export default function App({ sampleCollection = false }) {
  const [{ quotes, warning }, setHistory] = useState(() => readHistory(sampleCollection));
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState('');
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [confirmingClear, setConfirmingClear] = useState(false);
  const request = useRef(null);
  const current = quotes[0];
  const visible = favoritesOnly ? quotes.filter((quote) => quote.favorite) : quotes;

  useEffect(() => {
    function sync(event) {
      if (event.key === HISTORY_KEY || event.key === null) setHistory(readHistory(sampleCollection));
    }
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener('storage', sync);
      request.current?.abort();
      request.current = null;
    };
  }, [sampleCollection]);

  function changeHistory(transform) {
    const latest = readHistory(sampleCollection);
    const changed = transform(latest.warning || warning ? quotes : latest.quotes);
    try {
      window.localStorage.setItem(HISTORY_KEY, JSON.stringify(changed));
      setHistory({ quotes: changed, warning: '' });
    } catch {
      setHistory({ quotes: changed, warning: 'This browser could not save your changes.' });
    }
  }

  function addSampleQuotes() {
    changeHistory((history) => {
      const missing = SAMPLE_QUOTES.filter((sample) =>
        !history.some((quote) => quote.text === sample.text || quote.id === sample.id)
      );
      return [...history, ...missing];
    });
    setFavoritesOnly(false);
    setNotice('Sample quotes are available in your collection.');
  }

  async function addQuote() {
    if (request.current) return;
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 4500);
    request.current = controller;
    setPending(true);
    setNotice('');
    let text;
    let offline = false;
    try {
      text = await requestQuote(controller.signal);
    } catch {
      text = getOfflineQuote(current?.text);
      offline = true;
    } finally {
      window.clearTimeout(timeout);
    }
    if (request.current !== controller) return;
    request.current = null;
    setPending(false);
    changeHistory((history) => {
      const existing = history.find((quote) => quote.text === text && quote.offline === offline);
      const quote = existing ?? { id: crypto.randomUUID(), text, offline, favorite: false };
      return [quote, ...history.filter((item) => item.id !== quote.id)];
    });
    setNotice(offline ? 'Live service unavailable. Loaded a quote from the local collection.' : 'Quote added to history.');
  }

  function toggleFavorite(quote) {
    changeHistory((history) => history.map((item) =>
      item.id === quote.id ? { ...item, favorite: !item.favorite } : item,
    ));
  }

  async function copyQuote(text) {
    try {
      await navigator.clipboard.writeText(text);
      setNotice('Quote copied.');
    } catch {
      setNotice('Clipboard unavailable. You can select and copy the text.');
    }
  }

  function clearHistory() {
    request.current?.abort();
    request.current = null;
    setPending(false);
    setConfirmingClear(false);
    changeHistory((history) => history.filter((quote) => quote.favorite));
    setNotice('History cleared. Favorites were kept.');
  }

  function restoreCollection(incoming, mode) {
    // Read the latest history at confirmation time so another tab's saves survive a merge.
    changeHistory((history) => restoreQuotes(history, incoming, mode));
    request.current?.abort();
    request.current = null;
    setPending(false);
    setFavoritesOnly(false);
    setConfirmingClear(false);
  }

  return (
    <main className="quote-app">
      <header className="quote-header">
        <h1>Quote Generator</h1>
      </header>
      <section className="featured" aria-label="Current quote">
        <QuoteAccent />
        <div className="featured-copy">
        {current ? (
          <blockquote>
            <p>{current.text}</p>
            <footer>{current.offline ? 'Local collection' : 'Ron Swanson · Parks and Recreation'}</footer>
          </blockquote>
        ) : (
          <p className="empty-feature">Add a quote to start your collection.</p>
        )}
        </div>
        <div className="quote-actions">
          <button className="primary" onClick={addQuote} disabled={pending}>Add quote</button>
          {sampleCollection && <button onClick={addSampleQuotes}>Add sample quotes</button>}
          {current && <button onClick={() => copyQuote(current.text)}>Copy current quote</button>}
        </div>
        <p className="quote-status" role="status">{pending ? 'Loading a quote…' : notice}</p>
      </section>
      {warning && <p className="quote-warning" role="alert">{warning}</p>}
      <section className="collection" aria-labelledby="collection-heading">
        <div className="collection-heading">
          <h2 id="collection-heading">Your collection</h2>
          <div className="quote-actions" aria-label="Quote filters">
            <button aria-pressed={!favoritesOnly} onClick={() => setFavoritesOnly(false)}>All quotes</button>
            <button aria-pressed={favoritesOnly} onClick={() => setFavoritesOnly(true)}>Favorites</button>
          </div>
        </div>
        <QuoteBackup quotes={quotes} onRestore={restoreCollection} />
        {visible.length > 0 ? (
          <ul className="quote-list">
            {visible.map((quote, index) => (
              <li key={quote.id}>
                <blockquote>{quote.text}</blockquote>
                <button aria-label={`Favorite quote ${index + 1}`} aria-pressed={quote.favorite}
                  onClick={() => toggleFavorite(quote)}>
                  {quote.favorite ? '★ Saved' : '☆ Save'}
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p>{favoritesOnly ? 'No favorites yet. Save a quote to find it here.' : 'Your history is empty.'}</p>
        )}
        {confirmingClear ? (
          <div className="clear-confirmation">
            <p>Remove quotes from history and keep your favorites?</p>
            <div className="quote-actions">
              <button onClick={() => setConfirmingClear(false)}>Keep history</button>
              <button onClick={clearHistory}>Confirm clear</button>
            </div>
          </div>
        ) : (
          <button className="clear-button" disabled={!quotes.some((quote) => !quote.favorite)}
            onClick={() => setConfirmingClear(true)}>Clear history</button>
        )}
      </section>
    </main>
  );
}
