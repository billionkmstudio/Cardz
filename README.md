# Cardz 電子名片交換 · v1.4.0

Live: https://cardz.billionstudio.app · © 2026 Billion Studio · info@billionstudio.app

Features: up to 3 phone numbers with country codes, 4 card styles (Business, Tech, Art, Friends & Family) with live previews, Chinese/English UI.

QR modes:
- **直接儲存**: QR opens `/v/<id>` (.vcf with photo) → "Add contact". Needs internet on the other phone.
- **雙向交換**: QR opens `/#k=<id>`; the other person sees the card, saves it, and sends their details back via WhatsApp / SMS / email (their details never touch our server).
- **離線模式**: vCard embedded in the QR, works offline, no photo.

## Files
| Path | Purpose |
|---|---|
| `index.html`, `app.js`, `site.css`, `qr.min.js` | Front end (static, ES modules) |
| `i18n.js` | UI strings: Traditional Chinese + British English, country codes |
| `lib/card.js` | Card schema (phones, themes), validation, vCard – shared by browser and Functions |
| `privacy.html`, `terms.html`, `privacy-en.html`, `terms-en.html` | Privacy policy and terms of use (中文 / English) |
| `stats.html` | Usage dashboard (needs `STATS_KEY`) |
| `functions/api/card.js` | GET / POST / DELETE card (KV) |
| `functions/api/event.js` | Anonymous client-side event counter |
| `functions/api/stats.js` | Daily counters + total cards, protected by `STATS_KEY` |
| `functions/v/[id].js` | Card as .vcf with photo |
| `lib/stats.js` | Shared counter helper (one KV key per day, no personal data) |
| `_headers` | Security headers, noindex for API and stats |

## Cloudflare Pages setup
1. Pages project from this repo: Framework **None**, no build command, output directory `/`.
2. KV namespace (e.g. `cardz-cards`) bound to the project as **`CARDS`** (Settings → Bindings).
3. Secret **`STATS_KEY`** (Settings → Variables and Secrets → Add, type Secret) – any long random string; enter it on `/stats.html`.
4. Web Analytics: project → Metrics → enable Web Analytics (cookieless page-view counts).
5. Redeploy after changing bindings or secrets.

Notes: KV free tier allows 1,000 writes/day; each saved card and each counted event is one write. Counter updates are best-effort (not atomic), which is fine for rough usage numbers.

QR generation: [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) 1.4.4 (MIT).
