# Cardz 電子名片交換 · v1.7.1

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
| `functions/api/report.js` | Abuse reports (+ email alert via `lib/notify.js`) |
| `lib/stats.js` | Shared counter helper (one KV key per day, no personal data) |
| `_headers` | Security headers, noindex for API and stats |

## Cloudflare Pages setup
1. Pages project from this repo: Framework **None**, no build command, output directory `/`.
2. KV namespace (e.g. `cardz-cards`) bound to the project as **`CARDS`** (Settings → Bindings).
3. Secret **`STATS_KEY`** (Settings → Variables and Secrets → Add, type Secret) – a random string of **at least 16 characters**; enter it on `/stats.html`.
4. Web Analytics: project → Metrics → enable Web Analytics (cookieless page-view counts).
4b. Report alerts (optional): secret **`RESEND_API_KEY`** (Resend API key with sending access to billionstudio.app). Optional variables `REPORT_TO` (default info@billionstudio.app) and `REPORT_FROM` (default `Cardz <alerts@billionstudio.app>`).
5. Redeploy after changing bindings or secrets.

Notes: KV free tier allows 1,000 writes/day; each saved card and each counted event is one write. Counter updates are best-effort (not atomic), which is fine for rough usage numbers.

QR generation: [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) 1.4.4 (MIT).

## Security
- Cards are readable by anyone with the 8-character random ID (link/QR); updates and deletes need the owner token (only its SHA-256 hash is stored).
- Server-side validation (`lib/card.js`): text length limits, control characters stripped, `http(s)` URLs only, plain email addresses only, JPEG photos only (magic bytes checked, ≤ ~90 KB).
- Rate limits per IP via the edge cache (`lib/guard.js`): create 10/h, update 60/h, delete 20/h, reads 120/10 min, events 30/h, stats-key attempts 20/h.
- Stats counters stop at 500 KV writes/day to leave quota for saving cards.
- CSP, HSTS, frame denial and nosniff via `_headers`. All rendering escapes user content.
- "Report this card" on every shared card (`functions/api/report.js`): reason, optional details and email, kept up to 180 days, 5 reports/h per IP.
- Owner tools on `/stats.html`: usage numbers, reports inbox (delete card / dismiss), delete-card-by-link.
- `/.well-known/security.txt` for vulnerability reports.
- Online Safety Act: illegal content risk assessment kept as a separate document (review yearly or on significant change).
