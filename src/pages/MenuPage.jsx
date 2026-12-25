import { useEffect, useMemo, useRef, useState } from 'react';
import { useApp } from '../state.jsx';
import { pick, rub, LANGS } from '../i18n.js';
import Logo from '../components/Logo.jsx';
import { Icon } from '../components/Icons.jsx';
import { DishImage, Sheet, Stepper, unitLabel } from '../components/ui.jsx';
import { haptic } from '../tg.js';

function StatusChip() {
  const { data, t } = useApp();
  const s = data.settings;
  if (!s.acceptOrders) return <span className="chip chip--closed"><i className="dot" />{t('paused')}</span>;
  if (data.open) return <span className="chip chip--open"><i className="dot" />{t('openUntil', { t: s.workTo })}</span>;
  return <span className="chip chip--closed"><i className="dot" />{t('closedNow')} · {t('opensAt', { t: s.workFrom })}</span>;
}

function LangMenu({ open, onClose }) {
  const { lang, setLang, t } = useApp();
  return (
    <Sheet open={open} onClose={onClose} className="sheet--small">
      <h3 className="sheet__title">{t('language')}</h3>
      <div className="lang-list">
        {LANGS.map((l) => (
          <button
            key={l.code}
            className={'lang-row' + (l.code === lang ? ' is-active' : '')}
            onClick={() => {
              haptic.select();
              setLang(l.code);
              onClose();
            }}
          >
            <span className="lang-row__short">{l.short}</span>
            <span>{l.label}</span>
            {l.code === lang && <Icon.check size={20} />}
          </button>
        ))}
      </div>
    </Sheet>
  );
}

function ItemCard({ item, cat, onOpen }) {
  const { lang, t, cart, setQty } = useApp();
  const qty = cart[item.id] || 0;
  const soldOut = !item.available;
  return (
    <article className={'card' + (soldOut ? ' is-soldout' : '') + (qty ? ' in-cart' : '')} onClick={() => onOpen(item)}>
      <div className="card__media">
        <DishImage item={item} catIcon={cat?.icon} />
        <div className="card__badges">
          {item.popular && <span className="badge badge--gold">{t('popular')}</span>}
          {item.preorder && (
            <span className="badge">
              <Icon.clock size={12} stroke={2} /> {t('preorder')}
            </span>
          )}
        </div>
        {item.video && (
          <span className="card__play" aria-hidden="true">
            <Icon.play size={14} />
          </span>
        )}
        {soldOut && <div className="card__soldout">{t('soldOut')}</div>}
      </div>
      <div className="card__body">
        <h3 className="card__title">{pick(item.name, lang)}</h3>
        {item.desc && !item.preorder && <p className="card__desc">{pick(item.desc, lang)}</p>}
        <div className="card__meta">{unitLabel(item, t)}</div>
        <div className="card__foot">
          {qty > 0 && !soldOut ? (
            <Stepper unit={item.unit} qty={qty} onChange={(q) => setQty(item.id, q)} size="sm" />
          ) : (
            <>
              <span className="card__price">{rub(item.price)}</span>
              {!soldOut && (
                <button
                  className="add-btn"
                  aria-label={t('add')}
                  onClick={(e) => {
                    e.stopPropagation();
                    haptic.tap();
                    setQty(item.id, 1);
                  }}
                >
                  <Icon.plus size={20} stroke={2.2} />
                </button>
              )}
            </>
          )}
        </div>
      </div>
    </article>
  );
}

