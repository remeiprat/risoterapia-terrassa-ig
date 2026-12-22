/**
 * ============================================================================
 * @risoterapia.terrassa — Backend Google Apps Script (Base de dades gratuïta)
 * ============================================================================
 * Proporciona una API JSON (GET i POST) sobre Google Sheets amb CRUD complet
 * per a les 4 pestanyes obligatòries:
 *   1. Idees_i_Continguts
 *   2. Metriques
 *   3. Tendencies
 *   4. Memoria_Estrategica
 *
 * COM DESPLEGAR-HO:
 *   1. Obre el teu Google Sheet -> Extensions -> Apps Script.
 *   2. Esborra el contingut inicial i enganxa aquest fitxer complet.
 *   3. Desa (Ctrl+S).
 *   4. Desplega -> Nou desplegament -> Aplicació web:
 *      - Executa com a: Jo (el teu compte)
 *      - Qui té accés: Qualsevol persona
 *   5. Copia l'URL de l'aplicació web i enganxa'l a Configuració de la PWA.
 *
 * SEGURETAT OPCIONAL:
 *   Si vols afegir una clau compartida (token), ves a Configuració del projecte
 *   d'Apps Script -> Propietats de l'script -> Afegeix la propietat:
 *     Clau: API_TOKEN
 *     Valor: la-teva-clau-secreta
 *   I posa exactament la mateixa clau a Configuració de l'app.
 */

var APP_VERSION = '1.0.0';

var SHEET_SCHEMAS = {
  Idees_i_Continguts: [
    'ID',
    'Data prevista',
    'Format',
    'Títol/Tema',
    'Justificació estratègica',
    'Estat',
    'Guió',
    'Copy',
    'CTA',
    'Kit_Canva',
    'Enllaç_Plantilla'
  ],
  Metriques: [
    'ID_Contingut',
    'Data_Publicació',
    'Abast',
    'Comparticions',
    'Guardats',
    'Comentaris',
    'Likes',
    'Nous_Seguidors',
    'Notes'
  ],
  Tendencies: [
    'Data',
    'Tendència',
    'Font_Real',
    'Aplicació_Risoterapia'
  ],
  Memoria_Estrategica: [
    'Data',
    'Aprenentatge',
    'Acció_Recomanada',
    'Activa'
  ]
};

/**
 * Afegeix un menú propi a Google Sheets per inicialitzar les pestanyes amb un clic.
 */
function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('Risoteràpia Terrassa')
    .addItem('Inicialitzar les 4 pestanyes', 'setupSheetsFromMenu')
    .addToUi();
}

function setupSheetsFromMenu() {
  var result = ensureAllSheets();
  SpreadsheetApp.getUi().alert(
    'Configuració completada!\n\nPestanyes preparades: ' + result.sheets.join(', ')
  );
}

/**
 * Crea totes les pestanyes que faltin amb les capçaleres exactes i format llegible.
 */
function ensureAllSheets() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var created = [];
  var existing = [];

  Object.keys(SHEET_SCHEMAS).forEach(function (sheetName) {
    var headers = SHEET_SCHEMAS[sheetName];
    var sheet = ss.getSheetByName(sheetName);
    if (!sheet) {
      sheet = ss.insertSheet(sheetName);
      created.push(sheetName);
    } else {
      existing.push(sheetName);
    }

    var currentLastRow = sheet.getLastRow();
    if (currentLastRow === 0) {
      sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
      var headerRange = sheet.getRange(1, 1, 1, headers.length);
      headerRange
        .setBackground('#0F5C5C')
        .setFontColor('#FFFFFF')
        .setFontWeight('bold')
        .setWrap(true);
      sheet.setFrozenRows(1);
      for (var c = 1; c <= headers.length; c++) {
        sheet.setColumnWidth(c, c === 1 ? 130 : 210);
      }
    }
  });

  return {
    ok: true,
    created: created,
    existing: existing,
    sheets: Object.keys(SHEET_SCHEMAS)
  };
}

/**
 * Verifica el token opcional si API_TOKEN està configurat a Propietats de l'script.
 */
function verifyToken(providedToken) {
  var expected = PropertiesService.getScriptProperties().getProperty('API_TOKEN');
  if (!expected) {
    return true;
  }
  return String(providedToken || '') === String(expected);
}

