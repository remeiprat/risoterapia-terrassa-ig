/**
 * Client per a Google Sheets mitjançant Google Apps Script (Web App gratuïta)
 * Usa Content-Type: text/plain a POST per evitar errors de CORS preflight.
 */

export const SHEET_NAMES = {
  IDEES: 'Idees_i_Continguts',
  METRIQUES: 'Metriques',
  TENDENCIES: 'Tendencies',
  MEMORIA: 'Memoria_Estrategica'
};

function normalizeGasUrl(url) {
  return String(url || '').trim();
}

function validateGasUrl(url) {
  if (!url) {
    throw new Error('No hi ha cap URL de Google Apps Script configurada.');
  }
  if (url.includes('docs.google.com/spreadsheets')) {
    throw new Error('Has enganxat l\'enllaç del Google Sheet. Cal enganxar l\'URL de l\'Aplicació Web d\'Apps Script (https://script.google.com/macros/s/.../exec).');
  }
  if (url.includes('/dev')) {
    throw new Error('Aquesta és l\'URL de prova (/dev). Cal copiar l\'URL de desplegament que acaba en /exec.');
  }
  if (!url.startsWith('https://script.google.com/macros/s/') && !url.startsWith('https://script.googleusercontent.com/')) {
    throw new Error('L\'URL no té el format correcte d\'Apps Script (ha de començar per https://script.google.com/macros/s/ i acabar en /exec).');
  }
}

async function parseGasResponse(res) {
  const text = await res.text();
  try {
    const data = JSON.parse(text);
    if (!data.ok) {
      throw new Error(data.error || 'Error desconegut a Google Apps Script.');
    }
    return data;
  } catch (err) {
    if (err instanceof SyntaxError) {
      if (text.includes('Script function not found: doGet') || text.includes('Script function not found: doPost')) {
        throw new Error('L\'Apps Script desplegat no té el codi de Code.gs desat. Torna a Apps Script, comprova que has desat (Ctrl+S) i fes Desplega -> Gestiona els desplegaments -> Edita -> Nova versió.');
      }
      if (text.includes('accounts.google.com') || text.includes('ServiceLogin')) {
        throw new Error('Google demana inici de sessió. A Apps Script, edita el desplegament i posa "Qui té accés: Qualsevol persona".');
      }
      throw new Error(`Resposta inesperada d'Apps Script (HTTP ${res.status}). Revisa que el desplegament tingui "Qui té accés: Qualsevol persona" i la versió nova desada.`);
    }
    throw err;
  }
}

export function isSheetsConfigured(settings) {
  const url = normalizeGasUrl(settings?.gasUrl);
  return (url.startsWith('https://script.google.com/macros/s/') || url.startsWith('https://script.googleusercontent.com/')) && !url.includes('/dev');
}

async function gasGet(settings, params = {}) {
  const baseUrl = normalizeGasUrl(settings?.gasUrl);
  validateGasUrl(baseUrl);

  const url = new URL(baseUrl);
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') {
      url.searchParams.set(k, String(v));
    }
  });
  url.searchParams.set('_ts', String(Date.now()));
  if (settings?.gasToken) {
    url.searchParams.set('token', settings.gasToken.trim());
  }

  let res;
  try {
    res = await fetch(url.toString(), {
      method: 'GET',
      redirect: 'follow'
    });
  } catch (_) {
    throw new Error('Connexió bloquejada per Google (CORS). Revisa a Apps Script que el desplegament tingui "Qui té accés: Qualsevol persona", estigui publicat amb "Nova versió" i l\'URL acabi en /exec.');
  }

  if (!res.ok) {
    throw new Error(`Error de connexió amb Google Sheets (HTTP ${res.status}).`);
  }

  return parseGasResponse(res);
}

async function gasPost(settings, body = {}) {
  const baseUrl = normalizeGasUrl(settings?.gasUrl);
  validateGasUrl(baseUrl);

  const payload = { ...body };
  if (settings?.gasToken) {
    payload.token = settings.gasToken.trim();
  }

  let res;
  try {
    res = await fetch(baseUrl, {
      method: 'POST',
      redirect: 'follow',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8'
      },
      body: JSON.stringify(payload)
    });
  } catch (_) {
    throw new Error('Error enviant dades a Google Sheets (CORS). Comprova que a Apps Script el desplegament tingui "Qui té accés: Qualsevol persona".');
  }

  if (!res.ok) {
    throw new Error(`Error escrivint a Google Sheets (HTTP ${res.status}).`);
  }

  return parseGasResponse(res);
}

export async function testSheetsConnection(settings) {
  return gasGet(settings, { action: 'ping' });
}

export async function initSheets(settings) {
  return gasPost(settings, { action: 'init' });
}

export async function syncAllFromSheets(settings) {
  const res = await gasGet(settings, { action: 'syncAll' });
  return res.data;
}

export async function createSheetRow(settings, sheet, row) {
  return gasPost(settings, { action: 'create', sheet, row });
}

export async function bulkCreateSheetRows(settings, sheet, rows) {
  return gasPost(settings, { action: 'bulkCreate', sheet, rows });
}

export async function updateSheetRow(settings, sheet, { id, _rowIndex, row }) {
  return gasPost(settings, { action: 'update', sheet, id, _rowIndex, row });
}

export async function deleteSheetRow(settings, sheet, { id, _rowIndex }) {
  return gasPost(settings, { action: 'delete', sheet, id, _rowIndex });
}
