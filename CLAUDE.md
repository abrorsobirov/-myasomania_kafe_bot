# Мясомания №1 — Telegram mini app

Telegram mini app for the cafe "Мясомания №1" (кафе-бистро). Bot: **@myasomania_no1_bot**.
The owner (Abror) is not a programmer: explain every step he must do in simple Uzbek.

## Project name
- Vercel project name: **myasomania-mini-app** (same as `name` in package.json)
- Production URL: https://myasomania-mini-app.vercel.app (check `vercel ls` if the alias differs)

## Deploy (production)
Always deploy from the repository root:

```bash
npm install
npx vercel link --yes --project myasomania-mini-app --token "$VERCEL_TOKEN"   # first time only
npx vercel deploy --prod --yes --token "$VERCEL_TOKEN"
```

The production build runs `vite build` and then `scripts/setup-telegram.mjs`, which
connects the bot automatically (webhook → `/api/bot`, menu button, commands, descriptions).
Check the build log for `[telegram] bot connected to …`.

### Environment variables (Vercel → Project → Settings → Environment Variables, Production)
| Name | What |
|---|---|
| `BOT_TOKEN` | token from @BotFather |
| `ADMIN_CODE` | starting code for `/admin <code>` in the bot (once the admin changes codes in the panel or with `/kod`, the stored `data/codes.json` wins) |
| `CASHIER_CODE` | starting code for `/kassir <code>` (same rule as above) |
| `DATA_PREFIX` | long random secret folder name for data files in the public Blob store — never change it after launch (data would "disappear") |
| `BLOB_READ_WRITE_TOKEN` | added automatically when the Blob store is connected |

Set them with: `printf '%s' "$VALUE" | npx vercel env add NAME production --token "$VERCEL_TOKEN"`.
Storage is a **public** Vercel Blob store (`myasomania-data`, region fra1), so photos and
videos load straight from the CDN. Menu/settings/orders JSON live under the secret `DATA_PREFIX/`
folder. Created once with
`npx vercel blob create-store myasomania-data --access public --region fra1 --yes --environment production --token "$VERCEL_TOKEN"`.
Videos are uploaded from the admin panel directly to Blob (`api/upload.js`, client upload).

## Run locally without deploying
```bash
npm install
npm run build:web
DEV_FAKE_USER_ID=111 npm run local      # http://localhost:3000
```
Without `BLOB_READ_WRITE_TOKEN` data is kept in `.data/`. `DEV_FAKE_USER_ID` lets you place
orders from a normal browser (only works outside Vercel). To see the admin panel locally,
put that id into `.data/data/staff.json` → `admins`.

## Structure
- `src/` — React app (Vite). `src/i18n.js` customer texts (ru, uz, en), `src/admin/` staff panel.
- Cafe website at `/site` (`site/index.html` → `src/site/`, second Vite entry in `vite.config.js`): live menu from `/api/menu`, texts in `src/site/texts.js`. It shares the cart with the app (localStorage `mm.cart`); its cart button opens `/#cart`, and the app jumps to the cart. Previews: `?theme=olov|krem` (colour themes of the dark design), `?style=classic` (light white-gold design, `SiteClassic.jsx`, photos in `public/site-img/` from Pixabay), `?style=lux` (premium restaurant layout after a Pinterest reference: white-green, `&tone=dark` black-gold; `SiteLux.jsx`, `luxTexts.js`, `site-lux.css`, media `public/site-img/lux-*`).
- `api/` — Vercel functions: `menu`, `order`, `admin`, `bot` (Telegram webhook), `img` (local photos), `upload` (video uploads), `report` (daily report trigger).
- Daily report (`lib/report.js`): sent to admins 10 min after closing time (follows working hours in Settings). Triggered every 30 min (minute 5 and 35; repo is private, keep it within free Actions minutes) by `.github/workflows/daily-report.yml` (GitHub Actions, default branch) plus a daily Vercel Cron backup; each day is sent once (`data/report-state.json`). `/hisobot` in the bot shows today's report.
- `lib/` — shared server code. `lib/menu-default.js` is the starting menu (used until the first edit in the admin panel).
- Languages: Russian, Uzbek, English.
- Roles: admin (everything) and cashier (orders + menu/prices). Staff join via bot commands.
- Staff message language (ru/uz): `/til uz|ru` in the bot (in a group: admin sets it for the group) or Xodimlar → "Bot xabarlari tili". Stored as `lang` on staff/group records.
- Price changes, new and deleted dishes are announced to the other admins (`notifyMenuChange` in `lib/orders.js`).
- Customer phone: confirmed through Telegram (`requirePhone`). Website orders without Telegram (`webOrders` setting): `source: 'web'`, unconfirmed phone, staff must call. Spam guard: honeypot field, min 4 s form time, 3 orders/hour per IP and per phone (`data/web-rate.json`). The browser keeps `[{id, token}]` in localStorage `mm.webOrders` for "My orders".
- Distance and delivery price: `lib/geo.js` finds the typed address on OpenStreetMap Nominatim (no key, cached in `data/geo-cache.json`, city taken from the cafe address); the cafe point comes from Settings or, if empty, from the cafe address (street level only, so setting the exact point in Settings is better). `lib/delivery-fee.js` (shared by server and app): price per km (`deliveryPerKm`, set by admin or cashier in the Menu tab, whole km rounded up) or the flat `deliveryFee` when the distance is unknown; free from `freeDeliveryFrom` within `deliveryRadiusKm` and from `freeDeliveryFarFrom` beyond it. Orders beyond the radius are not blocked: staff see the distance and a warning.
