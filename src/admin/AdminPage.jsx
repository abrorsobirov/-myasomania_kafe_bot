import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useApp } from '../state.jsx';
import { pick, rub } from '../i18n.js';
import { api, uploadMedia, getSession, setSession } from '../api.js';
import { Icon } from '../components/Icons.jsx';
import { DishImage, Field, Segmented, Sheet, Spinner, Switch, qtyText, unitLabel } from '../components/ui.jsx';
import { PageHeader } from '../pages/CartPage.jsx';
import { StatusPill, fmtDate } from '../pages/OrdersPage.jsx';
import { makeAT } from './adminI18n.js';
import { WA, haptic, getLocation, copyText } from '../tg.js';

function confirmBox(text) {
  return new Promise((resolve) => {
    if (WA?.isVersionAtLeast?.('6.2')) WA.showConfirm(text, (ok) => resolve(ok));
    else resolve(window.confirm(text));
  });
}

// ---------------------------------------------------------------- Orders
const NEXT = {
  new: ['accepted', 'canceled'],
  accepted: ['cooking', 'go', 'canceled'],
  cooking: ['go', 'canceled'],
  delivering: ['done'],
  ready: ['done'],
};

function WeighSheet({ order, at, onClose, onSaved }) {
  const [vals, setVals] = useState({});
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    if (order) setVals(Object.fromEntries(order.items.map((it) => [it.id, String(it.unit === 'g100' ? it.grams || it.qty * 100 : it.qty)])));
  }, [order]);
  if (!order) return <Sheet open={false} onClose={onClose} />;
  const lines = order.items.map((it) => {
    const v = Number(vals[it.id]) || 0;
    const sum = it.unit === 'g100' ? Math.round((it.price * v) / 100) : it.price * v;
    return { it, v, sum };
  });
  const total = lines.reduce((s, l) => s + l.sum, 0) + (order.deliveryFee || 0);
  const diff = order.paidTotal != null ? total - order.paidTotal : 0;
  const save = async () => {
    setSaving(true);
    try {
      const items = lines.map(({ it, v }) => (it.unit === 'g100' ? { id: it.id, grams: v } : { id: it.id, qty: v }));
      const r = await api.admin('adjustOrder', { id: order.id, items });
      haptic.success();
      onSaved(r.order);
      onClose();
    } catch {
      haptic.error();
    } finally {
      setSaving(false);
    }
  };
  return (
    <Sheet open onClose={onClose} className="sheet--small">
      <h3 className="sheet__title">
        {at('weighTitle')} · №{order.id}
      </h3>
      <p className="muted" style={{ marginTop: -8 }}>{at('weighHint')}</p>
      {lines.map(({ it, sum }) => (
        <div key={it.id} className="weigh-row">
          <div>
            <b>{it.name}</b>
            <small>
              {at('ordered')}: {qtyText(it.unit, it.qty)} · {rub(it.price)}
              {it.unit === 'g100' ? '/100 г' : ''}
            </small>
          </div>
          <label className="price-input price-input--wide">
            <input inputMode="numeric" value={vals[it.id] ?? ''} onChange={(e) => setVals({ ...vals, [it.id]: e.target.value.replace(/\D/g, '') })} />
            <span>{it.unit === 'g100' ? at('grams') : 'шт'}</span>
          </label>
          <span className="weigh-row__sum">{rub(sum)}</span>
        </div>
      ))}
      <div className="summary">
        <div className="summary__row summary__row--total">
          <span>Итого</span>
          <span>{rub(total)}</span>
        </div>
        {diff !== 0 && (
          <div className="summary__row">
            <span>{diff > 0 ? at('extraPay') : at('refund')}</span>
            <span>{rub(Math.abs(diff))}</span>
          </div>
        )}
      </div>
      <div className="editor__actions" style={{ marginTop: 14 }}>
        <button className="btn btn--primary btn--grow" onClick={save} disabled={saving}>
          {saving ? <Spinner size={18} /> : at('save')}
        </button>
      </div>
    </Sheet>
  );
}

// Today's report (or the last business day's) as the bot sends it to admins.
function ReportSheet({ at, open, onClose }) {
  const [text, setText] = useState(null);
  useEffect(() => {
    if (!open) return;
    setText(null);
    api.admin('report').then((r) => setText(r.text)).catch(() => setText(at('reportError')));
  }, [open, at]);
  // The text is built on the server with every customer value HTML-escaped; only <b>/<i> tags remain.
  return (
    <Sheet open={open} onClose={onClose}>
      <div className="report-sheet">
        {text == null ? (
          <div className="center-pad">
            <Spinner />
          </div>
        ) : (
          <div className="report-text" dangerouslySetInnerHTML={{ __html: text }} />
        )}
        <p className="muted" style={{ fontSize: 12.5, marginTop: 14 }}>{at('reportHint')}</p>
      </div>
    </Sheet>
  );
}

