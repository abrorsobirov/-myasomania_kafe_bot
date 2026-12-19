import { useApp } from '../state.jsx';
import { pick, rub } from '../i18n.js';
import { Icon } from '../components/Icons.jsx';
import { DishImage, Stepper } from '../components/ui.jsx';
import { haptic } from '../tg.js';

export function PageHeader({ title, right }) {
  const { pop } = useApp();
  return (
    <header className="pagehead">
      <button className="icon-btn" onClick={pop} aria-label="back">
        <Icon.back size={20} />
      </button>
      <h1>{title}</h1>
      <div className="pagehead__right">{right}</div>
    </header>
  );
}

export function EmptyState({ icon, title, hint, action }) {
  return (
    <div className="empty">
      <div className="empty__icon">{icon}</div>
      <h2>{title}</h2>
      {hint && <p>{hint}</p>}
      {action}
    </div>
  );
}

export default function CartPage() {
  const { t, lang, cartLines, cartSum, setQty, setCart, data, push, reset } = useApp();
  const s = data.settings;
  const catById = new Map(data.menu.categories.map((c) => [c.id, c]));
  const hasWeight = cartLines.some((l) => l.item.unit === 'g100');
  const belowMin = s.minOrder && cartSum < s.minOrder;

  if (!cartLines.length) {
    return (
      <div className="page">
        <PageHeader title={t('cart')} />
        <EmptyState
          icon={<Icon.cart size={40} stroke={1.4} />}
          title={t('cartEmpty')}
          hint={t('cartEmptyHint')}
          action={
            <button className="btn btn--primary" onClick={() => reset('menu')}>
              {t('toMenu')}
            </button>
          }
        />
      </div>
    );
  }

  return (
    <div className="page page--with-bar">
      <PageHeader
        title={t('cart')}
        right={
          <button
            className="link-btn"
            onClick={() => {
              haptic.tap();
              setCart({});
            }}
          >
            {t('clear')}
          </button>
        }
      />
      <div className="list">
        {cartLines.map(({ item, qty }) => (
          <div className="line" key={item.id}>
            <DishImage item={item} catIcon={catById.get(item.cat)?.icon} className="dish-img--thumb" />
            <div className="line__body">
              <div className="line__title">{pick(item.name, lang)}</div>
              <div className="line__price">{rub(item.price * qty)}</div>
            </div>
            <Stepper unit={item.unit} qty={qty} onChange={(q) => setQty(item.id, q)} size="sm" />
          </div>
        ))}
      </div>
      {hasWeight && <p className="note">{t('weightNote')}</p>}
      <div className="summary">
        <div className="summary__row summary__row--total">
          <span>{t('subtotal')}</span>
          <span>{rub(cartSum)}</span>
        </div>
        {belowMin ? <p className="note note--warn">{t('minOrder', { sum: rub(s.minOrder) })}</p> : null}
      </div>
      <div className="bottom-bar">
        <button className="btn btn--primary btn--block btn--lg" disabled={Boolean(belowMin)} onClick={() => push('checkout')}>
          {t('checkout')}
          <span className="btn__sum">{rub(cartSum)}</span>
        </button>
      </div>
    </div>
  );
}
