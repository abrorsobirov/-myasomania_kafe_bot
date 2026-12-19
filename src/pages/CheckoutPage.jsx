import { useMemo, useState } from 'react';
import { useApp } from '../state.jsx';
import { rub } from '../i18n.js';
import { Icon } from '../components/Icons.jsx';
import { Field, Segmented, Spinner } from '../components/ui.jsx';
import { PageHeader } from './CartPage.jsx';
import { api } from '../api.js';
import { haptic, requestPhone, getLocation, inTelegram } from '../tg.js';

function distanceKm(a, b) {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const x = Math.sin(dLat / 2) ** 2 + Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(x));
}

function formatPhone(v) {
  let d = v.replace(/\D/g, '');
  if (!d) return '';
  if (d[0] === '8') d = '7' + d.slice(1);
  if (d[0] === '9') d = '7' + d;
  if (d[0] !== '7' || d.length > 11) return '+' + d.slice(0, 15);
  const p = d.slice(1);
  let out = '+7';
  if (p.length) out += ' (' + p.slice(0, 3);
  if (p.length >= 3) out += ')';
  if (p.length > 3) out += ' ' + p.slice(3, 6);
  if (p.length > 6) out += '-' + p.slice(6, 8);
  if (p.length > 8) out += '-' + p.slice(8, 10);
  return out;
}

