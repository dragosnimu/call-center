// ============================================================
// app.js — Call Center Pipeline Server
// Twilio WebPhone + ElevenLabs + Claude AI
// SC CRYPTOITDATA SRL — 2026
// ============================================================

require('dotenv').config();
const express = require('express');
const twilio = require('twilio');
const { generateIncomingTwiML, generateOutboundTwiML } = require('./twiml');
const { processRecording } = require('./pipeline');
const logger = require('./logger');

const app = express();
app.use(express.urlencoded({ extended: false }));
app.use(express.json());
app.use(express.static('public'));

// ---- 1. Softphone Token Endpoint ----
app.get('/token', (req, res) => {
  const identity = req.query.identity || 'agent_1';

  const AccessToken = twilio.jwt.AccessToken;
  const VoiceGrant = AccessToken.VoiceGrant;

  const token = new AccessToken(
    process.env.TWILIO_ACCOUNT_SID,
    process.env.TWILIO_API_KEY_SID,
    process.env.TWILIO_API_KEY_SECRET,
    { identity, ttl: 3600 }
  );

  token.addGrant(new VoiceGrant({
    outgoingApplicationSid: process.env.TWIML_APP_SID,
    incomingAllow: true
  }));

  logger.info(`Token generated for: ${identity}`);
  res.json({ token: token.toJwt(), identity });
});

// ---- 2. Incoming Call Webhook ----
app.post('/incoming', (req, res) => {
  logger.info(`Incoming call from: ${req.body.From} to: ${req.body.To}`);
  const twiml = generateIncomingTwiML(req.body);
  res.type('text/xml').send(twiml);
});

// ---- 3. Recording Complete Webhook ----
app.post('/recording', async (req, res) => {
  res.status(200).send('OK');

  const { CallSid, RecordingSid, RecordingDuration } = req.body;
  logger.info(`Recording complete: ${RecordingSid} (${RecordingDuration}s) for call ${CallSid}`);

  try {
    await processRecording(req.body);
    logger.info(`[Pipeline] SUCCESS: ${CallSid}`);
  } catch (err) {
    logger.error(`[Pipeline] FAIL: ${CallSid} — ${err.message}`);
    logger.error(err.stack);
  }
});

// ---- 4. Outbound Call TwiML ----
app.post('/outbound', (req, res) => {
  const to = req.body.To;
  logger.info(`Outbound call to: ${to}`);
  const twiml = generateOutboundTwiML(to);
  res.type('text/xml').send(twiml);
});

// ---- 5. Health Check ----
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
    memory: Math.round(process.memoryUsage().rss / 1024 / 1024) + ' MB'
  });
});

// ---- Start Server ----
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  logger.info(`=== Call Center Server started on port ${PORT} ===`);
  logger.info(`Softphone UI: http://localhost:${PORT}`);
  logger.info(`Incoming webhook: ${process.env.BASE_URL}/incoming`);
  logger.info(`Recording webhook: ${process.env.BASE_URL}/recording`);
});
