// Runs after "vite build" on Vercel production deploys.
// Connects the bot to this site: webhook, menu button, commands, descriptions.
// It never fails the build: problems are only printed to the build log.
import crypto from 'node:crypto';

const token = process.env.BOT_TOKEN;
const isProd = process.env.VERCEL_ENV === 'production';
const host = process.env.APP_URL || process.env.VERCEL_PROJECT_PRODUCTION_URL;

if (!token || !isProd || !host) {
  console.log('[telegram] skipped (needs BOT_TOKEN, production deploy and a production URL)');
  process.exit(0);
}

const url = host.startsWith('http') ? host : `https://${host}`;
const secret = crypto.createHash('sha256').update('webhook:' + token).digest('hex').slice(0, 48);

async function call(method, params) {
  try {
    const r = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(params),
    });
    const j = await r.json();
    console.log(`[telegram] ${method}: ${j.ok ? 'ok' : j.description}`);
    return j;
  } catch (e) {
    console.log(`[telegram] ${method}: ${e.message}`);
  }
}

await call('setWebhook', {
  url: `${url}/api/bot`,
  secret_token: secret,
  allowed_updates: ['message', 'callback_query'],
  drop_pending_updates: false,
});

await call('setChatMenuButton', { menu_button: { type: 'web_app', text: 'Меню', web_app: { url } } });

const COMMANDS = {
  ru: [{ command: 'start', description: 'Открыть меню' }],
  uz: [{ command: 'start', description: 'Menyuni ochish' }],
  en: [{ command: 'start', description: 'Open menu' }],
};
await call('setMyCommands', { commands: COMMANDS.ru });
for (const lang of ['uz', 'en']) await call('setMyCommands', { commands: COMMANDS[lang], language_code: lang });

const SHORT = {
  ru: 'Мясомания №1 — кафе-бистро. Шашлык, плов, самса. Доставка и самовывоз.',
  uz: 'Мясомания №1 — kafe-bistro. Shashlik, osh, somsa. Yetkazib berish va olib ketish.',
  en: 'Мясомания №1 — cafe-bistro. Shashlik, plov, samsa. Delivery and pickup.',
};
await call('setMyShortDescription', { short_description: SHORT.ru });
for (const lang of ['uz', 'en']) await call('setMyShortDescription', { short_description: SHORT[lang], language_code: lang });

const DESC = {
  ru: '🔥 Мясомания №1 — кафе-бистро. Халяль.\n\nШашлык на мангале, плов, самса, домашние супы.\nДоставка до 10 км и самовывоз.\n\nНажмите «Старт», чтобы открыть меню.',
  uz: "🔥 Мясомания №1 — kafe-bistro. Halol.\n\nMangalda shashlik, osh, somsa, uy sho'rvalari.\n10 km gacha yetkazib berish va olib ketish.\n\nMenyuni ochish uchun «Start» ni bosing.",
  en: '🔥 Мясомания №1 — cafe-bistro. Halal.\n\nGrilled shashlik, plov, samsa, home-style soups.\nDelivery up to 10 km and pickup.\n\nTap «Start» to open the menu.',
};
await call('setMyDescription', { description: DESC.ru });
for (const lang of ['uz', 'en']) await call('setMyDescription', { description: DESC[lang], language_code: lang });

console.log(`[telegram] bot connected to ${url}`);
