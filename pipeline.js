// ============================================================
// pipeline.js — Pipeline procesare recording
// Download → Transcribe → AI Analysis → Drive → Email
// ============================================================

const { downloadAudio } = require('./services/twilio-dl');
const { transcribe } = require('./services/elevenlabs');
const { summarize, analyzeSentiment } = require('./services/claude');
const { uploadToDrive } = require('./services/drive');
const { sendReport } = require('./services/mailer');
const { buildHTMLReport } = require('./services/report');
const logger = require('./logger');

/**
 * Procesează un recording complet:
 * 1. Download audio WAV de la Twilio
 * 2. Transcriere cu ElevenLabs Scribe (română + diarization)
 * 3. AI: Sumarizare + Analiză emoțională (Claude, în paralel)
 * 4. Upload pe Google Drive (audio + transcript + raport)
 * 5. Trimitere email cu raportul
 */
async function processRecording(data) {
  const {
    RecordingSid,
    RecordingUrl,
    RecordingDuration,
    CallSid,
    From,
    To
  } = data;

  const timestamp = new Date().toISOString();
  const startTime = Date.now();

  // ---- STEP 1: Download audio ----
  logger.info(`[1/6] Downloading audio: ${RecordingSid}`);
  const audioBuffer = await downloadAudio(RecordingUrl + '.wav');
  logger.info(`[1/6] Audio downloaded: ${(audioBuffer.length / 1024 / 1024).toFixed(2)} MB`);

  // ---- STEP 2: Transcribe with ElevenLabs ----
  logger.info(`[2/6] Transcribing with ElevenLabs Scribe...`);
  const transcript = await transcribe(audioBuffer);
  logger.info(`[2/6] Transcription complete: ${transcript.text?.length || 0} chars, language: ${transcript.language_code}`);

  // ---- STEP 3: Format transcript ----
  const formatted = formatTranscript(transcript);
  logger.info(`[3/6] Formatted: ${formatted.lines.length} utterances, ${formatted.stats.agentWords} agent words, ${formatted.stats.clientWords} client words`);

  // ---- STEP 4: AI Processing (parallel) ----
  logger.info(`[4/6] AI processing (summarize + sentiment in parallel)...`);
  const [summary, sentiment] = await Promise.all([
    summarize(formatted.text),
    analyzeSentiment(formatted.text)
  ]);
  logger.info(`[4/6] AI complete — Category: ${summary.categorie}, Satisfaction: ${sentiment.scor_satisfactie_client?.estimat || '?'}/10`);

  // ---- STEP 5: Upload to Google Drive ----
  logger.info(`[5/6] Uploading to Google Drive...`);
  const report = buildHTMLReport({
    meta: { CallSid, From, To, RecordingDuration, timestamp, RecordingSid },
    formatted,
    summary,
    sentiment
  });

  const driveLinks = await uploadToDrive({
    audio: audioBuffer,
    transcript: JSON.stringify({ raw: transcript, formatted: formatted.lines }, null, 2),
    report,
    callSid: CallSid
  });
  logger.info(`[5/6] Drive upload complete: ${driveLinks.length} files`);

  // ---- STEP 6: Send email ----
  logger.info(`[6/6] Sending email report...`);
  await sendReport({
    summary,
    sentiment,
    driveLinks,
    meta: { CallSid, From, To, RecordingDuration, timestamp }
  });

  const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);
  logger.info(`[Pipeline] COMPLETE in ${elapsed}s: ${CallSid}`);
}

/**
 * Formatează transcriptul ElevenLabs în format uman
 * - Mapează speaker_0/speaker_1 la AGENT/CLIENT
 * - Euristica: primul vorbitor = AGENT (agentul salută primul)
 * - Adaugă timestamps [MM:SS]
 */
function formatTranscript(raw) {
  const utterances = raw.utterances || [];
  const speakerMap = {};
  let agentAssigned = false;
  let agentWords = 0;
  let clientWords = 0;

  const lines = utterances.map(u => {
    // Mapare speaker
    if (!speakerMap[u.speaker_id]) {
      if (!agentAssigned) {
        speakerMap[u.speaker_id] = 'AGENT';
        agentAssigned = true;
      } else {
        speakerMap[u.speaker_id] = 'CLIENT';
      }
    }

    const role = speakerMap[u.speaker_id];
    const wordCount = (u.text || '').split(/\s+/).length;
    if (role === 'AGENT') agentWords += wordCount;
    else clientWords += wordCount;

    // Timestamp
    const totalSec = Math.floor(u.start || 0);
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    const ts = String(mins).padStart(2, '0') + ':' + String(secs).padStart(2, '0');

    return `[${ts}] ${role}: ${u.text}`;
  });

  return {
    text: lines.join('\n'),
    lines,
    stats: {
      agentWords,
      clientWords,
      totalUtterances: utterances.length,
      speakerCount: Object.keys(speakerMap).length,
      languageConfidence: raw.language_probability || null
    }
  };
}

module.exports = { processRecording };
