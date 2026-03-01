// ============================================================
// services/claude.js — Anthropic Claude API
// Sumarizare structurată + Analiză emoțională
// ============================================================

const axios = require('axios');
const fs = require('fs');
const path = require('path');

const CLAUDE_API_URL = 'https://api.anthropic.com/v1/messages';
const MODEL = 'claude-sonnet-4-5-20250929';

// Încarcă system prompts din fișiere externe (ușor de modificat)
const SUMMARIZE_PROMPT = fs.readFileSync(
  path.join(__dirname, '..', 'prompts', 'summarize.txt'), 'utf8'
);
const SENTIMENT_PROMPT = fs.readFileSync(
  path.join(__dirname, '..', 'prompts', 'sentiment.txt'), 'utf8'
);

/**
 * Apel generic către Claude API
 * @param {string} systemPrompt - System prompt
 * @param {string} userText - Transcriptul formatat
 * @returns {Object} JSON parsat din răspunsul Claude
 */
async function callClaude(systemPrompt, userText) {
  const response = await axios.post(CLAUDE_API_URL, {
    model: MODEL,
    max_tokens: 2000,
    system: systemPrompt,
    messages: [
      { role: 'user', content: userText }
    ]
  }, {
    headers: {
      'x-api-key': process.env.ANTHROPIC_API_KEY,
      'anthropic-version': '2023-06-01',
      'content-type': 'application/json'
    },
    timeout: 60000 // 60s
  });

  const text = response.data.content[0].text;

  // Extrage JSON din răspuns (Claude poate include ```json ... ```)
  const jsonMatch = text.match(/\{[\s\S]*\}/);
  if (!jsonMatch) {
    throw new Error('Claude response does not contain valid JSON');
  }

  return JSON.parse(jsonMatch[0]);
}

/**
 * Sumarizare structurată a transcriptului
 * Returnează: rezumat, categorie, puncte cheie, acțiuni necesare
 */
async function summarize(transcript) {
  return callClaude(SUMMARIZE_PROMPT, transcript);
}

/**
 * Analiză emoțională detaliată
 * Returnează: sentiment general, emoții detectate, scor satisfacție
 */
async function analyzeSentiment(transcript) {
  return callClaude(SENTIMENT_PROMPT, transcript);
}

module.exports = { summarize, analyzeSentiment };
