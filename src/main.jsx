import { createRoot } from 'react-dom/client';
import '@fontsource-variable/manrope';
import '@fontsource-variable/playfair-display';
import './styles.css';
import App from './App.jsx';
import { AppProvider } from './state.jsx';
import { initTelegram } from './tg.js';

initTelegram();

createRoot(document.getElementById('root')).render(
  <AppProvider>
    <App />
  </AppProvider>
);
