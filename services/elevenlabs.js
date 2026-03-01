// ============================================================
// services/elevenlabs.js — ElevenLabs Scribe API (STT)
// Transcriere audio în limba română cu speaker diarization
// ============================================================

const axios = require('axios');
const FormData = require('form-data');

const ELEVENLABS_API_URL = 'https://api.elevenlabs.io/v1/speech-to-text';

/**
 * Transcrie audio cu ElevenLabs Scribe
 * - Model: scribe_v1 (suport nativ română)
 * - Speaker diarization activat
 * - Timestamps la nivel de cuvânt
 *
 * @param {Buffer} audioBuffer - Fișierul WAV
 * @returns {Object} Transcript cu utterances, words, language
 *
 * Response structure:
 * {
 *   language_code: "ro",
 *   language_probability: 0.98,
 *   text: "Bună ziua, cu ce vă pot ajuta?...",
 *   words: [{ text, start, end, type, speaker_id }, ...],
 *   utterances: [{ text, start, end, speaker_id }, ...]
 * }
 */
async function transcribe(audioBuffer) {
  const form = new FormData();

  form.append('file', audioBuffer, {
    filename: 'recording.wav',
    contentType: 'audio/wav'
  });
  form.append('model_id', 'scribe_v1');
  form.append('language_code', 'ro');
  form.append('diarize', 'true');
  form.append('tag_audio_events', 'true');
  form.append('timestamps_granularity', 'word');

  const response = await axios.post(ELEVENLABS_API_URL, form, {
    headers: {
      'xi-api-key': process.env.ELEVENLABS_API_KEY,
      ...form.getHeaders()
    },
    timeout: 300000, // 5 min (apeluri lungi pot dura)
    maxBodyLength: Infinity,
    maxContentLength: Infinity
  });

  return response.data;
}

module.exports = { transcribe };
