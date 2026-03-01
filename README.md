# 📞 Call Center Digitalizat — Twilio + ElevenLabs + Claude AI

Soluție completă de digitalizare call center: înregistrare apeluri, transcriere automată
în limba română, sumarizare AI, analiză emoțională, stocare Google Drive, notificări email.

**Fără Twilio Flex. Fără n8n. Un singur server Node.js.**

## 🏗️ Arhitectură

```
Client sună → Twilio (+40) → TwiML → Agent WebPhone (browser)
                                         ↓ recording
                                    Pipeline automat:
                                    ElevenLabs (STT RO)
                                    → Claude AI (sumarizare + sentiment)
                                    → Google Drive (stocare)
                                    → Email (notificare)
```

## 💰 Cost: ~64 EUR/lună (1 agent, 4h/zi)

| Componentă | Cost |
|---|---|
| Twilio (telefonie + recording) | 34 EUR |
| ElevenLabs Scribe (transcriere) | 16 EUR |
| Claude API (AI analysis) | 9 EUR |
| Hetzner VPS CX11 | 3.30 EUR |
| Domeniu + backup | 2 EUR |

## 🚀 Setup Rapid (15 minute)

### Prerequisite
- VPS cu Ubuntu 22/24 (minim 2GB RAM)
- Node.js 18+ instalat
- Domeniu cu DNS configurat
- Cont Twilio, ElevenLabs, Anthropic, Google Cloud

### 1. Clone și install
```bash
git clone https://github.com/your-repo/call-center.git
cd call-center
npm install
```

### 2. Configurare
```bash
cp .env.example .env
nano .env  # completează toate credențialele
```

### 3. Google Drive Service Account
```bash
# 1. Google Cloud Console → IAM → Service Accounts → Create
# 2. Descarcă JSON key → salvează ca credentials/google-sa.json
# 3. Google Drive → Creează folder "CallCenter"
# 4. Share folder cu email-ul Service Account
# 5. Copiază Folder ID în .env (GOOGLE_DRIVE_FOLDER_ID)
```

### 4. Twilio Setup
```bash
# 1. Twilio Console → Phone Numbers → Buy (+40 Romania)
# 2. Phone Number → Voice → "A call comes in" → Webhook
#    URL: https://cc.yourdomain.com/incoming (POST)
# 3. Console → API Keys → Create new key → salvează în .env
# 4. Console → Voice → TwiML Apps → Create
#    Request URL: https://cc.yourdomain.com/outbound
#    Salvează SID-ul în .env (TWIML_APP_SID)
```

### 5. Start
```bash
# Development
npm run dev

# Production cu PM2
npm run pm2:start
pm2 save && pm2 startup
```

### 6. Nginx + SSL
```bash
sudo cp nginx/call-center.conf /etc/nginx/sites-available/call-center
sudo ln -s /etc/nginx/sites-available/call-center /etc/nginx/sites-enabled/
sudo certbot --nginx -d cc.yourdomain.com
sudo nginx -t && sudo systemctl reload nginx
```

### 7. Verificare
```bash
curl https://cc.yourdomain.com/health
# {"status":"ok","uptime":42,"memory":"28 MB"}

pm2 logs call-center
# Ar trebui să vezi: "Server started on port 3000"
```

## 📁 Structura Proiect

```
call-center/
├── app.js                  # Server principal Express (4 endpoints)
├── pipeline.js             # Pipeline procesare recording
├── twiml.js                # Generator TwiML (IVR + recording)
├── logger.js               # Winston logger
├── services/
│   ├── twilio-dl.js        # Download audio de la Twilio
│   ├── elevenlabs.js       # ElevenLabs Scribe API (STT RO)
│   ├── claude.js           # Claude API (sumarizare + sentiment)
│   ├── drive.js            # Google Drive upload
│   ├── mailer.js           # Email notificări (nodemailer)
│   └── report.js           # Generator raport HTML
├── public/
│   ├── index.html          # Softphone UI
│   └── phone.js            # Twilio Voice SDK client
├── prompts/
│   ├── summarize.txt       # System prompt sumarizare (RO)
│   └── sentiment.txt       # System prompt sentiment (RO)
├── nginx/
│   └── call-center.conf    # Nginx reverse proxy config
├── credentials/            # (gitignored) Google SA key
├── logs/                   # (gitignored) Application logs
├── .env.example            # Template variabile de mediu
├── .gitignore
├── ecosystem.config.js     # PM2 config
└── package.json
```

## 🔧 Comenzi Utile

```bash
pm2 status              # Status proces
pm2 logs call-center    # Logs real-time
pm2 restart call-center # Restart
pm2 monit               # Monitor CPU/RAM

curl localhost:3000/health  # Health check
```

## 📋 Licență

Proiect privat — SC CRYPTOITDATA SRL, Timișoara, 2026.
