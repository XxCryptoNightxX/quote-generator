import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import './index.css';

const root = document.getElementById('root');

createRoot(root).render(
  <React.StrictMode>
    <App sampleCollection={root.hasAttribute('data-sample-quotes')} />
  </React.StrictMode>,
);
