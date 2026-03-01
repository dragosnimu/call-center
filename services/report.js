// ============================================================
// services/report.js — Generator raport HTML
// Salvat pe Google Drive pentru fiecare apel
// ============================================================

/**
 * Construiește raportul HTML complet al apelului
 * Include: metadata, scor satisfacție, rezumat, sentiment, transcript
 */
function buildHTMLReport({ meta, formatted, summary, sentiment }) {
  const score = sentiment?.scor_satisfactie_client?.estimat || '?';
  const scoreNum = parseInt(score) || 0;
  const color = scoreNum >= 7 ? '#2D8B4E' : scoreNum >= 4 ? '#D4762C' : '#C0392B';

  const duration = parseInt(meta.RecordingDuration) || 0;
  const durationStr = `${Math.floor(duration / 60)}m ${duration % 60}s`;

  return `<!DOCTYPE html>
<html lang="ro">
<head>
  <meta charset="UTF-8">
  <title>Raport Apel ${meta.CallSid}</title>
  <style>
    body { font-family: Arial, sans-serif; max-width: 800px; margin: 20px auto; color: #333; }
    .header { background: #1B3A5C; color: white; padding: 20px 30px; border-radius: 8px 8px 0 0; }
    .header h1 { margin: 0; font-size: 22px; }
    .header .sub { opacity: 0.8; font-size: 13px; margin-top: 4px; }
    .body { border: 1px solid #ddd; border-top: none; padding: 30px; border-radius: 0 0 8px 8px; }
    .meta-table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
    .meta-table td { padding: 6px 12px; font-size: 14px; }
    .meta-table td:first-child { color: #666; width: 140px; font-weight: bold; }
    .score-box { text-align: center; padding: 20px; margin: 20px 0; border-radius: 8px; }
    .score-num { font-size: 48px; font-weight: bold; }
    h2 { color: #1B3A5C; border-bottom: 3px solid #2E75B6; padding-bottom: 6px; margin-top: 30px; }
    h3 { color: #2E75B6; margin-top: 20px; }
    .emotion-badge { display: inline-block; padding: 4px 12px; border-radius: 16px; font-size: 13px; margin: 3px; }
    .transcript { background: #f8f9fa; border: 1px solid #eee; border-radius: 4px; padding: 16px; font-family: monospace; font-size: 13px; line-height: 1.8; max-height: 400px; overflow-y: auto; }
    .transcript .agent { color: #1B3A5C; font-weight: bold; }
    .transcript .client { color: #C0392B; font-weight: bold; }
    .footer { text-align: center; font-size: 12px; color: #999; margin-top: 30px; padding-top: 16px; border-top: 1px solid #eee; }
  </style>
</head>
<body>
  <div class="header">
    <h1>📞 Raport Apel</h1>
    <div class="sub">${meta.CallSid} | ${new Date(meta.timestamp).toLocaleString('ro-RO')}</div>
  </div>

  <div class="body">
    <table class="meta-table">
      <tr><td>Apelant:</td><td>${meta.From}</td></tr>
      <tr><td>Destinatar:</td><td>${meta.To}</td></tr>
      <tr><td>Durată:</td><td>${durationStr}</td></tr>
      <tr><td>Recording ID:</td><td>${meta.RecordingSid}</td></tr>
      <tr><td>Categorie:</td><td><strong>${summary?.categorie || 'N/A'}</strong></td></tr>
      <tr><td>Rezultat:</td><td>${summary?.rezultat_apel || 'N/A'}</td></tr>
    </table>

    <div class="score-box" style="background: ${color}15; border-left: 5px solid ${color};">
      <div class="score-num" style="color: ${color};">${score}/10</div>
      <div style="color: ${color};">Scor Satisfacție Client Estimat</div>
    </div>

    <h2>📋 Rezumat Executiv</h2>
    <p>${summary?.rezumat_executiv || 'N/A'}</p>

    ${summary?.subiect_principal ? `<p><strong>Subiect principal:</strong> ${summary.subiect_principal}</p>` : ''}

    ${summary?.puncte_cheie?.length ? `
      <h2>🔑 Puncte Cheie</h2>
      <ul>${summary.puncte_cheie.map(p => `<li>${p}</li>`).join('')}</ul>
    ` : ''}

    ${summary?.actiuni_necesare?.length ? `
      <h2>⚡ Acțiuni Necesare</h2>
      <table style="width: 100%; border-collapse: collapse;">
        <tr style="background: #f0f0f0;">
          <th style="text-align: left; padding: 8px;">Acțiune</th>
          <th style="text-align: left; padding: 8px;">Responsabil</th>
          <th style="text-align: left; padding: 8px;">Prioritate</th>
        </tr>
        ${summary.actiuni_necesare.map(a => `
          <tr style="border-bottom: 1px solid #eee;">
            <td style="padding: 8px;">${a.actiune || a}</td>
            <td style="padding: 8px;">${a.responsabil || '-'}</td>
            <td style="padding: 8px;">${a.prioritate || '-'}</td>
          </tr>
        `).join('')}
      </table>
    ` : ''}

    <h2>💭 Analiză Emoțională</h2>
    <p><strong>Sentiment general:</strong> ${sentiment?.sentiment_general_client?.eticheta || 'N/A'}
       (${sentiment?.sentiment_general_client?.scor || '?'}/10)</p>
    <p>${sentiment?.sentiment_general_client?.explicatie || ''}</p>

    ${sentiment?.emotii_detectate_client?.length ? `
      <h3>Emoții Detectate</h3>
      <div>
        ${sentiment.emotii_detectate_client.map(e => {
          const eColor = e.intensitate > 7 ? '#C0392B' : e.intensitate > 4 ? '#D4762C' : '#2D8B4E';
          return `<span class="emotion-badge" style="background: ${eColor}20; color: ${eColor}; border: 1px solid ${eColor}40;">${e.emotie} (${e.intensitate}/10)</span>`;
        }).join('')}
      </div>
    ` : ''}

    ${sentiment?.recomandari_agent?.length ? `
      <h3>Recomandări Agent</h3>
      <ul>${sentiment.recomandari_agent.map(r => `<li>${r}</li>`).join('')}</ul>
    ` : ''}

    <h2>📝 Transcript</h2>
    <div class="transcript">
      ${formatted.lines.map(line => {
        if (line.includes('AGENT:')) return `<div><span class="agent">${line.replace('AGENT:', '<strong>AGENT:</strong>')}</span></div>`;
        if (line.includes('CLIENT:')) return `<div><span class="client">${line.replace('CLIENT:', '<strong>CLIENT:</strong>')}</span></div>`;
        return `<div>${line}</div>`;
      }).join('')}
    </div>

    <p style="font-size: 13px; color: #666; margin-top: 8px;">
      ${formatted.stats.totalUtterances} replici |
      Agent: ${formatted.stats.agentWords} cuvinte |
      Client: ${formatted.stats.clientWords} cuvinte
    </p>

    <div class="footer">
      Generat automat de sistemul Call Center AI<br>
      SC CRYPTOITDATA SRL — ${new Date(meta.timestamp).toLocaleDateString('ro-RO')}
    </div>
  </div>
</body>
</html>`;
}

module.exports = { buildHTMLReport };
