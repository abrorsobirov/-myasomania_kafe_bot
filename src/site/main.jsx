import { createRoot } from 'react-dom/client';
import '@fontsource-variable/manrope';
import '@fontsource-variable/playfair-display';
import '@fontsource-variable/playfair-display/wght-italic.css';
import '@fontsource-variable/onest';
import '@fontsource/oswald/400.css';
import '@fontsource/oswald/500.css';
import '@fontsource/oswald/600.css';
import './site.css';
import './site-classic.css';
import './site-lux.css';
import Site from './Site.jsx';
import SiteClassic from './SiteClassic.jsx';
import SiteLux from './SiteLux.jsx';

// Design previews: /site/?style=classic (light classic), /site/?style=lux (white-green, &tone=dark for
// black-gold). The default is the dark brown-burgundy design.
const style = new URLSearchParams(window.location.search).get('style');
const Page = style === 'classic' ? SiteClassic : style === 'lux' ? SiteLux : Site;
createRoot(document.getElementById('site')).render(<Page />);