function OrdersTab({ at, isAdmin }) {
  const [reportOpen, setReportOpen] = useState(false);
  const { lang } = useApp();
  const [orders, setOrders] = useState(null);
  const [filter, setFilter] = useState('active');
  const [busy, setBusy] = useState(null);
  const [weighing, setWeighing] = useState(null);
  const replace = (o) => setOrders((list) => list.map((x) => (x.id === o.id ? o : x)));
  const togglePaid = async (o) => {
    haptic.select();
    try {
      const r = await api.admin('markPaid', { id: o.id, paid: o.paidTotal == null });
      replace(r.order);
    } catch {
      haptic.error();
    }
  };

  const load = useCallback(() => api.admin('orders', { limit: 80 }).then((r) => setOrders(r.orders)).catch(() => {}), []);
  useEffect(() => {
    load();
    const tm = setInterval(load, 12000);
    return () => clearInterval(tm);
  }, [load]);

  const change = async (o, status) => {
    if (status === 'canceled' && !(await confirmBox(at('confirmCancel', { n: o.id })))) return;
    setBusy(o.id);
    try {
      const r = await api.admin('orderStatus', { id: o.id, status });
      haptic.success();
      replace(r.order);
    } catch {
      haptic.error();
    } finally {
      setBusy(null);
    }
  };

  const list = (orders || []).filter((o) => filter === 'all' || !['done', 'canceled'].includes(o.status));
  const label = { accepted: 'toAccepted', cooking: 'toCooking', delivering: 'toDelivering', ready: 'toReady', done: 'toDone', canceled: 'toCanceled' };

  return (
    <div className="admin-orders">
      {isAdmin && (
        <button type="button" className="btn btn--ghost btn--sm report-btn" onClick={() => setReportOpen(true)}>
          📊 {at('reportBtn')}
        </button>
      )}
      <ReportSheet at={at} open={reportOpen} onClose={() => setReportOpen(false)} />
      <Segmented
        value={filter}
        onChange={setFilter}
        options={[
          { value: 'active', label: at('active') },
          { value: 'all', label: at('all') },
        ]}
      />
      {!orders && (
        <div className="center-pad">
          <Spinner />
        </div>
      )}
      {orders && !list.length && <div className="empty-small">{at('noOrders')}</div>}
      {list.map((o) => (
        <article key={o.id} className={'order-card order-card--admin status-' + o.status}>
          <header>
            <div>
              <b>№{o.id}</b>
              <small>{fmtDate(o.createdAt, lang)}</small>
            </div>
            <StatusPill status={o.status} />
          </header>
          <div className="order-card__who">
            <div>
              <b>{o.customer.name}</b>
              <a href={'tel:' + o.customer.phone.replace(/[^\d+]/g, '')}>{o.customer.phone}</a>
            </div>
            <span className="tag">
              {o.type === 'delivery' ? <Icon.truck size={15} /> : <Icon.bag size={15} />}
              {o.payment === 'sbp' ? 'СБП' : at('payCash')}
            </span>
          </div>
          {o.type === 'delivery' && (
            <div className="order-card__addr">
              <Icon.pin size={16} />
              <span>
                {o.address}
                {o.distanceKm != null && (
                  <small className={o.deliveryRadiusKm && o.distanceKm > o.deliveryRadiusKm ? 'dist-far' : ''}>
                    {' · '}
                    {o.distanceSource === 'address' ? '~' : ''}
                    {o.distanceKm.toFixed(1)} км{o.deliveryRadiusKm && o.distanceKm > o.deliveryRadiusKm ? ` ⚠️ > ${o.deliveryRadiusKm} км` : ''}
                  </small>
                )}
              </span>
              {o.location && (
                <a className="chip-btn" href={`https://yandex.ru/maps/?pt=${o.location.lng},${o.location.lat}&z=17&l=map`} target="_blank" rel="noreferrer">
                  {at('map')}
                </a>
              )}
            </div>
          )}
          <ul>
            {o.items.map((it) => (
              <li key={it.id}>
                <span>{it.name}</span>
                <span className="muted">
                  {qtyText(it.unit, it.qty, it.grams)} · {rub(it.sum)}
                </span>
              </li>
            ))}
          </ul>
          {o.comment && <p className="order-card__comment">💬 {o.comment}</p>}
          <footer>
            <span className="muted">{o.deliveryFee ? `+ ${rub(o.deliveryFee)}` : ''}</span>
            <b>{rub(o.total)}</b>
          </footer>
          {o.paidTotal != null && o.paidTotal !== o.total && (
            <p className="note note--warn" style={{ margin: '8px 0 0' }}>
              {o.total > o.paidTotal ? at('extraPay') : at('refund')}: {rub(Math.abs(o.total - o.paidTotal))}
            </p>
          )}
          {!['done', 'canceled'].includes(o.status) && (
            <div className="order-card__tools">
              <button className={'chip-btn' + (o.needsWeigh && !o.weighed ? ' chip-btn--alert' : '')} onClick={() => setWeighing(o)}>
                ⚖️ {o.needsWeigh && !o.weighed ? at('weighPending') : at('weigh')}
              </button>
              <button className={'chip-btn' + (o.paidTotal != null ? ' chip-btn--ok' : '')} onClick={() => togglePaid(o)}>
                {o.paidTotal != null ? '✓ ' + at('paid') : at('notPaid')}
              </button>
            </div>
          )}
          {NEXT[o.status] && (
            <div className="order-card__actions">
              {NEXT[o.status].map((st) => {
                const status = st === 'go' ? (o.type === 'delivery' ? 'delivering' : 'ready') : st;
                return (
                  <button
                    key={st}
                    disabled={busy === o.id}
                    className={'btn btn--sm ' + (status === 'canceled' ? 'btn--ghost btn--danger' : 'btn--primary')}
                    onClick={() => change(o, status)}
                  >
                    {at(label[status])}
                  </button>
                );
              })}
            </div>
          )}
        </article>
      ))}
      <WeighSheet order={weighing} at={at} onClose={() => setWeighing(null)} onSaved={replace} />
    </div>
  );
}

