import { useEffect, useState } from 'react';
import { Icon, CategoryArt } from './Icons.jsx';
import { imgUrl } from '../api.js';
import { haptic } from '../tg.js';

export function qtyText(unit, qty, grams) {
  if (unit === 'g100') return `${grams || qty * 100} г`;
  if (unit === 'l') return `${qty} × 1 л`;
  return String(qty);
}

export function unitLabel(item, t) {
  switch (item.unit) {
    case 'g100':
      return t('per100');
    case 'pc':
      return item.weight ? `${item.weight} · ${t('perPc')}` : t('perPc');
    case 'l':
      return t('perL');
    case 'order':
      return item.weight ? `${item.weight} · ${t('perOrder')}` : t('perOrder');
    default:
      return item.weight || '';
  }
}

export function Stepper({ unit, qty, onChange, size = 'md' }) {
  return (
    <div className={`stepper stepper--${size}`} onClick={(e) => e.stopPropagation()}>
      <button
        type="button"
        aria-label="−"
        onClick={() => {
          haptic.select();
          onChange(qty - 1);
        }}
      >
        <Icon.minus size={18} stroke={2} />
      </button>
      <span className="stepper__val">{qtyText(unit, qty)}</span>
      <button
        type="button"
        aria-label="+"
        onClick={() => {
          haptic.select();
          onChange(qty + 1);
        }}
      >
        <Icon.plus size={18} stroke={2} />
      </button>
    </div>
  );
}

export function DishImage({ item, catIcon, className = '', playVideo = false }) {
  const [loaded, setLoaded] = useState(false);
  const src = imgUrl(item.image);
  const video = playVideo && item.video;
  return (
    <div className={'dish-img ' + className}>
      <div className="dish-img__ph">
        <span className="dish-img__art">
          <CategoryArt kind={catIcon} size={56} />
        </span>
      </div>
      {src && <img src={src} alt="" loading="lazy" onLoad={() => setLoaded(true)} className={loaded ? 'is-loaded' : ''} />}
      {video && <video className="dish-img__video" src={video} poster={src || undefined} autoPlay muted loop playsInline preload="auto" />}
    </div>
  );
}

export function Sheet({ open, onClose, children, className = '' }) {
  const [render, setRender] = useState(open);
  useEffect(() => {
    if (open) setRender(true);
    else {
      const tm = setTimeout(() => setRender(false), 260);
      return () => clearTimeout(tm);
    }
  }, [open]);
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);
  if (!render) return null;
  return (
    <div className={'sheet-wrap' + (open ? ' is-open' : '')}>
      <div className="sheet-backdrop" onClick={onClose} />
      <div className={'sheet ' + className} role="dialog" aria-modal="true">
        <div className="sheet__grip" />
        <button className="sheet__close" onClick={onClose} aria-label="close">
          <Icon.close size={20} />
        </button>
        {children}
      </div>
    </div>
  );
}

export function Field({ label, error, children, hint }) {
  return (
    <label className={'field' + (error ? ' has-error' : '')}>
      {label && <span className="field__label">{label}</span>}
      {children}
      {error ? <span className="field__error">{error}</span> : hint ? <span className="field__hint">{hint}</span> : null}
    </label>
  );
}

export function Segmented({ value, onChange, options }) {
  return (
    <div className="segmented" style={{ '--n': options.length, '--i': Math.max(0, options.findIndex((o) => o.value === value)) }}>
      <span className="segmented__thumb" />
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          className={value === o.value ? 'is-active' : ''}
          disabled={o.disabled}
          onClick={() => {
            haptic.select();
            onChange(o.value);
          }}
        >
          {o.icon}
          <span>{o.label}</span>
        </button>
      ))}
    </div>
  );
}

export function Switch({ checked, onChange, disabled }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      className={'switch' + (checked ? ' is-on' : '')}
      onClick={(e) => {
        e.stopPropagation();
        haptic.select();
        onChange(!checked);
      }}
    >
      <span />
    </button>
  );
}

export function Spinner({ size = 22 }) {
  return <span className="spinner" style={{ width: size, height: size }} />;
}
