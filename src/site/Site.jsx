// Cafe website (/site): presents the cafe, shows the live menu from /api/menu and shares the cart
// with the ordering app (localStorage "mm.cart"), so "Оформить заказ" continues in the app at "/".
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { pick, rub, detectLang } from '../i18n.js';
import { Emblem } from '../components/Logo.jsx';
import { Icon } from '../components/Icons.jsx';
import { S } from './texts.js';
import Fire from './Fire.jsx';

const BOT = 'https://t.me/myasomania_no1_bot';
// Colour theme preview: /site/?theme=olov | krem (default: brown-burgundy)
const THEME = new URLSearchParams(window.location.search).get('theme') || 'bordo';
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

// Hero slides: a category, its photo and words. Prices come from the live menu.
const SLIDES = [
  { cat: 'kebabs', img: '/menu/shashlik-lamb.jpg', key: 'kebabs' },
  { cat: 'plov', img: '/menu/plov.jpg', key: 'plov' },
  { cat: 'bakery', img: '/menu/samsa.jpg', key: 'bakery' },
  { cat: 'soups', img: '/menu/shurpa-lamb.jpg', key: 'soups' },
];

const imgSrc = (k) => (!k ? null : /^(https?:|\/)/.test(k) ? k : `/api/img?p=${encodeURIComponent(k)}`);

function Wordmark({ small }) {
  return (
    <a href="#top" className={'s-logo' + (small ? ' s-logo--sm' : '')} aria-label="Мясомания №1">
      <Emblem size={small ? 34 : 42} />
      <span className="s-logo__text">
        <b>
          МЯСОМАНИЯ <i>№1</i>
        </b>
        <small>кафе-бистро</small>
      </span>
    </a>
  );
}

function TgIcon({ size = 18 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M21.9 4.3 18.7 19.5c-.2 1-.9 1.3-1.8.8l-4.9-3.6-2.4 2.3c-.3.3-.5.5-1 .5l.3-5 9.1-8.2c.4-.4-.1-.6-.6-.2L6.2 13.2l-4.8-1.5c-1-.3-1-1 .2-1.5L20.5 3c.9-.3 1.6.2 1.4 1.3Z" />
    </svg>
  );
}

function priceFrom(items) {
  const list = items.filter((i) => i.available !== false && i.price > 0);
  if (!list.length) return null;
  const min = list.reduce((a, b) => (b.price < a.price ? b : a));
  return { price: min.price, g100: min.unit === 'g100' };
}

