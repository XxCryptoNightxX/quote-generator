import React, { useRef, useState } from 'react';
import { downloadQuoteBackup, readQuoteBackup } from './quoteBackup.js';

export default function QuoteBackup({ quotes, onRestore }) {
  const input = useRef(null);
  const latestRead = useRef(0);
  const [incoming, setIncoming] = useState(null);
  const [mode, setMode] = useState('merge');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function importFile(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    const read = ++latestRead.current;
    setIncoming(null);
    setError('');
    setMessage('Reading backup…');
    setLoading(true);
    try {
      const imported = await readQuoteBackup(file);
      if (read !== latestRead.current) return;
      setIncoming(imported);
      setMode('merge');
      setMessage('Backup checked. Choose how to import it.');
    } catch (failure) {
      if (read === latestRead.current) {
        setError(failure.message || 'The backup file could not be read.');
        setMessage('');
      }
    } finally {
      if (read === latestRead.current) setLoading(false);
    }
  }

  function exportFile() {
    setError('');
    try {
      downloadQuoteBackup(quotes);
      setMessage('Backup downloaded. Keep it somewhere safe; it contains your saved quote text.');
    } catch (failure) {
      setError(failure.message || 'The backup could not be downloaded.');
    }
  }

  function confirmImport() {
    try {
      onRestore(incoming, mode);
      setIncoming(null);
      setError('');
      setMessage(mode === 'merge' ? 'Backup merged. Existing quotes and favorites were kept.' : 'Collection replaced with the backup.');
    } catch (failure) {
      setError(failure.message || 'The backup could not be imported.');
    }
  }

  return (
    <div className="quote-backups">
      <div className="quote-actions" aria-label="Collection backup">
        <button type="button" onClick={exportFile}>Export backup</button>
        <button type="button" disabled={loading} onClick={() => input.current.click()}>Import backup</button>
        <input ref={input} type="file" hidden accept=".json,application/json" aria-label="Import quote backup file" onChange={importFile} />
      </div>
      <p className="backup-status" role="status">{message}</p>
      {error && <p className="quote-warning" role="alert">{error}</p>}
      {incoming && (
        <section className="backup-confirmation" aria-label="Confirm quote backup import">
          <h3>Import {incoming.length} {incoming.length === 1 ? 'quote' : 'quotes'}?</h3>
          <fieldset>
            <legend>Choose what happens to your collection</legend>
            <label><input type="radio" name="quote-import-mode" value="merge" checked={mode === 'merge'} onChange={() => setMode('merge')} /> Merge with current quotes; keep existing favorites</label>
            <label><input type="radio" name="quote-import-mode" value="replace" checked={mode === 'replace'} onChange={() => setMode('replace')} /> Replace the entire collection, including favorites</label>
          </fieldset>
          {mode === 'replace' && <p>This removes your current collection. Export a backup first if you want to keep it.</p>}
          <div className="quote-actions">
            <button type="button" onClick={() => { setIncoming(null); setError(''); setMessage('Import cancelled. Your collection was kept.'); }}>Cancel import</button>
            <button type="button" onClick={confirmImport}>{mode === 'merge' ? 'Confirm merge' : 'Confirm replacement'}</button>
          </div>
        </section>
      )}
    </div>
  );
}