function ItemSheet({ item: current, catById, onClose }) {
  const { lang, t, cart, setQty } = useApp();
  const last = useRef(current);
  if (current) last.current = current;
  const item = current || last.current;
  const inCart = item ? cart[item.id] || 0 : 0;
  const [qty, setLocal] = useState(1);
  useEffect(() => {
    if (current) setLocal(cart[current.id] || 1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current?.id]);
  if (!item) return null;
  const cat = catById.get(item.cat);
  const desc = pick(item.desc, lang);
  return (
    <Sheet open={Boolean(current)} onClose={onClose} className="sheet--item">
      <DishImage item={item} catIcon={cat?.icon} className="dish-img--hero" playVideo={Boolean(current)} />
      <div className="item-sheet">
        <div className="item-sheet__badges">
          {item.popular && <span className="badge badge--gold">{t('popular')}</span>}
          {item.preorder && (
            <span className="badge">
              <Icon.clock size={12} stroke={2} /> {t('preorder')}
            </span>
          )}
        </div>
        <h2 className="item-sheet__title">{pick(item.name, lang)}</h2>
        <div className="item-sheet__meta">
          <span className="item-sheet__price">{rub(item.price)}</span>
          <span className="muted">{unitLabel(item, t)}</span>
        </div>
        {desc && <p className="item-sheet__desc">{desc}</p>}
        {item.unit === 'g100' && <p className="item-sheet__note">{t('weightNote')}</p>}
        {item.available ? (
          <div className="item-sheet__actions">
            <Stepper unit={item.unit} qty={qty} onChange={(q) => setLocal(Math.max(1, q))} />
            <button
              className="btn btn--primary btn--grow"
              onClick={() => {
                haptic.success();
                setQty(item.id, qty);
                onClose();
              }}
            >
              {inCart ? t('inCart') : t('add')} · {rub(item.price * qty)}
            </button>
          </div>
        ) : (
          <div className="item-sheet__soldout">{t('soldOut')}</div>
        )}
      </div>
    </Sheet>
  );
}

// Top-of-menu videos: plays them one after another and starts over after the last.
// Two stacked <video> elements: the next clip is preloaded underneath, so the switch has no black flash.
function HeroVideos({ list }) {
  const [idx, setIdx] = useState(0);
  const refs = [useRef(null), useRef(null)];
  const n = list.length;
  const slotSrc = (slot) => list[(slot === idx % 2 ? idx : idx + 1) % n];

  useEffect(() => {
    const v = refs[idx % 2].current;
    if (!v) return;
    v.currentTime = 0;
    const p = v.play();
    if (p && p.catch) p.catch(() => {});
  }, [idx]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="hero__media">
      {[0, 1].map((slot) =>
        n === 1 && slot === 1 ? null : (
          <video
            key={slot}
            ref={refs[slot]}
            src={slotSrc(slot)}
            muted
            playsInline
            autoPlay={slot === 0}
            loop={n === 1}
            preload="auto"
            poster={slot === 0 && idx === 0 ? '/hero/poster.jpg' : undefined}
            onEnded={() => n > 1 && setIdx((i) => i + 1)}
            style={{ opacity: slot === idx % 2 ? 1 : 0 }}
          />
        )
      )}
    </div>
  );
}

export default function MenuPage() {
  const { data, lang, t, cartCount, cartSum, push, role } = useApp();
  const { menu, settings } = data;
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(menu.categories[0]?.id);
  const [openItem, setOpenItem] = useState(null);
  const [langOpen, setLangOpen] = useState(false);
  const tabsRef = useRef(null);
  const sectionRefs = useRef({});
  const lockSpy = useRef(false);

  const catById = useMemo(() => new Map(menu.categories.map((c) => [c.id, c])), [menu]);
  const heroList = useMemo(
    () => [settings.heroVideo, ...(Array.isArray(settings.heroVideos) ? settings.heroVideos : [])].filter(Boolean),
    [settings.heroVideo, settings.heroVideos]
  );

  const groups = useMemo(() => {
    const q = query.trim().toLowerCase();
    const match = (it) => !q || Object.values(it.name).some((n) => String(n).toLowerCase().includes(q));
    return menu.categories
      .map((c) => ({
        cat: c,
        items: menu.items
          .filter((i) => i.cat === c.id && match(i))
          .sort((a, b) => (b.available - a.available) || (a.order || 0) - (b.order || 0)),
      }))
      .filter((g) => g.items.length);
  }, [menu, query]);

  // scroll-spy
  useEffect(() => {
    const obs = new IntersectionObserver(
      (entries) => {
        if (lockSpy.current) return;
        const vis = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (vis[0]) setActive(vis[0].target.dataset.cat);
      },
      { rootMargin: '-120px 0px -60% 0px' }
    );
    Object.values(sectionRefs.current).forEach((el) => el && obs.observe(el));
    return () => obs.disconnect();
  }, [groups]);

  // keep active tab visible
  useEffect(() => {
    const el = tabsRef.current?.querySelector(`[data-tab="${active}"]`);
    if (el) el.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
  }, [active]);

  const goTo = (id) => {
    haptic.select();
    setActive(id);
    lockSpy.current = true;
    const el = sectionRefs.current[id];
    if (el) {
      const y = el.getBoundingClientRect().top + window.scrollY - 112;
      window.scrollTo({ top: y, behavior: 'smooth' });
    }
    setTimeout(() => (lockSpy.current = false), 700);
  };

  const fee = Number(settings.deliveryPerKm) > 0 ? t('deliveryPerKmChip', { p: rub(settings.deliveryPerKm) }) : settings.deliveryFee ? rub(settings.deliveryFee) : t('deliveryFree');

  return (
    <div className="page page--menu">
      <header className="topbar">
        <Logo subtitle={t('subtitle')} />
        <div className="topbar__actions">
          {role && (
            <button className="icon-btn icon-btn--accent" onClick={() => push('admin')} aria-label={t('manage')}>
              <Icon.shield size={20} />
            </button>
          )}
          <button className="icon-btn" onClick={() => push('orders')} aria-label={t('myOrders')}>
            <Icon.receipt size={20} />
          </button>
          <button className="icon-btn icon-btn--lang" onClick={() => setLangOpen(true)}>
            {LANGS.find((l) => l.code === lang)?.short}
          </button>
        </div>
      </header>

      {heroList.length > 0 && <HeroVideos list={heroList} />}
      <section className="hero">
        <div className="hero__ornament" aria-hidden="true" />
        <StatusChip />
        <div className="hero__chips">
          {settings.delivery && (
            <span className="chip">
              <Icon.truck size={15} /> {t('deliveryChip', { fee, km: settings.deliveryRadiusKm })}
            </span>
          )}
          {settings.pickup && (
            <span className="chip">
              <Icon.bag size={15} /> {t('pickupChip')}
            </span>
          )}
          <span className="chip chip--halal">{t('halal')}</span>
        </div>
      </section>

      <div className="sticky-nav">
        <div className="search">
          <Icon.search size={18} />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t('search')} enterKeyHint="search" />
          {query && (
            <button onClick={() => setQuery('')} aria-label="clear">
              <Icon.close size={16} />
            </button>
          )}
        </div>
        {!query && (
          <nav className="tabs" ref={tabsRef}>
            {groups.map(({ cat }) => (
              <button key={cat.id} data-tab={cat.id} className={'tab' + (active === cat.id ? ' is-active' : '')} onClick={() => goTo(cat.id)}>
                {pick(cat.name, lang)}
              </button>
            ))}
          </nav>
        )}
      </div>

      <main className="sections">
        {groups.length === 0 && <div className="empty-small">{t('nothingFound')}</div>}
        {groups.map(({ cat, items }) => (
          <section key={cat.id} className="section" data-cat={cat.id} ref={(el) => (sectionRefs.current[cat.id] = el)}>
            <h2 className="section__title">{pick(cat.name, lang)}</h2>
            <div className="grid">
              {items.map((it) => (
                <ItemCard key={it.id} item={it} cat={cat} onOpen={setOpenItem} />
              ))}
            </div>
          </section>
        ))}
        <footer className="foot">
          <Logo compact subtitle={t('subtitle')} />
          {!role && (
            <button className="foot__staff" onClick={() => push('login')}>
              {t('staffLogin')}
            </button>
          )}
          {settings.cafeAddress && (
            <a
              className="foot__phone"
              href={'https://yandex.ru/maps/?text=' + encodeURIComponent(settings.cafeAddress)}
              target="_blank"
              rel="noopener"
            >
              <Icon.pin size={16} /> {settings.cafeAddress}
            </a>
          )}
          {settings.cafePhone && (
            <a href={'tel:' + settings.cafePhone.replace(/[^\d+]/g, '')} className="foot__phone">
              <Icon.phone size={16} /> {settings.cafePhone}
            </a>
          )}
        </footer>
      </main>

      {cartCount > 0 && (
        <div className="cartbar-wrap">
          <button
            className="cartbar"
            onClick={() => {
              haptic.tap();
              push('cart');
            }}
          >
            <span className="cartbar__count">{cartCount}</span>
            <span className="cartbar__label">{t('cart')}</span>
            <span className="cartbar__sum">{rub(cartSum)}</span>
          </button>
        </div>
      )}

      <ItemSheet item={openItem} catById={catById} onClose={() => setOpenItem(null)} />
      <LangMenu open={langOpen} onClose={() => setLangOpen(false)} />
    </div>
  );
}