export default function Site() {
  const [lang, setLangState] = useState(() => load('mm.lang', null) || detectLang(navigator.language));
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
  const items = useMemo(() => (menu?.items || []).filter((i) => i.available !== false).sort((a, b) => (a.order || 0) - (b.order || 0)), [menu]);
  const byId = useMemo(() => new Map(items.map((i) => [i.id, i])), [items]);
  const cats = useMemo(() => (menu?.categories || []).filter((c) => items.some((i) => i.cat === c.id)), [menu, items]);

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
    setToast(T.added(pick(it.name, lang)));
  };

  const [navOpen, setNavOpen] = useState(false);
  const openApp = (hash = '') => (window.location.href = '/' + hash);

  return (
    <div className="s-page" id="top" data-theme={THEME}>
      <header className="s-head">
        <div className="s-wrap s-head__in">
          <nav className={'s-nav' + (navOpen ? ' is-open' : '')} onClick={() => setNavOpen(false)}>
            <a href="#menu">{T.nav.menu}</a>
            <a href="#about">{T.nav.about}</a>
            <a href="#delivery">{T.nav.delivery}</a>
            <a href="#contacts">{T.nav.contacts}</a>
            <div className="s-lang s-lang--nav">
              {['ru', 'uz', 'en'].map((l) => (
                <button key={l} className={l === lang ? 'is-on' : ''} onClick={() => setLang(l)}>
                  {l.toUpperCase()}
                </button>
              ))}
            </div>
          </nav>
          <button className="s-burger" onClick={() => setNavOpen((v) => !v)} aria-label="menu">
            <span />
            <span />
          </button>
          <Wordmark />
          <div className="s-head__right">
            <div className="s-lang">
              {['ru', 'uz', 'en'].map((l) => (
                <button key={l} className={l === lang ? 'is-on' : ''} onClick={() => setLang(l)}>
                  {l.toUpperCase()}
                </button>
              ))}
            </div>
            <a className="s-round" href={BOT} target="_blank" rel="noreferrer" aria-label="Telegram">
              <TgIcon />
            </a>
            <button className="s-cartbtn" onClick={() => openApp(count ? '#cart' : '')}>
              <Icon.bag size={16} /> <span className="s-hide-sm">{T.cart}</span>
              {count > 0 && <b>{count}</b>}
            </button>
          </div>
        </div>
      </header>

      <Hero T={T} lang={lang} items={items} />

      <section className="s-sec" id="menu">
        <div className="s-wrap">
          <MenuStrip T={T} lang={lang} cats={cats} items={items} cart={cart} add={add} setQty={setQty} loading={!data} />
        </div>
      </section>

      <section className="s-sec s-about" id="about">
        <div className="s-wrap s-split">
          <div>
            <span className="s-kicker">{T.about.kicker}</span>
            <h2 className="s-h2">{T.about.title}</h2>
            <p className="s-lead">{T.about.text}</p>
            <ul className="s-facts">
              {T.about.facts.map((f) => (
                <li key={f[0]}>
                  <b>{f[0]}</b>
                  <span>{f[1]}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="s-video">
            <video src="/hero/hero-2.mp4" poster="/hero/poster.jpg" autoPlay muted loop playsInline />
            <span className="s-badge s-badge--float">
              <Emblem size={18} /> {T.about.halal}
            </span>
          </div>
        </div>
      </section>

      <section className="s-sec s-promo">
        <div className="s-wrap s-split">
          <div>
            <h2 className="s-h1">
              {T.plov.title}
              <em>{T.plov.sub}</em>
            </h2>
            <p className="s-lead">{T.plov.text}</p>
            <button
              className="s-btn"
              onClick={() => {
                window.dispatchEvent(new CustomEvent('s-cat', { detail: 'plov' }));
                document.getElementById('menu')?.scrollIntoView({ behavior: 'smooth' });
              }}
            >
              {T.plov.btn} <Icon.chevron size={16} />
            </button>
          </div>
          <div className="s-promo__img">
            <img src="/menu/plov-beef-veg.jpg" alt={T.plov.title} loading="lazy" />
            <span className="s-sticker">{T.plov.sticker}</span>
          </div>
        </div>
      </section>

      <section className="s-features">
        <div className="s-wrap s-features__in">
          {T.features.map(([ic, txt]) => {
            const I = Icon[ic] || Icon.check;
            return (
              <div key={txt} className="s-feature">
                <I size={24} />
                <span>{txt}</span>
              </div>
            );
          })}
        </div>
      </section>

      <section className="s-sec" id="delivery">
        <div className="s-wrap">
          <span className="s-kicker">{T.del.kicker}</span>
          <h2 className="s-h2">{T.del.title}</h2>
          <div className="s-cards3">
            <div className="s-card">
              <Icon.truck size={26} />
              <h3>{T.del.c1}</h3>
              <p>
                {Number(s.deliveryPerKm) > 0
                  ? T.del.perKm(rub(s.deliveryPerKm), s.deliveryRadiusKm || 10)
                  : T.del.flat(rub(s.deliveryFee ?? 300), s.deliveryRadiusKm || 10)}
              </p>
            </div>
            <div className="s-card">
              <Icon.receipt size={26} />
              <h3>{T.del.c2}</h3>
              <p>{T.del.free(rub(s.freeDeliveryFrom || 3000), s.deliveryRadiusKm || 10, rub(s.freeDeliveryFarFrom || 5000))}</p>
            </div>
            <div className="s-card">
              <Icon.bag size={26} />
              <h3>{T.del.c3}</h3>
              <p>{T.del.pickup}</p>
            </div>
          </div>
          <div className="s-reviews">
            <div>
              <span className="s-kicker">{T.rev.kicker}</span>
              <h3>{T.rev.title}</h3>
              <p className="s-muted">{T.rev.text}</p>
            </div>
            <a className="s-btn s-btn--ghost" href={`https://yandex.ru/maps/?text=${encodeURIComponent('Мясомания №1 ' + (s.cafeAddress || ''))}`} target="_blank" rel="noreferrer">
              {T.rev.btn} <Icon.chevron size={16} />
            </a>
          </div>
        </div>
      </section>

      <section className="s-sec s-contacts" id="contacts">
        <div className="s-wrap s-split s-split--map">
          <div>
            <h2 className="s-h2 s-underline">{T.contacts}</h2>
            <ul className="s-clist">
              <li>
                <Icon.pin size={18} /> {s.cafeAddress || 'Кострома, Кинешемское шоссе, 76Б'}
              </li>
              <li>
                <Icon.clock size={18} /> {T.daily} {s.workFrom || '10:00'}–{s.workTo || '22:00'}
              </li>
              {s.cafePhone && (
                <li>
                  <Icon.phone size={18} /> <a href={'tel:' + s.cafePhone.replace(/[^\d+]/g, '')}>{s.cafePhone}</a>
                </li>
              )}
            </ul>
            <div className="s-row">
              <a className="s-btn" href={BOT} target="_blank" rel="noreferrer">
                <TgIcon /> {T.orderTg}
              </a>
              <button className="s-btn s-btn--ghost" onClick={() => openApp()}>
                {T.orderSite}
              </button>
            </div>
          </div>
          <div className="s-map">
            <iframe
              title="map"
              loading="lazy"
              src={
                s.cafeLat != null && s.cafeLng != null
                  ? `https://yandex.ru/map-widget/v1/?ll=${s.cafeLng},${s.cafeLat}&z=16&pt=${s.cafeLng},${s.cafeLat},pm2rdm`
                  : `https://yandex.ru/map-widget/v1/?text=${encodeURIComponent(s.cafeAddress || 'Кострома, Кинешемское шоссе, 76Б')}&z=16`
              }
            />
          </div>
        </div>
      </section>

      <footer className="s-foot">
        <div className="s-wrap s-foot__in">
          <Wordmark small />
          <div>
            <h4>{T.foot.nav}</h4>
            <a href="#menu">{T.nav.menu}</a>
            <a href="#about">{T.nav.about}</a>
            <a href="#delivery">{T.nav.delivery}</a>
            <a href="#contacts">{T.nav.contacts}</a>
          </div>
          <div>
            <h4>{T.foot.social}</h4>
            <div className="s-row">
              <a className="s-round" href={BOT} target="_blank" rel="noreferrer" aria-label="Telegram">
                <TgIcon />
              </a>
              {s.linkInstagram && (
                <a className="s-round s-round--txt" href={s.linkInstagram} target="_blank" rel="noreferrer">
                  IG
                </a>
              )}
              {s.linkVk && (
                <a className="s-round s-round--txt" href={s.linkVk} target="_blank" rel="noreferrer">
                  VK
                </a>
              )}
            </div>
          </div>
          <div>
            <h4>{T.foot.info}</h4>
            <span className="s-muted">{T.foot.halal}</span>
            <span className="s-muted">{T.foot.pay}</span>
          </div>
        </div>
        <div className="s-wrap s-foot__copy">© {new Date().getFullYear()} Мясомания №1</div>
      </footer>

      {count > 0 && (
        <button className="s-floatcart" onClick={() => openApp('#cart')}>
          <span>
            <Icon.bag size={18} /> {T.checkout}
          </span>
          <b>{rub(sum)}</b>
        </button>
      )}
      {toast && <div className="s-toast">{toast}</div>}
    </div>
  );
}

function Hero({ T, lang, items }) {
  const [i, setI] = useState(0);
  const n = SLIDES.length;
  const paused = useRef(false);
  useEffect(() => {
    const tm = setInterval(() => !paused.current && setI((x) => (x + 1) % n), 6000);
    return () => clearInterval(tm);
  }, [n]);
  const sl = SLIDES[i];
  const w = T.hero[sl.key];
  const pf = priceFrom(items.filter((it) => it.cat === sl.cat));
  return (
    <section className="s-hero" onMouseEnter={() => (paused.current = true)} onMouseLeave={() => (paused.current = false)}>
      <Fire />
      <div className="s-wrap s-hero__in">
        <div className="s-hero__text" key={'t' + i}>
          <span className="s-tag">{w.tag}</span>
          <h1 className="s-hero__title">{w.title}</h1>
          {pf && (
            <span className="s-price">
              {T.from} {rub(pf.price)}
              {pf.g100 && <small> / 100 г</small>}
            </span>
          )}
          <p className="s-hero__sub">{w.sub}</p>
          <div className="s-hero__ctl">
            <button onClick={() => setI((i - 1 + n) % n)} aria-label="prev">
              <Icon.back size={18} />
            </button>
            <span>
              {String(i + 1).padStart(2, '0')} / {String(n).padStart(2, '0')}
            </span>
            <button onClick={() => setI((i + 1) % n)} aria-label="next">
              <Icon.chevron size={18} />
            </button>
          </div>
        </div>
        <div className="s-hero__img" key={'i' + i}>
          <img src={sl.img} alt={w.title} />
        </div>
      </div>
    </section>
  );
}

function MenuStrip({ T, lang, cats, items, cart, add, setQty, loading }) {
  const [cat, setCat] = useState('kebabs');
  const row = useRef(null);
  useEffect(() => {
    if (cats.length && !cats.some((c) => c.id === cat)) setCat(cats[0].id);
  }, [cats, cat]);
  useEffect(() => {
    const on = (e) => setCat(e.detail);
    window.addEventListener('s-cat', on);
    return () => window.removeEventListener('s-cat', on);
  }, []);
  useEffect(() => row.current?.scrollTo({ left: 0 }), [cat]);
  const list = items.filter((i) => i.cat === cat);
  const scroll = (d) => row.current?.scrollBy({ left: d * row.current.clientWidth * 0.9, behavior: 'smooth' });
  return (
    <>
      <div className="s-tabs-row">
        <div className="s-tabs">
          {cats.map((c) => (
            <button key={c.id} className={c.id === cat ? 'is-on' : ''} onClick={() => setCat(c.id)}>
              {pick(c.name, lang)}
            </button>
          ))}
        </div>
        <a className="s-link" href="/">
          {T.allMenu} <Icon.chevron size={14} />
        </a>
      </div>
      <div className="s-carousel">
        <button className="s-arrow s-arrow--l" onClick={() => scroll(-1)} aria-label="prev">
          <Icon.back size={20} />
        </button>
        <div className="s-cards" ref={row}>
          {loading &&
            [0, 1, 2].map((k) => (
              <div key={k} className="s-dish s-dish--skel">
                <div className="s-dish__img" />
              </div>
            ))}
          {list.map((it) => {
            const q = cart[it.id] || 0;
            return (
              <article key={it.id} className="s-dish">
                <div className="s-dish__img">
                  {it.image ? <img src={imgSrc(it.image)} alt={pick(it.name, lang)} loading="lazy" /> : <Emblem size={40} />}
                  {it.popular && <span className="s-dish__hit">{T.hit}</span>}
                  {it.preorder && <span className="s-dish__pre">{T.preorder}</span>}
                </div>
                <div className="s-dish__body">
                  <h3>{pick(it.name, lang)}</h3>
                  {it.desc && <p>{pick(it.desc, lang)}</p>}
                  <div className="s-dish__foot">
                    <span className="s-dish__price">
                      {rub(it.price)}
                      {it.unit === 'g100' ? <small> / 100 г</small> : it.weight ? <small> · {it.weight}</small> : null}
                    </span>
                    {q > 0 ? (
                      <span className="s-qty">
                        <button onClick={() => setQty(it.id, q - 1)} aria-label="-">
                          <Icon.minus size={14} />
                        </button>
                        <b>{it.unit === 'g100' ? `${q * 100} г` : q}</b>
                        <button onClick={() => setQty(it.id, q + 1)} aria-label="+">
                          <Icon.plus size={14} />
                        </button>
                      </span>
                    ) : (
                      <button className="s-add" onClick={() => add(it)} aria-label={T.add}>
                        <Icon.plus size={18} />
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
        <button className="s-arrow s-arrow--r" onClick={() => scroll(1)} aria-label="next">
          <Icon.chevron size={20} />
        </button>
      </div>
    </>
  );
}