// ---------------------------------------------------------------- Video picker
function VideoPicker({ value, onChange, at }) {
  const ref = useRef(null);
  const [pct, setPct] = useState(null);
  const [err, setErr] = useState('');
  const pick = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setErr('');
    setPct(0);
    try {
      const url = await uploadMedia(file, setPct);
      onChange(url);
      haptic.success();
    } catch {
      haptic.error();
      setErr(at('videoFail'));
    } finally {
      setPct(null);
    }
  };
  return (
    <div className="video-picker">
      {value && <video className="media-preview" src={value} muted loop autoPlay playsInline />}
      <input ref={ref} type="file" accept="video/*" hidden onChange={pick} />
      <div className="editor__photo-actions" style={{ marginTop: 0 }}>
        <button type="button" className="btn btn--ghost btn--sm" onClick={() => ref.current?.click()} disabled={pct != null}>
          {pct != null ? <Spinner size={16} /> : <Icon.video size={16} />} {pct != null ? `${pct}%` : at('uploadVideo')}
        </button>
        {value && pct == null && (
          <button type="button" className="btn btn--ghost btn--sm" onClick={() => onChange(null)}>
            {at('removeVideo')}
          </button>
        )}
      </div>
      {pct != null && (
        <div className="upload-progress">
          <span style={{ width: pct + '%' }} />
        </div>
      )}
      {err && <p className="note note--warn">{err}</p>}
    </div>
  );
}

// ---------------------------------------------------------------- Menu
async function compressImage(file) {
  const bmp = await createImageBitmap(file).catch(() => null);
  let w, h, draw;
  if (bmp) {
    w = bmp.width;
    h = bmp.height;
    draw = (ctx, W, H) => ctx.drawImage(bmp, 0, 0, W, H);
  } else {
    const url = URL.createObjectURL(file);
    const img = await new Promise((res, rej) => {
      const i = new Image();
      i.onload = () => res(i);
      i.onerror = rej;
      i.src = url;
    });
    w = img.naturalWidth;
    h = img.naturalHeight;
    draw = (ctx, W, H) => ctx.drawImage(img, 0, 0, W, H);
  }
  const max = 1200;
  const k = Math.min(1, max / Math.max(w, h));
  const W = Math.round(w * k);
  const H = Math.round(h * k);
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  draw(c.getContext('2d'), W, H);
  return c.toDataURL('image/jpeg', 0.84);
}

const EMPTY_ITEM = (cat) => ({
  id: null,
  cat,
  name: { ru: '', uz: '', en: '' },
  desc: { ru: '', uz: '', en: '' },
  price: '',
  unit: 'portion',
  weight: '',
  available: true,
  popular: false,
  preorder: false,
  image: null,
  video: null,
});

