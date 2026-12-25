import { useEffect, useMemo, useRef, useState } from 'react';
import { useApp } from '../state.jsx';
import { rub } from '../i18n.js';
import { Icon } from '../components/Icons.jsx';
import { Field, Segmented, Spinner } from '../components/ui.jsx';
import { PageHeader } from './CartPage.jsx';
import { api, saveWebOrder } from '../api.js';
import { deliveryQuote } from '../../lib/delivery-fee.js';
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

/** Same rule as the server (api/order.js webPhone): a real-looking Russian number. */
function ruPhoneOk(v) {
  let d = String(v || '').replace(/\D/g, '');
  if (d.length === 11 && (d[0] === '8' || d[0] === '7')) d = d.slice(1);
  return d.length === 10 && /^[3-9]/.test(d) && !/^(\d)\1{9}$/.test(d);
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
  // Phone confirmed through Telegram (required when settings.requirePhone is on).
  const needVerify = s.requirePhone !== false && inTelegram;
  // Ordering from a normal browser (no Telegram): typed phone, staff call to confirm.
  const web = !inTelegram;
  const webAllowed = s.webOrders !== false;
  const openedAt = useRef(Date.now());
  const [honey, setHoney] = useState('');
  const [verified, setVerified] = useState('');
  const [verifying, setVerifying] = useState(false);
  useEffect(() => {
    if (!needVerify) return;
    api.myPhone().then((r) => {
      if (r.phone) {
        setVerified(r.phone);
        set('phone', formatPhone(r.phone));
      }
    }).catch(() => {});
  }, [needVerify]); // eslint-disable-line react-hooks/exhaustive-deps

  const type = s.delivery && s.pickup ? profile.type : s.delivery ? 'delivery' : 'pickup';
  const payment = s.paySbp && s.payCash ? profile.payment : s.paySbp ? 'sbp' : 'cash';
  const set = (k, v) => setProfile((p) => ({ ...p, [k]: v }));

  const dist = useMemo(() => {
    if (!location || s.cafeLat == null || s.cafeLng == null) return null;
    return distanceKm({ lat: s.cafeLat, lng: s.cafeLng }, location);
  }, [location, s]);
  const tooFar = false; // far orders are allowed: staff decide (the price and free limit differ)

  // Distance from the cafe (by shared location or typed address), worked out by the server.
  const [quote, setQuote] = useState(null);
  const [quoting, setQuoting] = useState(false);
  useEffect(() => {
    if (type !== 'delivery') return;
    const addr = (profile.address || '').trim();
    if (!location && addr.length < 6) {
      setQuote(null);
      return;
    }
    let alive = true;
    setQuoting(true);
    const tm = setTimeout(() => {
      api
        .quote({ address: addr, location })
        .then((r) => alive && setQuote(r.km != null ? r : null))
        .catch(() => alive && setQuote(null))
        .finally(() => alive && setQuoting(false));
    }, 1100);
    return () => {
      alive = false;
      clearTimeout(tm);
    };
  }, [type, profile.address, location]);
  const km = quote?.km ?? null;
  const dq = deliveryQuote(s, cartSum, km);
  const fee = type === 'delivery' ? dq.fee : 0;
  const total = cartSum + fee;
  const kmText = km == null ? '' : (quote?.source === 'address' ? '~' : '') + (km < 10 ? km.toFixed(1).replace('.', ',') : Math.round(km));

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
    const r = await requestPhone();
    if (!r) return;
    if (r.phone) set('phone', formatPhone(r.phone.startsWith('+') ? r.phone : '+' + r.phone));
    if (!needVerify) return;
    setVerifying(true);
    try {
      // The server checks Telegram's signature; if that is not available it waits for the bot to get the contact.
      let phone = (await api.verifyPhone(r.response)).phone;
      for (let i = 0; !phone && i < 5; i++) {
        await new Promise((ok) => setTimeout(ok, 1200));
        phone = (await api.myPhone()).phone;
      }
      if (phone) {
        setVerified(phone);
        set('phone', formatPhone(phone));
        setErrors((e) => ({ ...e, phone: undefined }));
        haptic.success();
      } else showToast(t('phoneVerifyFail'));
    } catch {
      showToast(t('phoneVerifyFail'));
    } finally {
      setVerifying(false);
    }
  };

  const submit = async () => {
    const e = {};
    if (!profile.name?.trim()) e.name = t('required');
    if (needVerify && !verified) e.phone = t('phoneVerifyNeeded');
    else if (web ? !ruPhoneOk(profile.phone) : (profile.phone || '').replace(/\D/g, '').length < 10) e.phone = t('badPhone');
    if (type === 'delivery' && !profile.address?.trim()) e.address = t('required');
    setErrors(e);
    if (Object.keys(e).length || tooFar) {
      haptic.error();
      return;
    }
    if (web && !webAllowed) {
      setServerError(t('openInTelegram'));
      return;
    }
    setSending(true);
    setServerError('');
    try {
      const { order, webToken } = await api.placeOrder({
        ...(web ? { website: honey, formMs: Date.now() - openedAt.current } : {}),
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
      if (webToken) saveWebOrder(order.id, webToken);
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
          {needVerify ? (
            verified ? (
              <div className="input-row">
                <input value={formatPhone(verified)} readOnly />
                <span className="verified-badge">✓ {t('phoneVerified')}</span>
              </div>
            ) : (
              <>
                <button type="button" className="btn btn--primary btn--block verify-btn" onClick={askPhone} disabled={verifying}>
                  {verifying ? <Spinner size={18} /> : <Icon.phone size={17} />} {t('phoneVerifyBtn')}
                </button>
                <p className="note" style={{ marginTop: 8 }}>{t('phoneVerifyHint')}</p>
              </>
            )
          ) : (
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
          )}
          {web && webAllowed && <p className="note" style={{ marginTop: 8 }}>{t('webOrderNote')}</p>}
        </Field>
        {web && (
          // Hidden from people; bots fill every field.
          <input
            className="hp-field"
            tabIndex={-1}
            autoComplete="off"
            aria-hidden="true"
            name="website"
            value={honey}
            onChange={(e) => setHoney(e.target.value)}
          />
        )}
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
          {quoting && !quote && (
            <p className="note">
              <Spinner size={14} /> {t('distCalc')}
            </p>
          )}
          {km != null && (
            <p className="note">
              <Icon.pin size={16} /> {t('distLine', { km: kmText, fee: fee ? rub(fee) : t('deliveryFree') })}
              {dq.byKm && fee ? ` (${dq.billedKm} × ${rub(s.deliveryPerKm)})` : ''}
            </p>
          )}
          {dq.far && <p className="note note--warn">{t('farNote', { r: s.deliveryRadiusKm, free: rub(dq.freeFrom || 0) })}</p>}
          {dq.unknownKm && !quoting && (profile.address || '').trim().length >= 6 && (
            <p className="note">{t('kmUnknown', { fee: rub(s.deliveryFee || 0) })}</p>
          )}
          {!dq.free && dq.freeFrom > 0 && <p className="note">{t('freeFromHint', { sum: rub(dq.freeFrom) })}</p>}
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
