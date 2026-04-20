/**
 * Salon LEO — WhatsApp bot (whatsapp-web.js)
 * --------------------------------------------------------
 * Deploy this folder on Render / Railway / a VPS (NOT on
 * Lovable — Lovable doesn't run persistent Node servers).
 *
 * 1. cd bot && npm install
 * 2. Set env vars:
 *      BOT_SECRET   – shared secret, must match cfg.botSecret in the app
 *      PORT         – default 3000
 *      SESSION_DIR  – where LocalAuth stores the session (default ./.wwebjs_auth)
 * 3. npm start  → scan QR code in terminal on first run
 * 4. Public URL of this server goes into Firebase settings.botUrl
 *
 * Endpoints:
 *   GET  /health              → { ok:true, ready:bool }
 *   POST /send  body: { phone, message }   header: x-bot-secret
 *
 * Phone formatting:
 *   Accepts +94771234567 / 0094... / 0771234567 (will need country code in
 *   most cases — strip leading 0 and prefix country code on the client).
 */
const express = require("express");
const cors = require("cors");
const qrcode = require("qrcode-terminal");
const { Client, LocalAuth } = require("whatsapp-web.js");

const PORT = process.env.PORT || 3000;
const BOT_SECRET = process.env.BOT_SECRET || "change-me";
const SESSION_DIR = process.env.SESSION_DIR || "./.wwebjs_auth";

const client = new Client({
  authStrategy: new LocalAuth({ dataPath: SESSION_DIR }),
  puppeteer: {
    args: [
      "--no-sandbox",
      "--disable-setuid-sandbox",
      "--disable-dev-shm-usage",
      "--disable-gpu",
    ],
  },
});

let ready = false;

client.on("qr", (qr) => {
  console.log("Scan this QR with WhatsApp → Linked devices:");
  qrcode.generate(qr, { small: true });
});
client.on("ready", () => {
  ready = true;
  console.log("✅ WhatsApp bot ready");
});
client.on("auth_failure", (m) => console.error("Auth failure:", m));
client.on("disconnected", (r) => {
  ready = false;
  console.warn("Disconnected:", r);
});
client.initialize();

const app = express();
app.use(cors());
app.use(express.json({ limit: "100kb" }));

const auth = (req, res, next) => {
  if ((req.headers["x-bot-secret"] || "") !== BOT_SECRET)
    return res.status(401).json({ error: "unauthorized" });
  next();
};

app.get("/health", (_req, res) => res.json({ ok: true, ready }));

app.post("/send", auth, async (req, res) => {
  try {
    if (!ready) return res.status(503).json({ error: "bot not ready" });
    const { phone, message } = req.body || {};
    if (!phone || !message)
      return res.status(400).json({ error: "phone and message required" });
    const digits = String(phone).replace(/\D/g, "");
    if (!digits) return res.status(400).json({ error: "invalid phone" });
    const chatId = digits + "@c.us";
    const result = await client.sendMessage(chatId, message);
    res.json({ ok: true, id: result?.id?._serialized });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: e.message });
  }
});

app.listen(PORT, () => console.log("HTTP on :" + PORT));
