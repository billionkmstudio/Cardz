# Cardz 交換名片 · v1.1.0

One-page contact card exchange app, live at https://cardz.billionstudio.app

QR modes:
- **直接存聯絡人**: QR opens `/v/<id>`, a .vcf with photo, so a camera scan goes straight to "Add contact". Needs internet on the other phone.
- **雙向交換**: QR opens `/#k=<id>`. The other person sees your card (with photo), saves it, then sends their own details back by WhatsApp, SMS or email.
- **離線**: vCard embedded in the QR itself, works offline, no photo.

## Cloudflare setup
1. Pages project from this repo: Framework **None**, no build command, output directory `/`.
2. Storage & Databases → **KV** → create a namespace (e.g. `cardz-cards`).
3. Pages project → Settings → **Bindings** → Add → KV namespace, variable name **`CARDS`**, select the namespace (Production, and Preview if wanted).
4. Redeploy (Deployments → latest → Retry deployment).

Without the `CARDS` binding the site still works, but QR codes fall back to no-photo mode.

## Files
- `index.html` – the whole front end (QR library inlined).
- `functions/api/card.js` – `GET /api/card?id=` and `POST /api/card` (save/update; updates need the owner token kept in the owner's browser).
- `functions/v/[id].js` – serves the card as a .vcf with photo.

Cards saved to the server can be read by anyone who has the link/QR. Photos are limited to ~90 KB JPEG, text fields to 300 characters.

QR generation: [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) 1.4.4 (MIT), inlined.