function ItemEditor({ item, menu, at, onClose, onSaved }) {
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [err, setErr] = useState('');
  const fileRef = useRef(null);
  useEffect(() => {
    if (item) {
      setForm({ ...EMPTY_ITEM(item.cat), ...structuredClone(item), desc: { ru: '', uz: '', en: '', ...(item.desc || {}) } });
      setErr('');
    }
  }, [item]);
  const f = form;
  const set = (k, v) => setForm((x) => ({ ...x, [k]: v }));
  const setL = (k, l, v) => setForm((x) => ({ ...x, [k]: { ...x[k], [l]: v } }));

  const upload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploading(true);
    try {
      const dataUrl = await compressImage(file);
      const r = await api.admin('uploadImage', { dataUrl });
      set('image', r.image);
    } catch {
      setErr(at('errorSave'));
    } finally {
      setUploading(false);
    }
  };

  const save = async () => {
    if (!f.name.ru.trim() && !f.name.uz.trim() && !f.name.en.trim()) return setErr(at('nameRu'));
    setSaving(true);
    try {
      const r = await api.admin('saveItem', { item: { ...f, price: Number(f.price) || 0 } });
      haptic.success();
      onSaved(r.menu);
      onClose();
    } catch (e) {
      setErr(at('errorSave') + ': ' + e.message);
    } finally {
      setSaving(false);
    }
  };
  const remove = async () => {
    if (!(await confirmBox(at('confirmDelete', { n: f.name.ru || f.name.uz })))) return;
    const r = await api.admin('deleteItem', { id: f.id });
    onSaved(r.menu);
    onClose();
  };

  const cat = f && menu.categories.find((c) => c.id === f.cat);
  return (
    <Sheet open={Boolean(item)} onClose={onClose} className="sheet--editor">
      {f && (
        <div className="editor">
          <h3 className="sheet__title">{f.id ? at('editItem') : at('newItem')}</h3>
          <div className="editor__photo">
            <DishImage item={f} catIcon={cat?.icon} className="dish-img--editor" />
            <div className="editor__photo-actions">
              <input ref={fileRef} type="file" accept="image/*" hidden onChange={upload} />
              <button className="btn btn--ghost btn--sm" onClick={() => fileRef.current?.click()} disabled={uploading}>
                {uploading ? <Spinner size={16} /> : <Icon.image size={16} />} {at('uploadPhoto')}
              </button>
              {f.image && (
                <button className="btn btn--ghost btn--sm" onClick={() => set('image', null)}>
                  {at('removePhoto')}
                </button>
              )}
            </div>
          </div>
          <div className="editor__photo">
            <VideoPicker value={f.video} onChange={(v) => set('video', v)} at={at} />
          </div>
          <Field label={at('nameRu')}>
            <input value={f.name.ru} onChange={(e) => setL('name', 'ru', e.target.value)} />
          </Field>
          <Field label={at('nameUz')}>
            <input value={f.name.uz} onChange={(e) => setL('name', 'uz', e.target.value)} />
          </Field>
          <Field label={at('nameEn')}>
            <input value={f.name.en} onChange={(e) => setL('name', 'en', e.target.value)} />
          </Field>
          <div className="row2">
            <Field label={at('price')}>
              <input inputMode="numeric" value={f.price} onChange={(e) => set('price', e.target.value.replace(/\D/g, ''))} />
            </Field>
            <Field label={at('category')}>
              <select value={f.cat} onChange={(e) => set('cat', e.target.value)}>
                {menu.categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name.ru}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <div className="row2">
            <Field label={at('unit')}>
              <select value={f.unit} onChange={(e) => set('unit', e.target.value)}>
                {['portion', 'g100', 'pc', 'l', 'order'].map((u) => (
                  <option key={u} value={u}>
                    {at('unit_' + u)}
                  </option>
                ))}
              </select>
            </Field>
            <Field label={at('weight')}>
              <input value={f.weight} onChange={(e) => set('weight', e.target.value)} placeholder="300 г" />
            </Field>
          </div>
          <div className="toggles">
            <label className="toggle-row">
              <span>{at('available')}</span>
              <Switch checked={f.available} onChange={(v) => set('available', v)} />
            </label>
            <label className="toggle-row">
              <span>{at('popular')}</span>
              <Switch checked={f.popular} onChange={(v) => set('popular', v)} />
            </label>
            <label className="toggle-row">
              <span>{at('preorder')}</span>
              <Switch checked={f.preorder} onChange={(v) => set('preorder', v)} />
            </label>
          </div>
          <Field label={at('descRu')}>
            <textarea rows={2} value={f.desc.ru} onChange={(e) => setL('desc', 'ru', e.target.value)} />
          </Field>
          <Field label={at('descUz')}>
            <textarea rows={2} value={f.desc.uz} onChange={(e) => setL('desc', 'uz', e.target.value)} />
          </Field>
          <Field label={at('descEn')}>
            <textarea rows={2} value={f.desc.en} onChange={(e) => setL('desc', 'en', e.target.value)} />
          </Field>
          {err && <p className="note note--warn">{err}</p>}
          <div className="editor__actions">
            {f.id && (
              <button className="btn btn--ghost btn--danger" onClick={remove}>
                <Icon.trash size={18} />
              </button>
            )}
            <button className="btn btn--primary btn--grow" onClick={save} disabled={saving || uploading}>
              {saving ? <Spinner size={18} /> : at('save')}
            </button>
          </div>
        </div>
      )}
    </Sheet>
  );
}

function CategoryEditor({ cat, at, onClose, onSaved }) {
  const [name, setName] = useState({ ru: '', uz: '', en: '' });
  const [err, setErr] = useState('');
  useEffect(() => {
    if (cat) {
      setName({ ru: '', uz: '', en: '', ...(cat.name || {}) });
      setErr('');
    }
  }, [cat]);
  const save = async () => {
    try {
      const r = await api.admin('saveCategory', { category: { ...cat, name } });
      onSaved(r.menu);
      onClose();
    } catch (e) {
      setErr(at('errorSave'));
    }
  };
  const del = async () => {
    if (!(await confirmBox(at('confirmDelete', { n: name.ru })))) return;
    try {
      const r = await api.admin('deleteCategory', { id: cat.id });
      onSaved(r.menu);
      onClose();
    } catch (e) {
      setErr(/not_empty/.test(e.message) ? at('categoryNotEmpty') : at('errorSave'));
    }
  };
  return (
    <Sheet open={Boolean(cat)} onClose={onClose} className="sheet--small">
      <h3 className="sheet__title">{at('editCategory')}</h3>
      <Field label={at('nameRu')}>
        <input value={name.ru} onChange={(e) => setName({ ...name, ru: e.target.value })} />
      </Field>
      <Field label={at('nameUz')}>
        <input value={name.uz} onChange={(e) => setName({ ...name, uz: e.target.value })} />
      </Field>
      <Field label={at('nameEn')}>
        <input value={name.en} onChange={(e) => setName({ ...name, en: e.target.value })} />
      </Field>
      {err && <p className="note note--warn">{err}</p>}
      <div className="editor__actions">
        {cat?.id && (
          <button className="btn btn--ghost btn--danger" onClick={del}>
            <Icon.trash size={18} />
          </button>
        )}
        <button className="btn btn--primary btn--grow" onClick={save}>
          {at('save')}
        </button>
      </div>
    </Sheet>
  );
}

function PriceInput({ item, onSave }) {
  const [v, setV] = useState(String(item.price));
  useEffect(() => setV(String(item.price)), [item.price]);
  const commit = () => {
    const n = Number(v);
    if (Number.isFinite(n) && n !== item.price) onSave(n);
    else setV(String(item.price));
  };
  return (
    <label className="price-input" onClick={(e) => e.stopPropagation()}>
      <input
        inputMode="numeric"
        value={v}
        onChange={(e) => setV(e.target.value.replace(/\D/g, ''))}
        onBlur={commit}
        onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
      />
      <span>₽</span>
    </label>
  );
}

