// Thin wrapper around Telegram.WebApp with safe fallbacks for a normal browser.
export const WA = typeof window !== 'undefined' ? window.Telegram?.WebApp : undefined;
export const inTelegram = Boolean(WA?.initData);

const ver = (v) => Boolean(WA?.isVersionAtLeast?.(v));

export function initTelegram() {
  if (!WA) return;
  try {
    WA.ready();
    WA.expand();
    if (ver('6.1')) {
      WA.setHeaderColor('#150d0b');
      WA.setBackgroundColor('#150d0b');
    }
    if (ver('7.10')) WA.setBottomBarColor?.('#150d0b');
    if (ver('7.7')) WA.disableVerticalSwipes?.();
  } catch {
    /* ignore */
  }
}

export const haptic = {
  tap: () => ver('6.1') && WA.HapticFeedback.impactOccurred('light'),
  soft: () => ver('6.1') && WA.HapticFeedback.impactOccurred('soft'),
  select: () => ver('6.1') && WA.HapticFeedback.selectionChanged(),
  success: () => ver('6.1') && WA.HapticFeedback.notificationOccurred('success'),
  error: () => ver('6.1') && WA.HapticFeedback.notificationOccurred('error'),
};

let backHandler = null;
export function setBack(fn) {
  if (!WA || !ver('6.1')) return;
  if (backHandler) WA.BackButton.offClick(backHandler);
  backHandler = fn || null;
  if (fn) {
    WA.BackButton.onClick(fn);
    WA.BackButton.show();
  } else WA.BackButton.hide();
}

export function tgUser() {
  return WA?.initDataUnsafe?.user || null;
}

export function requestPhone() {
  return new Promise((resolve) => {
    if (!WA || !ver('6.9')) return resolve(null);
    WA.requestContact((ok, resp) => {
      resolve(ok ? { phone: resp?.responseUnsafe?.contact?.phone_number || '', response: resp?.response || '' } : null);
    });
  });
}

export function getLocation() {
  return new Promise((resolve) => {
    const browser = () => {
      if (!navigator.geolocation) return resolve(null);
      navigator.geolocation.getCurrentPosition(
        (p) => resolve({ lat: p.coords.latitude, lng: p.coords.longitude }),
        () => resolve(null),
        { enableHighAccuracy: true, timeout: 12000 }
      );
    };
    const LM = WA?.LocationManager;
    if (LM && ver('8.0')) {
      const go = () => {
        if (!LM.isLocationAvailable) return browser();
        LM.getLocation((d) => {
          if (d) resolve({ lat: d.latitude, lng: d.longitude });
          else if (LM.isAccessRequested && !LM.isAccessGranted) {
            LM.openSettings?.();
            resolve(null);
          } else resolve(null);
        });
      };
      LM.isInited ? go() : LM.init(go);
    } else browser();
  });
}

/** Opens an external link (bank app / payment page) — via Telegram when inside it. */
export function openLink(url) {
  if (WA?.openLink) WA.openLink(url);
  else window.open(url, '_blank', 'noopener');
}

export function openPhone(phone) {
  const href = 'tel:' + String(phone).replace(/[^\d+]/g, '');
  window.location.href = href;
}

export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  }
}
