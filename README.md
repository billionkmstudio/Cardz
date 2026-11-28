# Cardz 交換名片

One-page contact card exchange app, live at https://cardz.billionstudio.app

- **直接存聯絡人**: QR contains a vCard, scan with the phone camera and it goes straight into contacts (works offline).
- **雙向交換**: QR opens this site with your card encoded in the link (`#c=...`). The other person can save your contact, then send their own details back by WhatsApp, SMS or email.
- Your details are stored only in your own browser (localStorage). No backend and no build step.

Static site: Cloudflare Pages, no build command, output directory `/`.
QR generation: [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) 1.4.4 (MIT), inlined.
