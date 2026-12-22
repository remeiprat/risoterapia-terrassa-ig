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

export function isSheetsConfigured(settings) {
  const url = normalizeGasUrl(settings?.gasUrl);
  return url.startsWith('https://script.google.com/') || url.startsWith('https://script.googleusercontent.com/');
}

async function gasGet(settings, params = {}) {
  const baseUrl = normalizeGasUrl(settings?.gasUrl);
  if (!baseUrl) {
    throw new Error('No hi ha cap URL de Google Apps Script configurada.');
  }
  const url = new URL(baseUrl);
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') {
      url.searchParams.set(k, String(v));
    }
  });
  if (settings?.gasToken) {
    url.searchParams.set('token', settings.gasToken.trim());
  }

  const res = await fetch(url.toString(), {
    method: 'GET',
    redirect: 'follow'
  });

  if (!res.ok) {
    throw new Error(`Error de connexió amb Google Sheets (HTTP ${res.status}).`);
  }

  const data = await res.json();
  if (!data.ok) {
    throw new Error(data.error || 'Error desconegut a Google Apps Script.');
  }
  return data;
}

async function gasPost(settings, body = {}) {
  const baseUrl = normalizeGasUrl(settings?.gasUrl);
  if (!baseUrl) {
    throw new Error('No hi ha cap URL de Google Apps Script configurada.');
  }

  const payload = { ...body };
  if (settings?.gasToken) {
    payload.token = settings.gasToken.trim();
  }

  const res = await fetch(baseUrl, {
    method: 'POST',
    redirect: 'follow',
    headers: {
      'Content-Type': 'text/plain;charset=utf-8'
    },
    body: JSON.stringify(payload)
  });

  if (!res.ok) {
    throw new Error(`Error escrivint a Google Sheets (HTTP ${res.status}).`);
  }

  const data = await res.json();
  if (!data.ok) {
    throw new Error(data.error || 'Error desconegut desant a Google Sheets.');
  }
  return data;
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
