// ============================================================
// services/twilio-dl.js — Download recording audio de la Twilio
// ============================================================

const axios = require('axios');

/**
 * Descarcă fișierul audio WAV de la Twilio
 * Folosește Basic Auth cu Account SID + Auth Token
 * @param {string} url - RecordingUrl + '.wav'
 * @returns {Buffer} Audio buffer
 */
async function downloadAudio(url) {
  const response = await axios.get(url, {
    auth: {
      username: process.env.TWILIO_ACCOUNT_SID,
      password: process.env.TWILIO_AUTH_TOKEN
    },
    responseType: 'arraybuffer',
    timeout: 120000, // 2 min timeout (fișiere mari)
    maxContentLength: 200 * 1024 * 1024 // max 200MB
  });

  return Buffer.from(response.data);
}

module.exports = { downloadAudio };
