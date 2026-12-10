import React, { useEffect, useRef, useState } from 'react';
import './App.css';

const HISTORY_KEY = 'gary-app.quotes.v1';
const QUOTE_URL = 'https://ron-swanson-quotes.herokuapp.com/v2/quotes';

function readHistory() {
  try {
    const saved = JSON.parse(window.localStorage.getItem(HISTORY_KEY));
    return Array.isArray(saved)
      ? saved.filter(quote => quote && Number.isSafeInteger(quote.id) && typeof quote.text === 'string')
      : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [quotes, setQuotes] = useState(readHistory);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [storageError, setStorageError] = useState(false);
  const request = useRef(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(HISTORY_KEY, JSON.stringify(quotes));
      setStorageError(false);
    } catch {
      setStorageError(true);
    }
  }, [quotes]);

  useEffect(() => () => {
    if (request.current) {
      request.current.abort();
      request.current = null;
    }
  }, []);

  async function addQuote() {
    if (request.current) return;

    const controller = new AbortController();
    request.current = controller;
    const timeout = window.setTimeout(() => controller.abort(), 10000);
    setPending(true);
    setError('');

    try {
      const response = await fetch(QUOTE_URL, { signal: controller.signal });
      if (!response.ok) throw new Error('Quote request failed');
      const result = await response.json();
      const quote = Array.isArray(result) ? result[0] : null;
      if (typeof quote !== 'string' || !quote.trim()) throw new Error('Missing quote');
      if (request.current === controller) {
        setQuotes(history => [{ id: history.length ? history[0].id + 1 : 1, text: quote.trim() }, ...history]);
      }
    } catch {
      if (request.current === controller) setError('Could not load a quote. Try again.');
    } finally {
      window.clearTimeout(timeout);
      if (request.current === controller) {
        request.current = null;
        setPending(false);
      }
    }
  }

  function clearHistory() {
    if (request.current) {
      request.current.abort();
      request.current = null;
    }
    setPending(false);
    setError('');
    setQuotes([]);
  }

  return (
    <main className="quote-app">
      <h1>Quote Generator</h1>
      <div className="quote-actions">
        <button type="button" onClick={addQuote} disabled={pending}>Add Quote</button>
        <button type="button" onClick={clearHistory} disabled={!quotes.length && !pending && !error}>Clear List</button>
      </div>
      <p className="quote-status" role="status">
        {pending ? 'Loading a quote…' : quotes.length ? quotes.length + (quotes.length === 1 ? ' saved quote' : ' saved quotes') : 'No quotes yet.'}
      </p>
      {error && <p className="quote-error" role="alert">{error}</p>}
      {storageError && <p role="alert">Your browser could not save this quote history.</p>}
      <ol className="quote-list" aria-label="Quote history">
        {quotes.map(quote => <li key={quote.id}><blockquote>{quote.text}</blockquote></li>)}
      </ol>
    </main>
  );
}