export default function CheckoutPage() {
  const { t, lang, data, cartLines, cartSum, profile, setProfile, setCart, reset, showToast } = useApp();
  const s = data.settings;
  const [location, setLocation] = useState(null);
  const [locBusy, setLocBusy] = useState(false);
  const [comment, setComment] = useState('');
  const [errors, setErrors] = useState({});
  const [sending, setSending] = useState(false);
  const [serverError, setServerError] = useState('');

  const type = s.delivery && s.pickup ? profile.type : s.delivery ? 'delivery' : 'pickup';
  const payment = s.paySbp && s.payCash ? profile.payment : s.paySbp ? 'sbp' : 'cash';
  const set = (k, v) => setProfile((p) => ({ ...p, [k]: v }));

  const dist = useMemo(() => {
    if (!location || s.cafeLat == null || s.cafeLng == null) return null;
    return distanceKm({ lat: s.cafeLat, lng: s.cafeLng }, location);
  }, [location, s]);
  const tooFar = type === 'delivery' && dist != null && s.deliveryRadiusKm && dist > s.deliveryRadiusKm + 0.3;

  let fee = 0;
  if (type === 'delivery') {
    fee = Number(s.deliveryFee) || 0;
    if (s.freeDeliveryFrom && cartSum >= s.freeDeliveryFrom) fee = 0;
  }
  const total = cartSum + fee;

  const askLocation = async () => {
    haptic.tap();
    setLocBusy(true);
    const loc = await getLocation();
    setLocBusy(false);
    if (loc) {
      setLocation(loc);
      haptic.success();
    } else showToast(t('locationFail'));
  };

  const askPhone = async () => {
    const p = await requestPhone();
    if (p) set('phone', formatPhone(p.startsWith('+') ? p : '+' + p));
  };

  const submit = async () => {
    const e = {};
    if (!profile.name?.trim()) e.name = t('required');
    if ((profile.phone || '').replace(/\D/g, '').length < 10) e.phone = t('badPhone');
    if (type === 'delivery' && !profile.address?.trim()) e.address = t('required');
    setErrors(e);
    if (Object.keys(e).length || tooFar) {
      haptic.error();
      return;
    }
    if (!inTelegram) {
      setServerError(t('openInTelegram'));
      return;
    }
    setSending(true);
    setServerError('');
    try {
      const { order } = await api.placeOrder({
        lang,
        type,
        payment,
        name: profile.name,
        phone: profile.phone,
        address: type === 'delivery' ? profile.address : '',
        location: type === 'delivery' ? location : null,
        comment,
        items: cartLines.map((l) => ({ id: l.item.id, qty: l.qty })),
      });
      haptic.success();
      setCart({});
      reset('success', { order });
    } catch (err) {
      haptic.error();
      const key = 'error_' + err.code;
      const msg = t(key);
      setServerError(msg === key ? t('errorGeneric') : msg);
    } finally {
      setSending(false);
    }
  };

  const typeOptions = [
    { value: 'delivery', label: t('delivery'), icon: <Icon.truck size={18} />, disabled: !s.delivery },
    { value: 'pickup', label: t('pickup'), icon: <Icon.bag size={18} />, disabled: !s.pickup },
  ];

  return (
    <div className="page page--with-bar page--form">
      <PageHeader title={t('checkout')} />

      {(s.delivery && s.pickup) && (
        <section className="form-section">
          <h3 className="form-section__title">{t('howToGet')}</h3>
          <Segmented value={type} onChange={(v) => set('type', v)} options={typeOptions} />
          {type === 'pickup' && s.cafeAddress && (
            <p className="note">
              <Icon.pin size={16} /> {t('pickupAt', { addr: s.cafeAddress })}
            </p>
          )}
        </section>
      )}

      <section className="form-section">
        <Field label={t('yourName')} error={errors.name}>
          <input value={profile.name} onChange={(e) => set('name', e.target.value)} autoComplete="name" />
        </Field>
        <Field label={t('phone')} error={errors.phone}>
          <div className="input-row">
            <input
              value={profile.phone}
              onChange={(e) => set('phone', formatPhone(e.target.value))}
              inputMode="tel"
              autoComplete="tel"
              placeholder="+7 (___) ___-__-__"
            />
            {inTelegram && (
              <button type="button" className="chip-btn" onClick={askPhone}>
                <Icon.phone size={15} /> {t('shareContact')}
              </button>
            )}
          </div>
        </Field>
      </section>

      {type === 'delivery' && (
        <section className="form-section">
          <Field label={t('address')} error={errors.address}>
            <textarea rows={2} value={profile.address} onChange={(e) => set('address', e.target.value)} placeholder={t('addressPh')} autoComplete="street-address" />
          </Field>
          <button type="button" className={'loc-btn' + (location ? ' is-set' : '')} onClick={askLocation} disabled={locBusy}>
            {locBusy ? <Spinner size={18} /> : location ? <Icon.check size={18} /> : <Icon.pin size={18} />}
            <span>{location ? t('locationSet') : t('sendLocation')}</span>
            {dist != null && <span className="loc-btn__dist">{t('distance', { d: dist.toFixed(1) })}</span>}
          </button>
          {tooFar && <p className="note note--warn">{t('tooFar', { km: s.deliveryRadiusKm })}</p>}
        </section>
      )}

      <section className="form-section">
        <h3 className="form-section__title">{t('payment')}</h3>
        <div className="pay-options">
          {s.paySbp && (
            <button type="button" className={'pay' + (payment === 'sbp' ? ' is-active' : '')} onClick={() => (haptic.select(), set('payment', 'sbp'))}>
              <Icon.sbp size={22} />
              <span className="pay__text">
                <b>{t('sbp')}</b>
                <small>{t('sbpHint')}</small>
              </span>
              <i className="radio" />
            </button>
          )}
          {s.payCash && (
            <button type="button" className={'pay' + (payment === 'cash' ? ' is-active' : '')} onClick={() => (haptic.select(), set('payment', 'cash'))}>
              <Icon.cash size={22} />
              <span className="pay__text">
                <b>{t('cash')}</b>
                <small>{t('cashHint')}</small>
              </span>
              <i className="radio" />
            </button>
          )}
        </div>
      </section>

      <section className="form-section">
        <Field label={t('comment')}>
          <textarea rows={2} value={comment} onChange={(e) => setComment(e.target.value)} placeholder={t('commentPh')} />
        </Field>
      </section>

      <section className="summary">
        <div className="summary__row">
          <span>{t('subtotal')}</span>
          <span>{rub(cartSum)}</span>
        </div>
        {type === 'delivery' && (
          <div className="summary__row">
            <span>{t('delivery')}</span>
            <span>{fee ? rub(fee) : t('deliveryFree')}</span>
          </div>
        )}
        <div className="summary__row summary__row--total">
          <span>{t('total')}</span>
          <span>{rub(total)}</span>
        </div>
      </section>

      {serverError && <p className="note note--warn note--center">{serverError}</p>}

      <div className="bottom-bar">
        <button className="btn btn--primary btn--block btn--lg" onClick={submit} disabled={sending || tooFar}>
          {sending ? (
            <>
              <Spinner size={18} /> {t('sending')}
            </>
          ) : (
            <>
              {t('confirm')}
              <span className="btn__sum">{rub(total)}</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
}
