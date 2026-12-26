import { createRoot } from 'react-dom/client';
import '@fontsource-variable/manrope';
import '@fontsource-variable/playfair-display';
import '@fontsource/oswald/400.css';
import '@fontsource/oswald/500.css';
import '@fontsource/oswald/600.css';
import './site.css';
import './site-classic.css';
import Site from './Site.jsx';
import SiteClassic from './SiteClassic.jsx';

// /site/?style=classic shows the light "classic" design (preview); the default is the dark design.
const classic = new URLSearchParams(window.location.search).get('style') === 'classic';
createRoot(document.getElementById('site')).render(classic ? <SiteClassic /> : <Site />);