/**
 * Resposta JSON estàndard.
 * Nota CORS: Google Apps Script retorna capçaleres CORS vàlides automàticament
 * per a peticions GET i peticions POST simples (Content-Type: text/plain).
 */
function jsonResponse(payload) {
  return ContentService
    .createTextOutput(JSON.stringify(payload))
    .setMimeType(ContentService.MimeType.JSON);
}

/**
 * Llegeix totes les files d'una pestanya i les converteix en objectes.
 */
function readSheetRows(sheetName) {
  if (!SHEET_SCHEMAS[sheetName]) {
    throw new Error('Pestanya no vàlida: ' + sheetName);
  }
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(sheetName);
  if (!sheet) {
    ensureAllSheets();
    sheet = ss.getSheetByName(sheetName);
  }

  var headers = SHEET_SCHEMAS[sheetName];
  var lastRow = sheet.getLastRow();
  if (lastRow < 2) {
    return [];
  }

  var values = sheet.getRange(2, 1, lastRow - 1, headers.length).getValues();
  var rows = [];
  for (var i = 0; i < values.length; i++) {
    var rowArr = values[i];
    var isEmpty = rowArr.every(function (cell) {
      return cell === '' || cell === null || cell === undefined;
    });
    if (isEmpty) continue;

    var obj = { _rowIndex: i + 2 };
    for (var j = 0; j < headers.length; j++) {
      var val = rowArr[j];
      if (val instanceof Date) {
        obj[headers[j]] = Utilities.formatDate(
          val,
          Session.getScriptTimeZone(),
          'yyyy-MM-dd'
        );
      } else {
        obj[headers[j]] = val;
      }
    }
    rows.push(obj);
  }
  return rows;
}

/**
 * Converteix un objecte fila en array ordenat segons l'esquema de la pestanya.
 */
function objectToRowArray(sheetName, rowObj) {
  var headers = SHEET_SCHEMAS[sheetName];
  return headers.map(function (col) {
    var val = rowObj[col];
    if (val === undefined || val === null) return '';
    if (typeof val === 'object') return JSON.stringify(val);
    return val;
  });
}

/**
 * Cerca la fila exacta per ID (a Idees_i_Continguts) o per _rowIndex.
 */
function findRowNumber(sheet, sheetName, id, rowIndex) {
  if (sheetName === 'Idees_i_Continguts' && id) {
    var lastRow = sheet.getLastRow();
    if (lastRow >= 2) {
      var ids = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
      for (var i = 0; i < ids.length; i++) {
        if (String(ids[i][0]) === String(id)) {
          return i + 2;
        }
      }
    }
  }
  if (rowIndex && Number(rowIndex) >= 2 && Number(rowIndex) <= sheet.getLastRow()) {
    return Number(rowIndex);
  }
  return -1;
}

/**
 * Endpoint GET:
 *  - ?action=ping
 *  - ?action=syncAll
 *  - ?action=list&sheet=Idees_i_Continguts
 */
function doGet(e) {
  try {
    var params = (e && e.parameter) ? e.parameter : {};
    if (!verifyToken(params.token)) {
      return jsonResponse({ ok: false, error: 'Token no vàlid o absent.' });
    }

    var action = params.action || 'ping';

    if (action === 'ping') {
      return jsonResponse({
        ok: true,
        app: 'risoterapia.terrassa',
        version: APP_VERSION,
        sheets: Object.keys(SHEET_SCHEMAS),
        timestamp: new Date().toISOString()
      });
    }

    if (action === 'syncAll') {
      ensureAllSheets();
      return jsonResponse({
        ok: true,
        data: {
          Idees_i_Continguts: readSheetRows('Idees_i_Continguts'),
          Metriques: readSheetRows('Metriques'),
          Tendencies: readSheetRows('Tendencies'),
          Memoria_Estrategica: readSheetRows('Memoria_Estrategica')
        },
        timestamp: new Date().toISOString()
      });
    }

    if (action === 'list') {
      var sheetName = params.sheet;
      if (!SHEET_SCHEMAS[sheetName]) {
        return jsonResponse({ ok: false, error: 'Pestanya no reconeguda: ' + sheetName });
      }
      return jsonResponse({
        ok: true,
        sheet: sheetName,
        rows: readSheetRows(sheetName),
        timestamp: new Date().toISOString()
      });
    }

    return jsonResponse({ ok: false, error: 'Acció GET no suportada: ' + action });
  } catch (err) {
    return jsonResponse({ ok: false, error: err.message || String(err) });
  }
}

