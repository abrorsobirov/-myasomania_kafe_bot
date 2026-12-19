import { useState } from 'react';
import { useApp } from '../state.jsx';
import { api, setSession } from '../api.js';
import { Field, Spinner } from '../components/ui.jsx';
import { PageHeader } from './CartPage.jsx';
import { Emblem } from '../components/Logo.jsx';
import { haptic } from '../tg.js';

const TXT = {
  ru: { title: 'Вход для персонала', pass: 'Пароль', go: 'Войти', bad: 'Неверный пароль' },
  uz: { title: 'Xodimlar uchun kirish', pass: 'Parol', go: 'Kirish', bad: "Parol noto'g'ri" },
  en: { title: 'Staff login', pass: 'Password', go: 'Log in', bad: 'Wrong password' },
};

export default function LoginPage() {
  const { lang, setRole, reset } = useApp();
  const L = TXT[lang] || TXT.ru;
  const [pw, setPw] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setErr('');
    try {
      const r = await api.login(pw.trim());
      setSession(r.session);
      setRole(r.role);
      haptic.success();
      reset('admin');
    } catch {
      haptic.error();
      setErr(L.bad);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="page">
      <PageHeader title={L.title} />
      <form className="login" onSubmit={submit}>
        <Emblem size={64} />
        <Field label={L.pass} error={err}>
          <input type="password" value={pw} onChange={(e) => setPw(e.target.value)} autoFocus autoComplete="current-password" />
        </Field>
        <button className="btn btn--primary btn--block btn--lg" disabled={busy || !pw}>
          {busy ? <Spinner size={18} /> : L.go}
        </button>
      </form>
    </div>
  );
}