/** Price per km of delivery: admin and cashier can change it (Menu tab). */
function PerKmCard({ at, settings, setSettings }) {
  const { showToast } = useApp();
  const [v, setV] = useState(String(settings?.deliveryPerKm || ''));
  const [busy, setBusy] = useState(false);
  const cur = Number(settings?.deliveryPerKm) || 0;
  const save = async () => {
    setBusy(true);
    try {
      const r = await api.admin('setDeliveryPerKm', { value: Number(v.replace(/\D/g, '')) || 0 });
      setSettings(r.settings);
      setV(String(r.settings.deliveryPerKm || ''));
      haptic.success();
      showToast(at('saved'));
    } catch {
      showToast(at('errorSave'));
    } finally {
      setBusy(false);
    }
  };
  return (
    <section className="card-section perkm">
      <h3>{at('perKmTitle')}</h3>
      <div className="input-row">
        <input inputMode="numeric" placeholder="50" value={v} onChange={(e) => setV(e.target.value.replace(/[^\d]/g, ''))} />
        <span className="muted">₽ / 1 км</span>
        <button className="btn btn--primary" disabled={busy || (Number(v) || 0) === cur} onClick={save}>
          {busy ? <Spinner size={16} /> : at('save')}
        </button>
      </div>
      <p className="muted" style={{ fontSize: 12.5, marginTop: 8 }}>
        {cur > 0 ? at('perKmOn', { p: cur, ex: cur * 3, flat: settings.deliveryFee || 0 }) : at('perKmOff', { flat: settings.deliveryFee || 0 })}
      </p>
    </section>
  );
}

function MenuTab({ at, menu, setMenu, settings, setSettings }) {
  const { lang, showToast, t } = useApp();
  const [editing, setEditing] = useState(null);
  const [editCat, setEditCat] = useState(null);

  const patch = async (id, p) => {
    setMenu((m) => ({ ...m, items: m.items.map((i) => (i.id === id ? { ...i, ...p } : i)) }));
    try {
      const r = await api.admin('patchItem', { id, ...p });
      setMenu(r.menu);
      showToast(at('saved'));
    } catch {
      showToast(at('errorSave'));
    }
  };
  const move = async (action, id, dir) => {
    haptic.select();
    const r = await api.admin(action, { id, dir });
    setMenu(r.menu);
  };

  return (
    <div className="admin-menu">
      {settings && <PerKmCard at={at} settings={settings} setSettings={setSettings} />}
      {menu.categories.map((c, ci) => {
        const items = menu.items.filter((i) => i.cat === c.id).sort((a, b) => (a.order || 0) - (b.order || 0));
        return (
          <section key={c.id} className="admin-cat">
            <header>
              <h3>{pick(c.name, lang)}</h3>
              <div className="admin-cat__tools">
                <button className="icon-btn icon-btn--sm" disabled={ci === 0} onClick={() => move('moveCategory', c.id, 'up')}>
                  <Icon.up size={16} />
                </button>
                <button className="icon-btn icon-btn--sm" disabled={ci === menu.categories.length - 1} onClick={() => move('moveCategory', c.id, 'down')}>
                  <Icon.down size={16} />
                </button>
                <button className="icon-btn icon-btn--sm" onClick={() => setEditCat(c)}>
                  <Icon.edit size={16} />
                </button>
              </div>
            </header>
            {items.map((it, ii) => (
              <div key={it.id} className={'admin-item' + (it.available ? '' : ' is-off')} onClick={() => setEditing(it)}>
                <DishImage item={it} catIcon={c.icon} className="dish-img--mini" />
                <div className="admin-item__name">
                  <span>{pick(it.name, lang)}</span>
                  <small>{unitLabel(it, t)}</small>
                </div>
                <div className="admin-item__order" onClick={(e) => e.stopPropagation()}>
                  <button disabled={ii === 0} onClick={() => move('moveItem', it.id, 'up')}>
                    <Icon.up size={14} />
                  </button>
                  <button disabled={ii === items.length - 1} onClick={() => move('moveItem', it.id, 'down')}>
                    <Icon.down size={14} />
                  </button>
                </div>
                <PriceInput item={it} onSave={(price) => patch(it.id, { price })} />
                <Switch checked={it.available} onChange={(v) => patch(it.id, { available: v })} />
              </div>
            ))}
            <button className="add-row" onClick={() => setEditing(EMPTY_ITEM(c.id))}>
              <Icon.plus size={18} /> {at('addItem')}
            </button>
          </section>
        );
      })}
      <button className="btn btn--ghost btn--block" onClick={() => setEditCat({ id: null, name: { ru: '', uz: '', en: '' } })}>
        <Icon.plus size={18} /> {at('addCategory')}
      </button>
      <ItemEditor item={editing} menu={menu} at={at} onClose={() => setEditing(null)} onSaved={setMenu} />
      <CategoryEditor cat={editCat} at={at} onClose={() => setEditCat(null)} onSaved={setMenu} />
    </div>
  );
}

// ---------------------------------------------------------------- Settings
const TZ = [
  ['Europe/Kaliningrad', 'Калининград (UTC+2)'],
  ['Europe/Moscow', 'Москва (UTC+3)'],
  ['Europe/Samara', 'Самара (UTC+4)'],
  ['Asia/Yekaterinburg', 'Екатеринбург (UTC+5)'],
  ['Asia/Omsk', 'Омск (UTC+6)'],
  ['Asia/Novosibirsk', 'Новосибирск (UTC+7)'],
  ['Asia/Krasnoyarsk', 'Красноярск (UTC+7)'],
  ['Asia/Irkutsk', 'Иркутск (UTC+8)'],
  ['Asia/Yakutsk', 'Якутск (UTC+9)'],
  ['Asia/Vladivostok', 'Владивосток (UTC+10)'],
  ['Asia/Tashkent', 'Ташкент (UTC+5)'],
];

