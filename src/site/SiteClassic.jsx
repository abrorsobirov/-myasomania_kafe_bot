// Light "classic" design of the cafe website (/site/?style=classic): white background, gold lines,
// wide food photos with see-through text boxes. Menu, prices and contacts come from /api/menu.
import { useEffect, useMemo, useState } from 'react';
import { pick, rub, detectLang } from '../i18n.js';
import { Emblem } from '../components/Logo.jsx';

const BOT = 'https://t.me/myasomania_no1_bot';
const load = (k, d) => {
  try {
    return JSON.parse(localStorage.getItem(k)) ?? d;
  } catch {
    return d;
  }
};
const imgSrc = (k) => (!k ? null : /^(https?:|\/)/.test(k) ? k : `/api/img?p=${encodeURIComponent(k)}`);

const C = {
  ru: {
    nav: ['Главная', 'О нас', 'Меню', 'Доставка', 'Контакты'],
    sub: 'К А Ф Е - Б И С Т Р О',
    aboutT: 'Мясомания №1',
    aboutP: ['Добро пожаловать в кафе-бистро «Мясомания №1» в Костроме.', 'Шашлык и люля на мангале, настоящий плов, самса и домашние супы. Вся еда халяль.'],
    aboutB: 'О нас',
    grillT: 'Всё на мангале',
    grillP: 'Баранина, говядина и курица на углях — сочно, горячо и с дымком.',
    grillB: 'Меню',
    plovT: 'Плов на заказ для большой компании',
    plovP: 'Настоящий плов в казане на праздник, семейный ужин или работу. Приготовим к нужному времени.',
    plovB: 'Заказать плов',
    popT: 'Популярное',
    popB: 'Всё меню и заказ',
    kebabT: 'Шашлык и люля-кебаб',
    orderT: 'Закажите сейчас',
    orderP: (fee) => `Доставка по городу от ${fee} и самовывоз. Оплата СБП или наличными.`,
    orderB: 'Заказать',
    waitT: 'Ждём вас',
    daily: 'Ежедневно',
    tg: 'Telegram-бот',
    foot: 'Вся еда халяль',
  },
  uz: {
    nav: ['Bosh sahifa', 'Biz haqimizda', 'Menyu', 'Yetkazish', 'Kontaktlar'],
    sub: 'K A F E - B I S T R O',
    aboutT: 'Мясомания №1',
    aboutP: ['Kostromadagi «Мясомания №1» kafe-bistrosiga xush kelibsiz.', "Mangalda shashlik va lyulya, haqiqiy osh, somsa va uy sho'rvalari. Barcha taomlar halol."],
    aboutB: 'Biz haqimizda',
    grillT: 'Hammasi mangalda',
    grillP: "Qo'y, mol va tovuq go'shti cho'g'da — shirali, issiq va tutun hidi bilan.",
    grillB: 'Menyu',
    plovT: 'Katta davra uchun buyurtma osh',
    plovP: 'Bayram, oilaviy kechki ovqat yoki ishxona uchun qozonda osh. Kerakli vaqtga tayyorlaymiz.',
    plovB: 'Osh buyurtma qilish',
    popT: 'Mashhur taomlar',
    popB: "To'liq menyu va buyurtma",
    kebabT: 'Shashlik va lyulya-kabob',
    orderT: 'Hozir buyurtma bering',
    orderP: (fee) => `Shahar bo'ylab yetkazish ${fee} dan va olib ketish. To'lov SBP yoki naqd.`,
    orderB: 'Buyurtma berish',
    waitT: 'Sizni kutamiz',
    daily: 'Har kuni',
    tg: 'Telegram bot',
    foot: 'Barcha taomlar halol',
  },
  en: {
    nav: ['Home', 'About', 'Menu', 'Delivery', 'Contacts'],
    sub: 'C A F E - B I S T R O',
    aboutT: 'Мясомания №1',
    aboutP: ['Welcome to the «Мясомания №1» cafe-bistro in Kostroma.', 'Shashlik and lula from the grill, real plov, samsa and home-style soups. All food is halal.'],
    aboutB: 'About us',
    grillT: 'All from the grill',
    grillP: 'Lamb, beef and chicken over coals: juicy, hot and smoky.',
    grillB: 'Menu',
    plovT: 'Plov to order for a big group',
    plovP: 'Real kazan plov for a celebration, family dinner or the office. Ready at the time you need.',
    plovB: 'Order plov',
    popT: 'Popular',
    popB: 'Full menu & order',
    kebabT: 'Shashlik & lula kebab',
    orderT: 'Order now',
    orderP: (fee) => `Delivery in town from ${fee} and pickup. Pay by SBP or cash.`,
    orderB: 'Order',
    waitT: 'See you soon',
    daily: 'Daily',
    tg: 'Telegram bot',
    foot: 'All food is halal',
  },
};

function Band({ img, pos = 'center', children, tall }) {
  return (
    <section className={'c-band' + (tall ? ' c-band--tall' : '')} style={{ backgroundImage: `url(${img})`, backgroundPosition: pos }}>
      {children && <div className="c-wrap c-band__box">{children}</div>}
    </section>
  );
}

