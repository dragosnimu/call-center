// ============================================================
// twiml.js — Generare TwiML pentru apeluri incoming/outbound
// ============================================================

const twilio = require('twilio');

/**
 * Generează TwiML pentru apeluri incoming
 * - Mesaj de bun venit în română + consimțământ GDPR
 * - Conectare la agentul WebRTC cu recording dual-channel
 * - Fallback dacă agentul nu răspunde
 */
function generateIncomingTwiML(params) {
  const VoiceResponse = twilio.twiml.VoiceResponse;
  const twiml = new VoiceResponse();

  // 1. Mesaj bun venit + consimțământ înregistrare (GDPR)
  twiml.say({
    voice: 'Google.ro-RO-Wavenet-A',
    language: 'ro-RO'
  }, 'Bună ziua și bine ați venit. Vă informăm că acest apel va fi înregistrat în scopul îmbunătățirii serviciilor noastre.');

  // 2. Conectare la agent cu recording dual-channel
  const dial = twiml.dial({
    record: 'record-from-answer-dual',
    recordingStatusCallback: process.env.BASE_URL + '/recording',
    recordingStatusCallbackMethod: 'POST',
    recordingStatusCallbackEvent: 'completed',
    recordingChannels: '2',
    timeout: 20,
    action: process.env.BASE_URL + '/missed'
  });

  // Conectare la agentul WebRTC (identity din Voice JS SDK)
  dial.client('agent_1');

  // 3. Fallback: agentul nu a răspuns
  twiml.say({
    voice: 'Google.ro-RO-Wavenet-A',
    language: 'ro-RO'
  }, 'Ne pare rău, agentul nostru nu este disponibil în acest moment. Vă rugăm să sunați mai târziu sau să lăsați un mesaj.');

  return twiml.toString();
}

/**
 * Generează TwiML pentru apeluri outbound (agent → client)
 * Recording activat automat
 */
function generateOutboundTwiML(toNumber) {
  const VoiceResponse = twilio.twiml.VoiceResponse;
  const twiml = new VoiceResponse();

  twiml.dial({
    callerId: process.env.TWILIO_PHONE_NUMBER,
    record: 'record-from-answer-dual',
    recordingStatusCallback: process.env.BASE_URL + '/recording',
    recordingStatusCallbackMethod: 'POST',
    recordingStatusCallbackEvent: 'completed',
    recordingChannels: '2'
  }).number(toNumber);

  return twiml.toString();
}

module.exports = { generateIncomingTwiML, generateOutboundTwiML };
