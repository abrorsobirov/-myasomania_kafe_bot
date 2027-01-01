// Website design sample (/site/?style=lux): premium restaurant layout (after the reference Abror sent),
// white + green by default, black + champagne with &tone=dark. Live menu from /api/menu, cart shared
// with the ordering app through localStorage "mm.cart" (same as the default site).
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { pick, rub, detectLang } from '../i18n.js';
import { Emblem } from '../components/Logo.jsx';
import { Icon } from '../components/Icons.jsx';
import { S } from './texts.js';
import { LX } from './luxTexts.js';

const BOT = 'https://t.me/myasomania_no1_bot';
const TONE = new URLSearchParams(window.location.search).get('tone') === 'dark' ? 'dark' : 'light';
const load = (k, d) => {
  try {
    return JSON.parse(localStorage.getItem(k)) ?? d;
  } catch {
    return d;
  }
};
const save = (k, v) => {
  try {
    localStorage.setItem(k, JSON.stringify(v));
  } catch {
    /* ignore */
  }
};
const imgSrc = (k) => (!k ? null : /^(https?:|\/)/.test(k) ? k : `/api/img?p=${encodeURIComponent(k)}`);

function TgIcon({ size = 18 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M21.9 4.3 18.7 19.5c-.2 1-.9 1.3-1.8.8l-4.9-3.6-2.4 2.3c-.3.3-.5.5-1 .5l.3-5 9.1-8.2c.4-.4-.1-.6-.6-.2L6.2 13.2l-4.8-1.5c-1-.3-1-1 .2-1.5L20.5 3c.9-.3 1.6.2 1.4 1.3Z" />
    </svg>
  );
}
const Arrow = ({ size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M5 12h14M13 6l6 6-6 6" />
  </svg>
);

function Brand() {
  return (
    <a href="#top" className="x-brand" aria-label="Мясомания №1">
      <Emblem size={40} />
      <span>
        <b>МЯСОМАНИЯ №1</b>
        <small>кафе-бистро</small>
      </span>
    </a>
  );
}

function Langs({ lang, setLang }) {
  return (
    <div className="x-lang">
      {['ru', 'uz', 'en'].map((l) => (
        <button key={l} className={l === lang ? 'is-on' : ''} onClick={() => setLang(l)}>
          {l.toUpperCase()}
        </button>
      ))}
    </div>
  );
}

export default function SiteLux() {
  const [lang, setLangState] = useState(() => load('mm.lang', null) || detectLang(navigator.language));
  const L = LX[lang] || LX.ru;
  const T = S[lang] || S.ru;
  const setLang = (l) => {
    setLangState(l);
    save('mm.lang', l);
    document.documentElement.lang = l;
  };
  const [data, setData] = useState(null);
  const [cart, setCart] = useState(() => load('mm.cart', {}));
  useEffect(() => save('mm.cart', cart), [cart]);
  useEffect(() => {
    document.documentElement.classList.add('x-root');
    fetch('/api/menu')
      .then((r) => r.json())
      .then(setData)
      .catch(() => setData({ error: true }));
    const sync = (e) => e.key === 'mm.cart' && setCart(load('mm.cart', {}));
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);

  const menu = data?.menu;
  const s = data?.settings || {};
  const km = s.deliveryRadiusKm || 10;
  const items = useMemo(() => (menu?.items || []).filter((i) => i.available !== false).sort((a, b) => (a.order || 0) - (b.order || 0)), [menu]);
  const byId = useMemo(() => new Map(items.map((i) => [i.id, i])), [items]);
  const cats = useMemo(() => (menu?.categories || []).filter((c) => items.some((i) => i.cat === c.id)), [menu, items]);
  const signature = useMemo(() => {
    const withImg = items.filter((i) => i.image);
    const pop = withImg.filter((i) => i.popular);
    const pool = pop.length >= 4 ? pop : [...pop, ...withImg.filter((i) => !i.popular && (i.cat === 'kebabs' || i.cat === 'plov'))];
    return pool.slice(0, 4);
  }, [items]);

  const lines = Object.entries(cart)
    .map(([id, q]) => ({ it: byId.get(id), q }))
    .filter((l) => l.it);
  const count = lines.reduce((n, l) => n + (l.it.unit === 'g100' ? 1 : l.q), 0);
  const sum = lines.reduce((n, l) => n + l.it.price * l.q, 0);
  const setQty = useCallback((id, q) => setCart((c) => {
    const n = { ...c };
    if (q > 0) n[id] = q;
    else delete n[id];
    return n;
  }), []);
  const [toast, setToast] = useState('');
  useEffect(() => {
    if (!toast) return;
    const tm = setTimeout(() => setToast(''), 1800);
    return () => clearTimeout(tm);
  }, [toast]);
  const add = (it) => {
    setQty(it.id, (cart[it.id] || 0) + 1);
    setToast(L.added(pick(it.name, lang)));
  };
  const openApp = (hash = '') => (window.location.href = '/' + hash);
  const goMenu = (cat) => {
    if (cat) window.dispatchEvent(new CustomEvent('x-cat', { detail: cat }));
    document.getElementById('menu')?.scrollIntoView({ behavior: 'smooth' });
  };
  const [navOpen, setNavOpen] = useState(false);
  const phone = s.cafePhone || '+7 (962) 185-74-04';
  const tel = 'tel:' + phone.replace(/[^\d+]/g, '');
  const address = s.cafeAddress || 'Кострома, Кинешемское шоссе, 76Б';

  return (
    <div className="x-page" id="top" data-tone={TONE}>
      <header className="x-head">
        <div className="x-wrap x-head__in">
          <Brand />
          <nav className={'x-nav' + (navOpen ? ' is-open' : '')} onClick={() => setNavOpen(false)}>
            <a href="#top" className="is-on">
              {L.nav.home}
            </a>
            <a href="#menu">{L.nav.menu}</a>
            <a href="#about">{L.nav.about}</a>
            <a href="#delivery">{L.nav.delivery}</a>
            <a href="#contacts">{L.nav.contacts}</a>
            <Langs lang={lang} setLang={setLang} />
          </nav>
          <div className="x-head__right">
            <Langs lang={lang} setLang={setLang} />
            <button className="x-btn x-btn--sm" onClick={() => openApp(count ? '#cart' : '')}>
              {count > 0 ? (
                <>
                  <Icon.bag size={15} /> {count} · {rub(sum)}
                </>
              ) : (
                <>
                  {L.order} <Arrow size={15} />
                </>
              )}
            </button>
            <button className="x-burger" onClick={() => setNavOpen((v) => !v)} aria-label="menu" aria-expanded={navOpen}>
              <span />
              <span />
            </button>
          </div>
        </div>
      </header>

      {/* 1. Opening */}
      <section className="x-hero">
        <div className="x-wrap x-hero__in">
          <div className="x-hero__text">
            <p className="x-kicker">{L.kicker}</p>
            <h1 className="x-title">
              {L.t1}
              <em>{L.t2}</em>
              {L.t3}
            </h1>
            <span className="x-rule" />
            <p className="x-lead">{L.lead}</p>
            <div className="x-row">
              <button className="x-btn" onClick={() => goMenu()}>
                {L.order} <Arrow />
              </button>
              <a className="x-btn x-btn--ghost" href="#about">
                <span className="x-play">
                  <Icon.play size={12} />
                </span>
                {L.video}
              </a>
            </div>
            <ul className="x-stats">
              {L.stats(items.length, km).map(([a, b]) => (
                <li key={b}>
                  <b>{a}</b>
                  <span>{b}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="x-hero__img">
            <img src={TONE === 'dark' ? '/site-img/lux-fire.jpg' : '/site-img/lux-shashlik.jpg'} alt={L.t1} />
          </div>
        </div>
      </section>

      {/* 2. What the cafe is */}
      <section className="x-wrap">
        <div className="x-feats">
          {L.feats.map(([ic, a, b]) => {
            const I = Icon[ic] || Icon.check;
            return (
              <div key={a} className="x-feat">
                <I size={30} />
                <span>
                  {a}
                  <br />
                  <small>{b}</small>
                </span>
              </div>
            );
          })}
        </div>
      </section>

      {/* 3. Story */}
      <section className="x-sec x-wrap x-story" id="about">
        <VideoCard />
        <div className="x-story__text">
          <p className="x-kicker x-kicker--line">{L.story.k}</p>
          <h2 className="x-h2">
            {L.story.a}
            <em>{L.story.b}</em>
          </h2>
          <p className="x-lead">{L.story.text}</p>
          <button className="x-btn x-btn--ghost" onClick={() => goMenu()}>
            {L.story.btn} <Arrow />
          </button>
        </div>
      </section>

      {/* 4. Signature dishes */}
      {signature.length > 0 && (
        <section className="x-sec x-wrap">
          <div className="x-secthead">
            <h2 className="x-spaced">{L.sig}</h2>
            <span className="x-secthead__line" />
            <a href="/" className="x-link">
              {L.allMenu} <Arrow size={15} />
            </a>
          </div>
          <div className="x-sig">
            {signature.map((it) => (
              <article key={it.id} className="x-sigcard">
                <div className="x-sigcard__img">
                  <img src={imgSrc(it.image)} alt={pick(it.name, lang)} loading="lazy" />
                </div>
                <div className="x-sigcard__body">
                  <div>
                    <h3>{pick(it.name, lang)}</h3>
                    <p>
                      {rub(it.price)}
                      {it.unit === 'g100' ? ' / 100 г' : it.weight ? ` · ${it.weight}` : ''}
                    </p>
                  </div>
                  <button className="x-circle" onClick={() => add(it)} aria-label={L.add}>
                    <Icon.plus size={16} />
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* 5. Full menu */}
      <section className="x-sec x-wrap" id="menu">
        <div className="x-menuhead">
          <h2 className="x-h2">{L.menuTitle}</h2>
          <p className="x-muted">{L.menuSub}</p>
        </div>
        <MenuGrid L={L} lang={lang} cats={cats} items={items} cart={cart} add={add} setQty={setQty} loading={!data} />
      </section>

      {/* 6. Plov on order */}
      <section className="x-sec x-wrap">
        <div className="x-banner">
          <h2 className="x-banner__title">
            {L.plov.a}
            <em>{L.plov.b}</em>
          </h2>
          <div className="x-banner__text">
            <p>{L.plov.text}</p>
            <button className="x-btn" onClick={() => goMenu('plov')}>
              {L.plov.btn} <Arrow />
            </button>
          </div>
          <div className="x-banner__img">
            <img src="/site-img/lux-plov.jpg" alt={L.plov.a} loading="lazy" />
          </div>
        </div>
      </section>

      {/* 7. Delivery */}
      <section className="x-sec x-wrap" id="delivery">
        <p className="x-kicker x-kicker--line">{L.del.k}</p>
        <h2 className="x-h2">{L.del.title}</h2>
        <div className="x-del">
          <div>
            <Icon.truck size={26} />
            <h3>{T.del.c1}</h3>
            <p>{Number(s.deliveryPerKm) > 0 ? T.del.perKm(rub(s.deliveryPerKm), km) : T.del.flat(rub(s.deliveryFee ?? 300), km)}</p>
          </div>
          <div>
            <Icon.receipt size={26} />
            <h3>{T.del.c2}</h3>
            <p>{T.del.free(rub(s.freeDeliveryFrom || 3000), km, rub(s.freeDeliveryFarFrom || 5000))}</p>
          </div>
          <div>
            <Icon.bag size={26} />
            <h3>{T.del.c3}</h3>
            <p>{T.del.pickup}</p>
          </div>
        </div>
      </section>

      {/* 8. How to order */}
      <section className="x-sec x-how">
        <div className="x-wrap">
          <h2 className="x-h2">{L.how.title}</h2>
          <div className="x-how__row">
            <div>
              <Icon.bag size={24} />
              <h3>{L.how.site[0]}</h3>
              <p>{L.how.site[1]}</p>
              <button className="x-link" onClick={() => goMenu()}>
                {L.how.siteBtn} <Arrow size={15} />
              </button>
            </div>
            <div>
              <TgIcon size={24} />
              <h3>{L.how.tg[0]}</h3>
              <p>{L.how.tg[1]}</p>
              <a className="x-link" href={BOT} target="_blank" rel="noreferrer">
                {L.how.tgBtn} <Arrow size={15} />
              </a>
            </div>
            <div>
              <Icon.phone size={24} />
              <h3>{L.how.call[0]}</h3>
              <p>{L.how.call[1]}</p>
              <a className="x-link" href={tel}>
                {phone} <Arrow size={15} />
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* 9. Contacts */}
      <section className="x-sec x-wrap x-contacts" id="contacts">
        <div>
          <h2 className="x-h2">{L.contacts}</h2>
          <ul className="x-clist">
            <li>
              <Icon.pin size={18} /> {address}
            </li>
            <li>
              <Icon.clock size={18} /> {L.daily} {s.workFrom || '10:00'}–{s.workTo || '22:00'}
            </li>
            <li>
              <Icon.phone size={18} /> <a href={tel}>{phone}</a>
            </li>
          </ul>
          <div className="x-row">
            <a className="x-btn" href={BOT} target="_blank" rel="noreferrer">
              <TgIcon /> Telegram
            </a>
            <a className="x-btn x-btn--ghost" href={`https://yandex.ru/maps/?text=${encodeURIComponent('Мясомания №1 ' + address)}`} target="_blank" rel="noreferrer">
              {L.review}
            </a>
          </div>
        </div>
        <div className="x-map">
          <iframe
            title="map"
            loading="lazy"
            src={
              s.cafeLat != null && s.cafeLng != null
                ? `https://yandex.ru/map-widget/v1/?ll=${s.cafeLng},${s.cafeLat}&z=16&pt=${s.cafeLng},${s.cafeLat},pm2dgm`
                : `https://yandex.ru/map-widget/v1/?text=${encodeURIComponent(address)}&z=16`
            }
          />
        </div>
      </section>

      <footer className="x-foot">
        <div className="x-wrap x-foot__in">
          <Brand />
          <span className="x-muted">{L.foot}</span>
          <span className="x-muted">© {new Date().getFullYear()} Мясомания №1</span>
        </div>
      </footer>

      {count > 0 && (
        <button className="x-floatcart" onClick={() => openApp('#cart')}>
          <span>
            <Icon.bag size={18} /> {L.checkout}
          </span>
          <b>{rub(sum)}</b>
        </button>
      )}
      {toast && <div className="x-toast">{toast}</div>}
    </div>
  );
}

function VideoCard() {
  const v = useRef(null);
  const [playing, setPlaying] = useState(true);
  useEffect(() => {
    const el = v.current;
    if (!el) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      el.pause();
      setPlaying(false);
    }
  }, []);
  const toggle = () => {
    const el = v.current;
    if (!el) return;
    if (el.paused) {
      el.play();
      setPlaying(true);
    } else {
      el.pause();
      setPlaying(false);
    }
  };
  return (
    <div className="x-video">
      <video ref={v} src="/site-img/lux-grill.mp4" poster="/site-img/lux-grill.jpg" autoPlay muted loop playsInline />
      <button className="x-video__btn" onClick={toggle} aria-label={playing ? 'pause' : 'play'}>
        {playing ? (
          <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <rect x="6" y="5" width="4" height="14" rx="1" />
            <rect x="14" y="5" width="4" height="14" rx="1" />
          </svg>
        ) : (
          <Icon.play size={18} />
        )}
      </button>
    </div>
  );
}

function MenuGrid({ L, lang, cats, items, cart, add, setQty, loading }) {
  const [cat, setCat] = useState('kebabs');
  useEffect(() => {
    if (cats.length && !cats.some((c) => c.id === cat)) setCat(cats[0].id);
  }, [cats, cat]);
  useEffect(() => {
    const on = (e) => setCat(e.detail);
    window.addEventListener('x-cat', on);
    return () => window.removeEventListener('x-cat', on);
  }, []);
  const list = items.filter((i) => i.cat === cat);
  return (
    <>
      <div className="x-tabs" role="tablist">
        {cats.map((c) => (
          <button key={c.id} role="tab" aria-selected={c.id === cat} className={c.id === cat ? 'is-on' : ''} onClick={() => setCat(c.id)}>
            {pick(c.name, lang)}
          </button>
        ))}
      </div>
      <div className="x-grid">
        {loading && [0, 1, 2, 3].map((k) => <div key={k} className="x-dish x-dish--skel" />)}
        {list.map((it) => {
          const q = cart[it.id] || 0;
          return (
            <article key={it.id} className="x-dish">
              <div className="x-dish__img">
                {it.image ? <img src={imgSrc(it.image)} alt={pick(it.name, lang)} loading="lazy" /> : <Emblem size={40} />}
                {it.preorder && <span className="x-dish__tag">{L.preorder}</span>}
              </div>
              <div className="x-dish__body">
                <h3>{pick(it.name, lang)}</h3>
                {it.desc && <p>{pick(it.desc, lang)}</p>}
                <div className="x-dish__foot">
                  <span className="x-price">
                    {rub(it.price)}
                    {it.unit === 'g100' ? <small> / 100 г</small> : it.weight ? <small> · {it.weight}</small> : null}
                  </span>
                  {q > 0 ? (
                    <span className="x-qty">
                      <button onClick={() => setQty(it.id, q - 1)} aria-label="-">
                        <Icon.minus size={14} />
                      </button>
                      <b>{it.unit === 'g100' ? `${q * 100} г` : q}</b>
                      <button onClick={() => setQty(it.id, q + 1)} aria-label="+">
                        <Icon.plus size={14} />
                      </button>
                    </span>
                  ) : (
                    <button className="x-circle" onClick={() => add(it)} aria-label={L.add}>
                      <Icon.plus size={16} />
                    </button>
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </>
  );
}
