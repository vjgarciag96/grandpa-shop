import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { httpCatalogue } from './httpCatalogue';
import './styles.css';

const rootElement = document.getElementById('root');

if (rootElement === null) {
  throw new Error('The page is missing the root element');
}

createRoot(rootElement).render(
  <StrictMode>
    <App catalogue={httpCatalogue} />
  </StrictMode>,
);