export default function SiteClassic() {
  const [lang, setLang] = useState(() => load('mm.lang', null) || detectLang(navigator.language));
  const T = C[lang] || C.ru;
  const [data, setData] = useState(null);
  useEffect(() => {
    fetch('/api/menu')
      .then((r) => r.json())
      .then(setData)
      .catch(() => {});
  }, []);
  const s = data?.settings || {};
  const popular = useMemo(() => (data?.menu?.items || []).filter((i) => i.popular && i.available !== false && i.image).slice(0, 6), [data]);
  const switchLang = (l) => {
    setLang(l);
    localStorage.setItem('mm.lang', JSON.stringify(l));
  };
  const toApp = () => (window.location.href = '/');
  const fee = Number(s.deliveryPerKm) > 0 ? `${rub(s.deliveryPerKm)}/км` : rub(s.deliveryFee ?? 300);
  const ids = ['top', 'about', 'menu', 'delivery', 'contacts'];

  return (
    <div className="c-page" id="top">
      <header className="c-head">
        <div className="c-wrap c-head__in">
          <a href="#top" className="c-logo">
            <Emblem size={30} />
            <span>
              МЯСОМАНИЯ <i>№1</i>
            </span>
          </a>
          <nav className="c-nav">
            {T.nav.map((n, i) => (
              <a key={n} href={'#' + ids[i]} className={i === 0 ? 'is-on' : ''}>
                {n}
              </a>
            ))}
            <span className="c-lang">
              {['ru', 'uz', 'en'].map((l) => (
                <button key={l} className={l === lang ? 'is-on' : ''} onClick={() => switchLang(l)}>
                  {l.toUpperCase()}
                </button>
              ))}
            </span>
          </nav>
        </div>
      </header>

      <Band img="/site-img/band-fire.jpg" pos="center 55%" />
      <section className="c-title">
        <h1>МЯСОМАНИЯ №1</h1>
      </section>
      <Band img="/site-img/plate-lamb.jpg" pos="center 45%" />
      <section className="c-sub">
        <h2>{T.sub}</h2>
      </section>

      <section className="c-row" id="about">
        <div className="c-wrap c-row__in">
          <img src="/welcome.jpg" alt="Мясомания №1" loading="lazy" className="c-logoimg" />
          <div>
            <h3 className="c-gold">{T.aboutT}</h3>
            {T.aboutP.map((p) => (
              <p key={p} className="c-spaced">
                {p}
              </p>
            ))}
            <a className="c-btn c-btn--sq" href="#menu">
              {T.aboutB}
            </a>
          </div>
        </div>
      </section>

      <Band img="/site-img/band-grill.jpg" pos="center 50%" tall>
        <h2>{T.grillT}</h2>
        <p>{T.grillP}</p>
        <button className="c-btn c-btn--pill" onClick={toApp}>
          {T.grillB}
        </button>
      </Band>

      <section className="c-row">
        <div className="c-wrap c-row__in c-row__in--rev">
          <div>
            <h2 className="c-h">{T.plovT}</h2>
            <p className="c-small">{T.plovP}</p>
            <button className="c-btn c-btn--pill" onClick={toApp}>
              {T.plovB}
            </button>
          </div>
          <img src="/site-img/band-plov.jpg" alt="" loading="lazy" className="c-row__img--sq" />
        </div>
      </section>

      <section className="c-pop" id="menu">
        <div className="c-wrap">
          <h2 className="c-h c-center">{T.popT}</h2>
          <div className="c-pop__grid">
            {popular.map((it) => (
              <article key={it.id} className="c-dish">
                <img src={imgSrc(it.image)} alt={pick(it.name, lang)} loading="lazy" />
                <h4>{pick(it.name, lang)}</h4>
                <span>
                  {rub(it.price)}
                  {it.unit === 'g100' ? ' / 100 г' : ''}
                </span>
              </article>
            ))}
          </div>
          <div className="c-center">
            <button className="c-btn c-btn--sq" onClick={toApp}>
              {T.popB}
            </button>
          </div>
        </div>
      </section>

      <Band img="/site-img/band-dark.jpg" pos="center 60%" tall>
        <h2>{T.kebabT}</h2>
      </Band>

      <section className="c-row" id="delivery">
        <div className="c-wrap c-row__in">
          <img src="/site-img/band-chicken.jpg" alt="" loading="lazy" />
          <div>
            <h2 className="c-h">{T.orderT}</h2>
            <p className="c-small">{T.orderP(fee)}</p>
            <button className="c-btn c-btn--pill" onClick={toApp}>
              {T.orderB}
            </button>
          </div>
        </div>
      </section>

      <Band img="/site-img/band-meat.jpg" pos="center 50%" tall>
        <h2>{T.waitT}</h2>
      </Band>

      <section className="c-contacts" id="contacts">
        <h2 className="c-h">МЯСОМАНИЯ №1 · КАФЕ-БИСТРО</h2>
        <p>{(s.cafeAddress || 'Кострома, Кинешемское шоссе, 76Б').toUpperCase()}</p>
        <p>
          {T.daily.toUpperCase()} {s.workFrom || '10:00'}–{s.workTo || '22:00'}
        </p>
        {s.cafePhone && (
          <p>
            <a href={'tel:' + s.cafePhone.replace(/[^\d+]/g, '')}>{s.cafePhone}</a>
          </p>
        )}
        <div className="c-contacts__btns">
          <button className="c-btn c-btn--sq" onClick={toApp}>
            {T.orderB}
          </button>
          <a className="c-btn c-btn--line" href={BOT} target="_blank" rel="noreferrer">
            {T.tg}
          </a>
        </div>
      </section>

      <footer className="c-foot">
        <div className="c-foot__bar">
          <div className="c-wrap">
            {T.nav.map((n, i) => (
              <a key={n} href={'#' + ids[i]}>
                {n}
              </a>
            ))}
          </div>
        </div>
        <div className="c-wrap c-foot__copy">
          © {new Date().getFullYear()} Мясомания №1 · {s.cafeAddress || 'Кострома'} · {T.foot}
        </div>
      </footer>
    </div>
  );
}
