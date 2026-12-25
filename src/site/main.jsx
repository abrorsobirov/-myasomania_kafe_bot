import { createRoot } from 'react-dom/client';
import '@fontsource-variable/manrope';
import '@fontsource-variable/playfair-display';
import './site.css';
import Site from './Site.jsx';

createRoot(document.getElementById('site')).render(<Site />);