function SettingsTab({ at, settings, setSettings }) {
  const { showToast, setData } = useApp();
  const [f, setF] = useState(settings);
  const [saving, setSaving] = useState(false);
  const [locBusy, setLocBusy] = useState(false);
  useEffect(() => setF(settings), [settings]);
  const set = (k, v) => setF((x) => ({ ...x, [k]: v }));
  const num = (k) => (e) => set(k, e.target.value.replace(/[^\d.]/g, ''));

  const save = async () => {
    setSaving(true);
    try {
      const r = await api.admin('saveSettings', { settings: f });
      setSettings(r.settings);
      setData((d) => (d ? { ...d, settings: { ...d.settings, ...r.settings } } : d));
      haptic.success();
      showToast(at('saved'));
    } catch {
      haptic.error();
      showToast(at('errorSave'));
    } finally {
      setSaving(false);
    }
  };
  const here = async () => {
    setLocBusy(true);
    const loc = await getLocation();
    setLocBusy(false);
    if (loc) setF((x) => ({ ...x, cafeLat: +loc.lat.toFixed(6), cafeLng: +loc.lng.toFixed(6) }));
  };

  const Toggle = ({ k, label }) => (
    <label className="toggle-row">
      <span>{label}</span>
      <Switch checked={Boolean(f[k])} onChange={(v) => set(k, v)} />
    </label>
  );

  return (
    <div className="admin-settings page--with-bar">
      <section className="card-section">
        <h3>{at('heroVideo')}</h3>
        <p className="muted" style={{ margin: '0 0 10px', fontSize: 13 }}>{at('heroVideoHint')}</p>
        <VideoPicker value={f.heroVideo || null} onChange={(v) => set('heroVideo', v || '')} at={at} />
        <div style={{ height: 10 }} />
      </section>

      <section className="card-section">
        <h3>{at('sOrders')}</h3>
        <Toggle k="acceptOrders" label={at('acceptOrders')} />
        <Toggle k="requirePhone" label={at('requirePhone')} />
        <p className="muted" style={{ margin: '-4px 0 10px', fontSize: 12.5 }}>{at('requirePhoneHint')}</p>
        <Toggle k="webOrders" label={at('webOrders')} />
        <p className="muted" style={{ margin: '-4px 0 10px', fontSize: 12.5 }}>{at('webOrdersHint')}</p>
        <Toggle k="dailyReport" label={at('dailyReport')} />
        <p className="muted" style={{ margin: '-4px 0 10px', fontSize: 12.5 }}>{at('dailyReportHint')}</p>
        <div className="row2">
          <Field label={`${at('workHours')}: ${at('from')}`}>
            <input type="time" value={f.workFrom} onChange={(e) => set('workFrom', e.target.value)} />
          </Field>
          <Field label={at('to')}>
            <input type="time" value={f.workTo} onChange={(e) => set('workTo', e.target.value)} />
          </Field>
        </div>
        <Field label={at('timezone')}>
          <select value={f.timezone} onChange={(e) => set('timezone', e.target.value)}>
            {TZ.map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </select>
        </Field>
        <Field label={at('minOrder')}>
          <input inputMode="numeric" value={f.minOrder} onChange={num('minOrder')} />
        </Field>
      </section>

      <section className="card-section">
        <h3>{at('sDelivery')}</h3>
        <Toggle k="delivery" label={at('deliveryOn')} />
        <div className="row2">
          <Field label={at('deliveryFee')}>
            <input inputMode="numeric" value={f.deliveryFee} onChange={num('deliveryFee')} />
          </Field>
          <Field label={at('radius')}>
            <input inputMode="decimal" value={f.deliveryRadiusKm} onChange={num('deliveryRadiusKm')} />
          </Field>
        </div>
        <div className="row2">
          <Field label={at('freeFrom', { r: f.deliveryRadiusKm || 0 })}>
            <input inputMode="numeric" value={f.freeDeliveryFrom} onChange={num('freeDeliveryFrom')} />
          </Field>
          <Field label={at('freeFarFrom', { r: f.deliveryRadiusKm || 0 })}>
            <input inputMode="numeric" value={f.freeDeliveryFarFrom} onChange={num('freeDeliveryFarFrom')} />
          </Field>
        </div>
        <p className="muted" style={{ margin: '-4px 0 10px', fontSize: 12.5 }}>{at('perKmWhere')}</p>
        <Toggle k="pickup" label={at('pickupOn')} />
      </section>

      <section className="card-section">
        <h3>{at('sCafe')}</h3>
        <Field label={at('cafeAddress')}>
          <input value={f.cafeAddress} onChange={(e) => set('cafeAddress', e.target.value)} />
        </Field>
        <Field label={at('cafePhone')}>
          <input value={f.cafePhone} onChange={(e) => set('cafePhone', e.target.value)} inputMode="tel" />
        </Field>
        <Field label={at('cafeLocation')} hint={f.cafeLat != null && f.cafeLng != null ? `${at('locationSaved')}: ${f.cafeLat}, ${f.cafeLng}` : at('locationNone')}>
          <div className="row2">
            <input inputMode="decimal" placeholder="55.751244" value={f.cafeLat ?? ''} onChange={(e) => set('cafeLat', e.target.value)} />
            <input inputMode="decimal" placeholder="37.618423" value={f.cafeLng ?? ''} onChange={(e) => set('cafeLng', e.target.value)} />
          </div>
        </Field>
        <button className="loc-btn" onClick={here} disabled={locBusy}>
          {locBusy ? <Spinner size={18} /> : <Icon.pin size={18} />} <span>{at('useMyLocation')}</span>
        </button>
      </section>

      <section className="card-section">
        <h3>{at('sLinks')}</h3>
        <p className="muted" style={{ margin: '0 0 10px', fontSize: 13 }}>{at('linksHint')}</p>
        {[
          ['linkInstagram', 'Instagram', 'https://instagram.com/…'],
          ['linkVk', 'VK', 'https://vk.com/…'],
          ['linkMax', 'MAX', 'https://max.ru/…'],
          ['linkTelegram', 'Telegram', 'https://t.me/…'],
          ['linkWhatsapp', 'WhatsApp', '+7 900 000-00-00'],
        ].map(([k, label, ph]) => (
          <Field key={k} label={label}>
            <input value={f[k] || ''} onChange={(e) => set(k, e.target.value)} placeholder={ph} autoCapitalize="off" autoCorrect="off" />
          </Field>
        ))}
        <a className="loc-btn" href="/links" target="_blank" rel="noopener" style={{ textDecoration: 'none' }}>
          <span>{at('openLinks')} ↗</span>
        </a>
      </section>

      <section className="card-section">
        <h3>{at('sPayment')}</h3>
        <Toggle k="payCash" label={at('payCash')} />
        <Toggle k="paySbp" label={at('paySbp')} />
        <Field label={at('sbpPhone')}>
          <input value={f.sbpPhone} onChange={(e) => set('sbpPhone', e.target.value)} inputMode="tel" />
        </Field>
        <div className="row2">
          <Field label={at('sbpBank')}>
            <input value={f.sbpBank} onChange={(e) => set('sbpBank', e.target.value)} placeholder="Сбербанк" />
          </Field>
          <Field label={at('sbpName')}>
            <input value={f.sbpName} onChange={(e) => set('sbpName', e.target.value)} placeholder="Иван И." />
          </Field>
        </div>
        <Field label={at('sbpLink')} hint={at('sbpLinkHint')}>
          <input value={f.sbpLink || ''} onChange={(e) => set('sbpLink', e.target.value)} placeholder="https://qr.nspk.ru/…" inputMode="url" autoCapitalize="off" autoCorrect="off" />
        </Field>
      </section>

      <div className="bottom-bar">
        <button className="btn btn--primary btn--block btn--lg" onClick={save} disabled={saving}>
          {saving ? <Spinner size={18} /> : at('save')}
        </button>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- Staff
function Code({ text }) {
  const [ok, setOk] = useState(false);
  return (
    <button
      className="code"
      onClick={async () => {
        if (await copyText(text)) {
          haptic.success();
          setOk(true);
          setTimeout(() => setOk(false), 1500);
        }
      }}
    >
      <code>{text}</code>
      {ok ? <Icon.check size={16} /> : <span className="code__copy">⧉</span>}
    </button>
  );
}

// Admin-only: change the admin and cashier login codes (bot commands and website login).
function CodesEditor({ at, codes, onSaved }) {
  const [f, setF] = useState({ admin: codes.admin, cashier: codes.cashier });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);
  const changed = f.admin !== codes.admin || f.cashier !== codes.cashier;
  const save = async () => {
    setBusy(true);
    setMsg(null);
    try {
      const r = await api.admin('setCodes', { admin: f.admin.trim(), cashier: f.cashier.trim() });
      if (r.session) setSession(r.session);
      onSaved(r.codes);
      setF({ admin: r.codes.admin, cashier: r.codes.cashier });
      setMsg({ ok: true, text: at('codesSaved') });
    } catch (e) {
      setMsg({ ok: false, text: at(e.code === 'same_code' ? 'codesSame' : 'codesBad') });
    } finally {
      setBusy(false);
    }
  };
  return (
    <section className="card-section">
      <h3>{at('codesTitle')}</h3>
      <p className="muted" style={{ margin: '0 0 10px', fontSize: 13 }}>{at('codesHint')}</p>
      <Field label={at('codeAdmin')}>
        <input value={f.admin} onChange={(e) => setF({ ...f, admin: e.target.value })} autoCapitalize="off" autoCorrect="off" spellCheck={false} />
      </Field>
      <Field label={at('codeCashier')}>
        <input value={f.cashier} onChange={(e) => setF({ ...f, cashier: e.target.value })} autoCapitalize="off" autoCorrect="off" spellCheck={false} />
      </Field>
      {msg && <p style={{ margin: '0 0 10px', fontSize: 13, color: msg.ok ? 'var(--green)' : 'var(--danger)' }}>{msg.text}</p>}
      <button className="btn btn--primary btn--grow" onClick={save} disabled={busy || !changed}>
        {busy ? <Spinner size={18} /> : at('save')}
      </button>
    </section>
  );
}

function StaffTab({ at, staff, setStaff, codes: codes0, me, notify, setNotify, staffLang, setStaffLang }) {
  const [codes, setCodes] = useState(codes0);
  const remove = async (x) => {
    if (!(await confirmBox(at('confirmDelete', { n: x.name })))) return;
    const r = await api.admin('removeStaff', { id: x.id });
    setStaff(r.staff);
  };
  const List = ({ title, list }) => (
    <section className="card-section">
      <h3>{title}</h3>
      {!list.length && <p className="muted">{at('none')}</p>}
      {list.map((x) => (
        <div key={x.id} className="staff-row">
          <span className="staff-row__avatar">
            <Icon.user size={18} />
          </span>
          <div>
            <b>{x.name}</b>
            <small>
              {x.username ? '@' + x.username : x.id} · {x.lang === 'uz' ? "O'zbekcha" : 'Русский'}
            </small>
          </div>
          {x.id === me ? (
            <span className="muted">({at('you')})</span>
          ) : (
            <button className="icon-btn icon-btn--sm" onClick={() => remove(x)} aria-label={at('remove')}>
              <Icon.trash size={16} />
            </button>
          )}
        </div>
      ))}
    </section>
  );
  return (
    <div className="admin-staff">
      <section className="card-section">
        <label className="toggle-row">
          <span>{at('myNotify')}</span>
          <Switch
            checked={notify}
            onChange={async () => {
              const r = await api.admin('toggleNotify');
              if (r.staff) setStaff(r.staff);
              setNotify(r.notify);
            }}
          />
        </label>
        {!!me && (
        <div className="toggle-row">
          <span>{at('staffLang')}</span>
          <Segmented
            value={staffLang || 'ru'}
            onChange={async (lang) => {
              const r = await api.admin('setStaffLang', { lang });
              if (r.staff) setStaff(r.staff);
              setStaffLang(r.lang);
            }}
            options={[
              { value: 'ru', label: 'RU' },
              { value: 'uz', label: 'UZ' },
            ]}
          />
        </div>
        )}
        <p className="muted small">{at('staffLangHint')}</p>
      </section>
      <List title={at('admins')} list={staff.admins} />
      <List title={at('cashiers')} list={staff.cashiers} />
      <List title={at('groups')} list={staff.groups} />
      {codes && <CodesEditor at={at} codes={codes} onSaved={setCodes} />}
      {codes && (
        <section className="card-section howto">
          <h3>{at('howAddCashier')}</h3>
          <p className="muted">{at('howAddCashierText')}</p>
          <Code text={`/kassir ${codes.cashier}`} />
          <h3>{at('howAddAdmin')}</h3>
          <Code text={`/admin ${codes.admin}`} />
          <h3>{at('howAddGroup')}</h3>
          <p className="muted">{at('howAddGroupText')}</p>
          <Code text={`/orders ${codes.admin}`} />
        </section>
      )}
    </div>
  );
}

// ---------------------------------------------------------------- Page
export default function AdminPage() {
  const { lang, setData, setRole, reset } = useApp();
  const logout = () => {
    setSession('');
    setRole(null);
    reset('menu');
  };
  const at = useMemo(() => makeAT(lang), [lang]);
  const [d, setD] = useState(null);
  const [tab, setTab] = useState('orders');

  useEffect(() => {
    api.admin('load').then(setD).catch(() => setD({ error: true }));
  }, []);

  const setMenu = useCallback(
    (fnOrMenu) => {
      setD((x) => {
        const menu = typeof fnOrMenu === 'function' ? fnOrMenu(x.menu) : fnOrMenu;
        setData((dd) => (dd ? { ...dd, menu } : dd));
        return { ...x, menu };
      });
    },
    [setData]
  );

  if (!d)
    return (
      <div className="page">
        <PageHeader title={at('title')} />
        <div className="center-pad">
          <Spinner />
        </div>
      </div>
    );
  if (d.error)
    return (
      <div className="page">
        <PageHeader title={at('title')} />
        <p className="note note--warn note--center">403</p>
      </div>
    );

  const isAdmin = d.role === 'admin';
  const tabs = [
    { value: 'orders', label: at('orders') },
    { value: 'menu', label: at('menu') },
    ...(isAdmin
      ? [
          { value: 'settings', label: at('settings') },
          { value: 'staff', label: at('staff') },
        ]
      : []),
  ];

  return (
    <div className="page page--admin">
      <PageHeader
        title={at('title')}
        right={
          getSession() ? (
            <button className="role-tag" onClick={logout}>
              {isAdmin ? at('roleAdmin') : at('roleCashier')} · ⎋
            </button>
          ) : (
            <span className="role-tag">{isAdmin ? at('roleAdmin') : at('roleCashier')}</span>
          )
        }
      />
      <div className="admin-tabs">
        <Segmented value={tab} onChange={setTab} options={tabs} />
      </div>
      {tab === 'orders' && <OrdersTab at={at} isAdmin={isAdmin} />}
      {tab === 'menu' && (
        <MenuTab at={at} menu={d.menu} setMenu={setMenu} settings={d.settings} setSettings={(settings) => setD((x) => ({ ...x, settings }))} />
      )}
      {tab === 'settings' && isAdmin && <SettingsTab at={at} settings={d.settings} setSettings={(settings) => setD((x) => ({ ...x, settings }))} />}
      {tab === 'staff' && isAdmin && (
        <StaffTab
          at={at}
          staff={d.staff}
          setStaff={(staff) => setD((x) => ({ ...x, staff }))}
          codes={d.codes}
          me={d.me}
          notify={d.notify}
          setNotify={(notify) => setD((x) => ({ ...x, notify }))}
          staffLang={d.staffLang}
          setStaffLang={(staffLang) => setD((x) => ({ ...x, staffLang }))}
        />
      )}
    </div>
  );
}
