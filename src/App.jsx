import { useEffect, useLayoutEffect, useState } from 'react';
import { useApp } from './state.jsx';
import { api, getSession } from './api.js';
import LoginPage from './pages/LoginPage.jsx';
import { setBack, inTelegram } from './tg.js';
import MenuPage from './pages/MenuPage.jsx';
import CartPage from './pages/CartPage.jsx';
import CheckoutPage from './pages/CheckoutPage.jsx';
import SuccessPage from './pages/SuccessPage.jsx';
import OrdersPage from './pages/OrdersPage.jsx';
import AdminPage from './admin/AdminPage.jsx';
import { Emblem } from './components/Logo.jsx';

function Splash({ error, onRetry, t }) {
  return (
    <div className="splash">
      <div className="splash__logo">
        <Emblem size={72} />
        <div className="logo__word logo__word--big">
          МЯСОМАНИЯ <span>№1</span>
        </div>
        <div className="logo__sub">{t('subtitle')}</div>
      </div>
      {error ? (
        <div className="splash__error">
          <p>{t('loadError')}</p>
          <button className="btn btn--primary" onClick={onRetry}>
            {t('retry')}
          </button>
        </div>
      ) : (
        <div className="splash__bar">
          <span />
        </div>
      )}
    </div>
  );
}

const PAGES = { menu: MenuPage, cart: CartPage, checkout: CheckoutPage, success: SuccessPage, orders: OrdersPage, admin: AdminPage, login: LoginPage };

export default function App() {
  const { data, setData, setRole, screen, stack, pop, push, reset, t, toast } = useApp();
  const [error, setError] = useState(false);

  const load = () => {
    setError(false);
    api
      .menu()
      .then((d) => setData(d))
      .catch(() => setError(true));
  };

  useEffect(() => {
    load();
    if (inTelegram || getSession()) api.role().then((r) => setRole(r.role)).catch(() => {});
    const refresh = () => document.visibilityState === 'visible' && api.menu().then(setData).catch(() => {});
    document.addEventListener('visibilitychange', refresh);
    return () => document.removeEventListener('visibilitychange', refresh);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Opened from the website's cart button (/#cart): go straight to the cart.
  useEffect(() => {
    if (!data || window.location.hash !== '#cart') return;
    history.replaceState(null, '', window.location.pathname + window.location.search);
    push('cart');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data]);

  // Telegram back button follows our screen stack
  useEffect(() => {
    if (screen.name === 'success') setBack(() => reset('menu'));
    else setBack(stack.length > 1 ? pop : null);
  }, [stack, screen, pop, reset]);

  useLayoutEffect(() => {
    if (screen.name !== 'menu') window.scrollTo(0, 0);
  }, [screen]);

  if (!data) return <Splash error={error} onRetry={load} t={t} />;
  const Page = PAGES[screen.name] || MenuPage;
  return (
    <>
      <div className="screen" key={stack.length + screen.name}>
        <Page />
      </div>
      {toast && (
        <div className="toast" key={toast.id}>
          {toast.text}
        </div>
      )}
    </>
  );
}