/**
 * Endpoint POST (JSON enviat com a text/plain per evitar preflight CORS):
 *  - action: 'init'
 *  - action: 'create'      { sheet, row }
 *  - action: 'bulkCreate'  { sheet, rows: [...] }
 *  - action: 'update'      { sheet, id?, _rowIndex?, row }
 *  - action: 'delete'      { sheet, id?, _rowIndex? }
 */
function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    var rawBody = (e && e.postData && e.postData.contents) ? e.postData.contents : '{}';
    var body = JSON.parse(rawBody);

    if (!verifyToken(body.token)) {
      return jsonResponse({ ok: false, error: 'Token no vàlid o absent.' });
    }

    var action = body.action;
    if (!action) {
      return jsonResponse({ ok: false, error: 'Falta el camp action.' });
    }

    lock.waitLock(15000);

    if (action === 'init') {
      var initResult = ensureAllSheets();
      return jsonResponse(initResult);
    }

    var sheetName = body.sheet;
    if (!SHEET_SCHEMAS[sheetName]) {
      return jsonResponse({ ok: false, error: 'Pestanya no vàlida: ' + sheetName });
    }

    ensureAllSheets();
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheet = ss.getSheetByName(sheetName);
    var headers = SHEET_SCHEMAS[sheetName];

    if (action === 'create') {
      var rowObj = body.row || {};
      if (sheetName === 'Idees_i_Continguts' && !rowObj.ID) {
        rowObj.ID = 'RT-' + Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyyMMdd-HHmmss');
      }
      var rowArr = objectToRowArray(sheetName, rowObj);
      sheet.appendRow(rowArr);
      var newRowIndex = sheet.getLastRow();
      rowObj._rowIndex = newRowIndex;
      return jsonResponse({
        ok: true,
        sheet: sheetName,
        row: rowObj
      });
    }

    if (action === 'bulkCreate') {
      var rowsInput = Array.isArray(body.rows) ? body.rows : [];
      if (rowsInput.length === 0) {
        return jsonResponse({ ok: true, sheet: sheetName, rows: [] });
      }
      var startRow = sheet.getLastRow() + 1;
      var matrix = rowsInput.map(function (item, idx) {
        if (sheetName === 'Idees_i_Continguts' && !item.ID) {
          item.ID = 'RT-' + Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyyMMdd-HHmmss') + '-' + (idx + 1);
        }
        item._rowIndex = startRow + idx;
        return objectToRowArray(sheetName, item);
      });
      sheet.getRange(startRow, 1, matrix.length, headers.length).setValues(matrix);
      return jsonResponse({
        ok: true,
        sheet: sheetName,
        rows: rowsInput
      });
    }

    if (action === 'update') {
      var targetRow = findRowNumber(sheet, sheetName, body.id || (body.row && body.row.ID), body._rowIndex || (body.row && body.row._rowIndex));
      if (targetRow === -1) {
        return jsonResponse({ ok: false, error: 'No s\'ha trobat la fila a actualitzar.' });
      }
      var currentValues = sheet.getRange(targetRow, 1, 1, headers.length).getValues()[0];
      var merged = {};
      for (var j = 0; j < headers.length; j++) {
        merged[headers[j]] = currentValues[j];
      }
      var patch = body.row || {};
      Object.keys(patch).forEach(function (k) {
        if (headers.indexOf(k) !== -1) {
          merged[k] = patch[k];
        }
      });
      sheet.getRange(targetRow, 1, 1, headers.length).setValues([objectToRowArray(sheetName, merged)]);
      merged._rowIndex = targetRow;
      return jsonResponse({
        ok: true,
        sheet: sheetName,
        row: merged
      });
    }

    if (action === 'delete') {
      var delRow = findRowNumber(sheet, sheetName, body.id, body._rowIndex);
      if (delRow === -1) {
        return jsonResponse({ ok: false, error: 'No s\'ha trobat la fila a eliminar.' });
      }
      sheet.deleteRow(delRow);
      return jsonResponse({
        ok: true,
        sheet: sheetName,
        deletedRow: delRow
      });
    }

    return jsonResponse({ ok: false, error: 'Acció POST no suportada: ' + action });
  } catch (err) {
    return jsonResponse({ ok: false, error: err.message || String(err) });
  } finally {
    try {
      lock.releaseLock();
    } catch (_) {}
  }
}
