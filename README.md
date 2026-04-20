# Salon LEO — WhatsApp Bot

Standalone Node service. **Cannot run inside Lovable** — deploy on Render, Railway, Fly.io, or a VPS.

## Setup
```bash
cd bot
npm install
BOT_SECRET="pick-a-long-random-string" npm start
```
Scan the QR code with WhatsApp → Settings → Linked devices.

## Configure the salon app
Open the app, go to Settings, and add these two keys to your Firebase
`/settings` node (use the existing settings JSON / UI — no schema change):
- `botUrl` = `https://your-bot.onrender.com`
- `botSecret` = same value as `BOT_SECRET`
- ensure `whatsappReminders` is `true`

When both are set, the existing **"Start Sending"** button in WhatsApp
Broadcaster will route through this bot instead of opening wa.me tabs.

## Hosting tips
- Render free tier: works but sleeps; first send may take ~30s to wake.
- Railway: persistent disk needed for `.wwebjs_auth` so QR isn't required again.
- VPS (Hetzner/DO $5): most reliable.

## Endpoints
| Method | Path     | Auth                | Body                       |
|--------|----------|---------------------|----------------------------|
| GET    | /health  | —                   | —                          |
| POST   | /send    | `x-bot-secret` hdr  | `{ phone, message }`       |
