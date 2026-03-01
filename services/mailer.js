// ============================================================
// services/mailer.js — Email notificări cu raport
// Trimitere automată după fiecare apel procesat
// ============================================================

const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.GMAIL_USER,
    pass: process.env.GMAIL_APP_PASSWORD  // App Password, nu parola contului
  }
});

/**
 * Trimite email cu raportul apelului
 * - Subject include categoria și scorul de satisfacție
 * - Dacă scorul < 4, adaugă prefix [!!! URGENT]
 * - Body HTML cu rezumat, sentiment, link-uri Drive
 */
async function sendReport({ summary, sentiment, driveLinks, meta }) {
  const score = sentiment?.scor_satisfactie_client?.estimat || '?';
  const scoreNum = parseInt(score) || 0;
  const color = scoreNum >= 7 ? '#2D8B4E' : scoreNum >= 4 ? '#D4762C' : '#C0392B';
  const urgent = scoreNum > 0 && scoreNum < 4;

  const subject = (urgent ? '[!!! URGENT] ' : '')
    + `[CallCenter] ${summary?.categorie || 'Apel'}`
    + ` | Satisfacție: ${score}/10`
    + ` | ${meta.From}`;

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 700px; margin: 0 auto;">
      <div style="background: #1B3A5C; color: white; padding: 16px 24px; border-radius: 8px 8px 0 0;">
        <h2 style="margin: 0;">📞 Raport Apel Procesat</h2>
        <p style="margin: 4px 0 0; opacity: 0.8; font-size: 14px;">${meta.CallSid} | ${new Date(meta.timestamp).toLocaleString('ro-RO')}</p>
      </div>

      <div style="border: 1px solid #ddd; border-top: none; padding: 24px; border-radius: 0 0 8px 8px;">

        <!-- Metadata -->
        <table style="width: 100%; font-size: 14px; margin-bottom: 20px;">
          <tr><td style="color: #666; width: 120px;">De la:</td><td><strong>${meta.From}</strong></td></tr>
          <tr><td style="color: #666;">Către:</td><td>${meta.To || 'N/A'}</td></tr>
          <tr><td style="color: #666;">Durată:</td><td>${Math.round((meta.RecordingDuration || 0) / 60)} min ${(meta.RecordingDuration || 0) % 60} sec</td></tr>
          <tr><td style="color: #666;">Categorie:</td><td><strong>${summary?.categorie || 'N/A'}</strong></td></tr>
        </table>

        <!-- Scor satisfacție -->
        <div style="text-align: center; padding: 16px; margin: 16px 0; background: ${color}15; border-left: 4px solid ${color}; border-radius: 4px;">
          <span style="font-size: 36px; font-weight: bold; color: ${color};">${score}/10</span>
          <br>
          <span style="color: ${color}; font-size: 14px;">Scor Satisfacție Client</span>
        </div>

        <!-- Rezumat -->
        <h3 style="color: #1B3A5C; border-bottom: 2px solid #2E75B6; padding-bottom: 4px;">📋 Rezumat</h3>
        <p>${summary?.rezumat_executiv || 'N/A'}</p>

        <!-- Puncte cheie -->
        ${summary?.puncte_cheie?.length ? `
          <h3 style="color: #1B3A5C; border-bottom: 2px solid #2E75B6; padding-bottom: 4px;">🔑 Puncte Cheie</h3>
          <ul>${summary.puncte_cheie.map(p => `<li>${p}</li>`).join('')}</ul>
        ` : ''}

        <!-- Acțiuni necesare -->
        ${summary?.actiuni_necesare?.length ? `
          <h3 style="color: #1B3A5C; border-bottom: 2px solid #2E75B6; padding-bottom: 4px;">⚡ Acțiuni Necesare</h3>
          <ul>${summary.actiuni_necesare.map(a =>
            `<li><strong>${a.actiune || a}</strong>${a.responsabil ? ` — ${a.responsabil}` : ''}${a.prioritate ? ` (${a.prioritate})` : ''}</li>`
          ).join('')}</ul>
        ` : ''}

        <!-- Sentiment -->
        <h3 style="color: #1B3A5C; border-bottom: 2px solid #2E75B6; padding-bottom: 4px;">💭 Analiză Emoțională</h3>
        <p>${sentiment?.sentiment_general_client?.explicatie || 'N/A'}</p>

        <!-- Drive Links -->
        ${driveLinks?.length ? `
          <h3 style="color: #1B3A5C; border-bottom: 2px solid #2E75B6; padding-bottom: 4px;">📁 Fișiere Google Drive</h3>
          <ul>${driveLinks.map(l => `<li><a href="${l.url}">${l.name}</a></li>`).join('')}</ul>
        ` : ''}

        <hr style="border: none; border-top: 1px solid #eee; margin: 24px 0;">
        <p style="font-size: 12px; color: #999; text-align: center;">
          Generat automat de sistemul Call Center AI — SC CRYPTOITDATA SRL
        </p>
      </div>
    </div>
  `;

  const mailOptions = {
    from: `"Call Center AI" <${process.env.GMAIL_USER}>`,
    to: process.env.REPORT_EMAIL,
    subject,
    html
  };

  // CC la manager dacă scor < 4 (urgent)
  if (urgent && process.env.MANAGER_EMAIL) {
    mailOptions.cc = process.env.MANAGER_EMAIL;
  }

  await transporter.sendMail(mailOptions);
}

module.exports = { sendReport };
