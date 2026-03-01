// ============================================================
// services/drive.js — Google Drive Upload
// Upload audio + transcript + raport HTML
// Folder structure: /CallCenter/YYYY/MM/DD/
// ============================================================

const { google } = require('googleapis');
const { Readable } = require('stream');
const path = require('path');

// Autentificare cu Service Account
const auth = new google.auth.GoogleAuth({
  keyFile: path.join(__dirname, '..', 'credentials', 'google-sa.json'),
  scopes: ['https://www.googleapis.com/auth/drive.file']
});
const drive = google.drive({ version: 'v3', auth });

// Folder root ID (setat în .env) — folderul partajat cu Service Account
const ROOT_FOLDER_ID = process.env.GOOGLE_DRIVE_FOLDER_ID;

/**
 * Uploadează cele 3 fișiere pe Google Drive
 * Creează automat structura de foldere: CallCenter/2026/02/28/
 *
 * @param {Object} params
 * @param {Buffer} params.audio - Fișier WAV
 * @param {string} params.transcript - JSON string
 * @param {string} params.report - HTML string
 * @param {string} params.callSid - ID-ul apelului (pentru naming)
 * @returns {Array} Array de {name, url} pentru fiecare fișier
 */
async function uploadToDrive({ audio, transcript, report, callSid }) {
  const now = new Date();
  const dateStr = now.toISOString().slice(0, 10); // YYYY-MM-DD
  const timeStr = now.toISOString().slice(11, 19).replace(/:/g, ''); // HHMMSS

  // Creează folder structure
  const folderId = await getOrCreateDateFolder(dateStr);

  // Prefix: apel_CAxxxx_20260228_143022
  const prefix = `apel_${callSid}_${dateStr.replace(/-/g, '')}_${timeStr}`;

  // Upload toate 3 fișierele în paralel
  const uploads = await Promise.all([
    uploadFile(folderId, `${prefix}.wav`, audio, 'audio/wav'),
    uploadFile(folderId, `${prefix}_transcript.json`, Buffer.from(transcript, 'utf8'), 'application/json'),
    uploadFile(folderId, `${prefix}_raport.html`, Buffer.from(report, 'utf8'), 'text/html'),
  ]);

  return uploads.map(f => ({
    name: f.name,
    id: f.id,
    url: `https://drive.google.com/file/d/${f.id}/view`
  }));
}

/**
 * Creează sau găsește folder-ul pentru data curentă
 * Structură: ROOT / YYYY / MM / DD
 */
async function getOrCreateDateFolder(dateStr) {
  const [year, month, day] = dateStr.split('-');

  const yearFolder = await getOrCreateFolder(year, ROOT_FOLDER_ID);
  const monthFolder = await getOrCreateFolder(month, yearFolder);
  const dayFolder = await getOrCreateFolder(day, monthFolder);

  return dayFolder;
}

/**
 * Găsește un subfolder după nume, sau îl creează
 */
async function getOrCreateFolder(name, parentId) {
  // Caută folder existent
  const search = await drive.files.list({
    q: `name='${name}' and '${parentId}' in parents and mimeType='application/vnd.google-apps.folder' and trashed=false`,
    fields: 'files(id, name)',
    spaces: 'drive'
  });

  if (search.data.files.length > 0) {
    return search.data.files[0].id;
  }

  // Creează folder nou
  const folder = await drive.files.create({
    requestBody: {
      name,
      mimeType: 'application/vnd.google-apps.folder',
      parents: [parentId]
    },
    fields: 'id'
  });

  return folder.data.id;
}

/**
 * Upload fișier individual pe Google Drive
 */
async function uploadFile(folderId, name, buffer, mimeType) {
  const res = await drive.files.create({
    requestBody: {
      name,
      parents: [folderId]
    },
    media: {
      mimeType,
      body: Readable.from(buffer)
    },
    fields: 'id, name, webViewLink'
  });

  return res.data;
}

module.exports = { uploadToDrive };
