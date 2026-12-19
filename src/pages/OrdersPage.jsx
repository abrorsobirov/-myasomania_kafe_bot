import { useEffect, useState } from 'react';
import { useApp } from '../state.jsx';
import { rub, pick } from '../i18n.js';
import { Icon } from '../components/Icons.jsx';
import { Spinner, qtyText } from '../components/ui.jsx';
import { PageHeader, EmptyState } from './CartPage.jsx';
import { api } from '../api.js';
import { inTelegram, haptic } from '../tg.js';

export function StatusPill({ status }) {
  const { t } = useApp();
  return <span className={`status status--${status}`}>{t('status_' + status)}</span>;
}

export function fmtDate(iso, lang) {
  const loc = { ru: 'ru-RU', uz: 'uz-Latn-UZ', en: 'en-GB' }[lang] || 'ru-RU';
  try {
    return new Date(iso).toLocaleString(loc, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  } catch {
    return iso;
  }
}

export default function OrdersPage() {
  const { t, lang, itemsById, setCart, push, reset } = useApp();
  const [orders, setOrders] = useState(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!inTelegram) {
      setOrders([]);
      return;
    }
    let alive = true;
    const load = () =>
      api
        .myOrders()
        .then((r) => alive && setOrders(r.orders))
        .catch(() => alive && setError(true));
    load();
    const tm = setInterval(load, 20000);
    return () => {
      alive = false;
      clearInterval(tm);
    };
  }, []);

  const repeat = (o) => {
    haptic.tap();
    const cart = {};
    for (const it of o.items) if (itemsById.get(it.id)?.available) cart[it.id] = it.qty;
    setCart(cart);
    reset('menu');
    push('cart');
  };

  return (
    <div className="page">
      <PageHeader title={t('myOrders')} />
      {!orders && !error && (
        <div className="center-pad">
          <Spinner />
        </div>
      )}
      {error && <p className="note note--warn note--center">{t('errorGeneric')}</p>}
      {orders && !orders.length && (
        <EmptyState
          icon={<Icon.receipt size={40} stroke={1.4} />}
          title={t('noOrders')}
          hint={!inTelegram ? t('openInTelegram') : null}
          action={
            <button className="btn btn--primary" onClick={() => reset('menu')}>
              {t('toMenu')}
            </button>
          }
        />
      )}
      <div className="orders">
        {orders?.map((o) => (
          <article key={o.id} className="order-card">
            <header>
              <div>
                <b>{t('orderNo', { n: o.id })}</b>
                <small>{fmtDate(o.createdAt, lang)}</small>
              </div>
              <StatusPill status={o.status} />
            </header>
            <ul>
              {o.items.map((it) => (
                <li key={it.id}>
                  <span>{pick(itemsById.get(it.id)?.name, lang) || it.nameLocal || it.name}</span>
                  <span className="muted">{qtyText(it.unit, it.qty, it.grams)}</span>
                </li>
              ))}
            </ul>
            <footer>
              <span className="muted">
                {o.type === 'delivery' ? <Icon.truck size={15} /> : <Icon.bag size={15} />} {o.payment === 'sbp' ? t('sbp') : t('cash')}
              </span>
              <b>{rub(o.total)}</b>
            </footer>
            {['done', 'canceled'].includes(o.status) && (
              <button className="btn btn--ghost btn--block btn--sm" onClick={() => repeat(o)}>
                {t('repeat')}
              </button>
            )}
          </article>
        ))}
      </div>
    </div>
  );
}
