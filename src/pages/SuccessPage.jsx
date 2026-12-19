import { useState } from 'react';
import { useApp } from '../state.jsx';
import { rub } from '../i18n.js';
import { Icon } from '../components/Icons.jsx';
import { copyText, haptic } from '../tg.js';

function CopyRow({ label, value, copyValue }) {
  const { t } = useApp();
  const [done, setDone] = useState(false);
  return (
    <div className="copy-row">
      <div>
        <small>{label}</small>
        <b>{value}</b>
      </div>
      {copyValue != null && (
        <button
          className="chip-btn"
          onClick={async () => {
            if (await copyText(String(copyValue))) {
              haptic.success();
              setDone(true);
              setTimeout(() => setDone(false), 1600);
            }
          }}
        >
          {done ? <Icon.check size={15} /> : null} {done ? t('copied') : t('copy')}
        </button>
      )}
    </div>
  );
}

export default function SuccessPage() {
  const { t, screen, data, reset, push } = useApp();
  const order = screen.params.order;
  const s = data.settings;
  return (
    <div className="page page--success">
      <div className="success">
        <div className="success__badge">
          <svg viewBox="0 0 52 52" width="76" height="76">
            <circle cx="26" cy="26" r="24" fill="none" />
            <path d="M15 27l7 7 15-16" fill="none" />
          </svg>
        </div>
        <h1>{t('thanks')}</h1>
        <div className="success__no">{t('orderNo', { n: order.id })}</div>
        <p className="muted">{t('thanksHint')}</p>
      </div>

      {order.payment === 'sbp' && order.needsWeigh && (
        <section className="sbp-card">
          <h3>
            <Icon.clock size={20} /> {t('weighFirst')}
          </h3>
          <p className="muted">{t('weighFirstHint')}</p>
        </section>
      )}

      {order.payment === 'sbp' && !order.needsWeigh && (
        <section className="sbp-card">
          <h3>
            <Icon.sbp size={20} /> {t('payBySbp')}
          </h3>
          <p className="muted">{t('payBySbpHint')}</p>
          <CopyRow label={t('amount')} value={rub(order.total)} copyValue={order.total} />
          <CopyRow label={t('phone')} value={s.sbpPhone} copyValue={s.sbpPhone.replace(/[^\d+]/g, '')} />
          {s.sbpBank && <CopyRow label={t('bank')} value={s.sbpBank} />}
          {s.sbpName && <CopyRow label={t('recipient')} value={s.sbpName} />}
        </section>
      )}

      <div className="success__actions">
        <button className="btn btn--primary btn--block btn--lg" onClick={() => reset('orders')}>
          {t('myOrders')}
        </button>
        <button className="btn btn--ghost btn--block" onClick={() => reset('menu')}>
          {t('backToMenu')}
        </button>
        {s.cafePhone && (
          <a className="btn btn--ghost btn--block" href={'tel:' + s.cafePhone.replace(/[^\d+]/g, '')}>
            <Icon.phone size={18} /> {t('call')} · {s.cafePhone}
          </a>
        )}
      </div>
    </div>
  );
}
