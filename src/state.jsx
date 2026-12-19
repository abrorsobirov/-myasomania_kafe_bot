import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { makeT, detectLang } from './i18n.js';
import { tgUser } from './tg.js';

const Ctx = createContext(null);
export const useApp = () => useContext(Ctx);

const load = (k, d) => {
  try {
    const v = JSON.parse(localStorage.getItem(k));
    return v ?? d;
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

export function AppProvider({ children }) {
  const [lang, setLangState] = useState(() => load('mm.lang', null) || detectLang(tgUser()?.language_code));
  const [cart, setCart] = useState(() => load('mm.cart', {}));
  const [profile, setProfile] = useState(() => ({
    name: [tgUser()?.first_name, tgUser()?.last_name].filter(Boolean).join(' '),
    phone: '',
    address: '',
    type: 'delivery',
    payment: 'cash',
    ...load('mm.profile', {}),
  }));
  const [data, setData] = useState(null); // { menu, settings, open }
  const [role, setRole] = useState(null);
  const [stack, setStack] = useState([{ name: 'menu' }]);
  const [toast, setToast] = useState(null);

  useEffect(() => save('mm.cart', cart), [cart]);
  useEffect(() => save('mm.profile', profile), [profile]);
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const setLang = useCallback((l) => {
    setLangState(l);
    save('mm.lang', l);
  }, []);

  const t = useMemo(() => makeT(lang), [lang]);

  const setQty = useCallback((id, qty) => {
    setCart((c) => {
      const n = { ...c };
      if (qty > 0) n[id] = qty;
      else delete n[id];
      return n;
    });
  }, []);

  const itemsById = useMemo(() => new Map((data?.menu.items || []).map((i) => [i.id, i])), [data]);

  const cartLines = useMemo(
    () =>
      Object.entries(cart)
        .map(([id, qty]) => ({ item: itemsById.get(id), qty }))
        .filter((l) => l.item && l.item.available),
    [cart, itemsById]
  );
  const cartCount = cartLines.reduce((s, l) => s + (l.item.unit === 'g100' ? 1 : l.qty), 0);
  const cartSum = cartLines.reduce((s, l) => s + l.item.price * l.qty, 0);

  const push = useCallback((name, params = {}) => setStack((s) => [...s, { name, params }]), []);
  const pop = useCallback(() => setStack((s) => (s.length > 1 ? s.slice(0, -1) : s)), []);
  const reset = useCallback((name = 'menu', params = {}) => setStack(name === 'menu' ? [{ name }] : [{ name: 'menu' }, { name, params }]), []);

  const showToast = useCallback((text) => {
    setToast({ text, id: Date.now() });
  }, []);
  useEffect(() => {
    if (!toast) return;
    const tm = setTimeout(() => setToast(null), 2200);
    return () => clearTimeout(tm);
  }, [toast]);

  const value = {
    lang, setLang, t,
    cart, setCart, setQty, cartLines, cartCount, cartSum,
    profile, setProfile,
    data, setData, itemsById,
    role, setRole,
    stack, screen: stack[stack.length - 1], push, pop, reset,
    toast, showToast,
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
