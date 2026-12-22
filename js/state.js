/**
 * Estat centralitzat de l'aplicació amb persistència local + sincronització Google Sheets
 * i aplicació estricta del flux d'aprovació Human-in-the-Loop.
 */

import {
  ALLOWED_TRANSITIONS,
  DEFAULT_SETTINGS,
  DEPRECATED_GEMINI_MODELS,
  STORAGE_KEYS,
  generateIdeaId,
  todayISO
} from './config.js';
import {
  SHEET_NAMES,
  bulkCreateSheetRows,
  createSheetRow,
  deleteSheetRow,
  isSheetsConfigured,
  syncAllFromSheets,
  updateSheetRow
} from './services/sheetsService.js';
import { isRuleActive } from './services/geminiService.js';

function loadJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (_) {
    return fallback;
  }
}

function saveJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (_) {}
}

class AppStore {
  constructor() {
    const savedSettings = loadJson(STORAGE_KEYS.SETTINGS, {});
    const migratedModel = DEPRECATED_GEMINI_MODELS.includes(savedSettings.geminiModel)
      ? DEFAULT_SETTINGS.geminiModel
      : (savedSettings.geminiModel || DEFAULT_SETTINGS.geminiModel);

    this.settings = {
      ...DEFAULT_SETTINGS,
      ...savedSettings,
      geminiModel: migratedModel,
      canvaTemplates: {
        ...DEFAULT_SETTINGS.canvaTemplates,
        ...(savedSettings.canvaTemplates || {})
      }
    };

    const savedData = loadJson(STORAGE_KEYS.DATA, {});
    this.data = {
      idees: Array.isArray(savedData.idees) ? savedData.idees : [],
      metriques: Array.isArray(savedData.metriques) ? savedData.metriques : [],
      tendencies: Array.isArray(savedData.tendencies) ? savedData.tendencies : [],
      memoria: Array.isArray(savedData.memoria) ? savedData.memoria : []
    };

    this.lastSync = localStorage.getItem(STORAGE_KEYS.LAST_SYNC) || null;
    this.syncState = isSheetsConfigured(this.settings) ? 'ready' : 'local';
    this.syncError = null;
    this.activeRoute = 'dashboard';
    this.selectedIdeaIdForStudio = null;
    this.listeners = new Set();
  }

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  notify() {
    this.listeners.forEach((fn) => fn(this));
  }

  persistLocal() {
    saveJson(STORAGE_KEYS.DATA, this.data);
  }

  saveSettings(patch) {
    this.settings = {
      ...this.settings,
      ...patch,
      canvaTemplates: {
        ...this.settings.canvaTemplates,
        ...(patch.canvaTemplates || {})
      }
    };
    saveJson(STORAGE_KEYS.SETTINGS, this.settings);
    this.syncState = isSheetsConfigured(this.settings) ? 'ready' : 'local';
    this.notify();
  }

  setRoute(route, options = {}) {
    this.activeRoute = route;
    if (options.ideaId) {
      this.selectedIdeaIdForStudio = options.ideaId;
    }
    this.notify();
  }

  getActiveStrategicMemory() {
    return this.data.memoria.filter((m) => isRuleActive(m));
  }

  async syncFromSheets() {
    if (!isSheetsConfigured(this.settings)) {
      this.syncState = 'local';
      this.notify();
      return { ok: false, localOnly: true };
    }

    this.syncState = 'syncing';
    this.syncError = null;
    this.notify();

    try {
      const remote = await syncAllFromSheets(this.settings);
      this.data = {
        idees: remote.Idees_i_Continguts || [],
        metriques: remote.Metriques || [],
        tendencies: remote.Tendencies || [],
        memoria: remote.Memoria_Estrategica || []
      };
      this.persistLocal();
      this.lastSync = new Date().toISOString();
      localStorage.setItem(STORAGE_KEYS.LAST_SYNC, this.lastSync);
      this.syncState = 'synced';
      this.notify();
      return { ok: true };
    } catch (err) {
      this.syncState = 'error';
      this.syncError = err.message;
      this.notify();
      throw err;
    }
  }

  // ---- IDEES I CONTINGUTS ----

  async addIdea(partial) {
    const row = {
      ID: partial.ID || generateIdeaId(),
      'Data prevista': partial['Data prevista'] || '',
      Format: partial.Format || 'Carrusel',
      'Títol/Tema': partial['Títol/Tema'] || '',
      'Justificació estratègica': partial['Justificació estratègica'] || '',
      // Regla Human-in-the-Loop: tota idea nova entra SEMPRE com a Proposta
      Estat: 'Proposta',
      'Guió': partial['Guió'] || '',
      Copy: partial.Copy || '',
      CTA: partial.CTA || '',
      Kit_Canva: partial.Kit_Canva || '',
      'Enllaç_Plantilla': partial['Enllaç_Plantilla'] || (this.settings.canvaTemplates?.[partial.Format] || '')
    };

    if (isSheetsConfigured(this.settings)) {
      const res = await createSheetRow(this.settings, SHEET_NAMES.IDEES, row);
      this.data.idees.push(res.row || row);
    } else {
      this.data.idees.push(row);
    }
    this.persistLocal();
    this.notify();
    return row;
  }

  async bulkAddIdeas(partials) {
    const rows = partials.map((partial) => ({
      ID: partial.ID || generateIdeaId(),
      'Data prevista': partial['Data prevista'] || '',
      Format: partial.Format || 'Carrusel',
      'Títol/Tema': partial['Títol/Tema'] || '',
      'Justificació estratègica': partial['Justificació estratègica'] || '',
      Estat: 'Proposta',
      'Guió': partial['Guió'] || '',
      Copy: partial.Copy || '',
      CTA: partial.CTA || '',
      Kit_Canva: partial.Kit_Canva || '',
      'Enllaç_Plantilla': partial['Enllaç_Plantilla'] || (this.settings.canvaTemplates?.[partial.Format] || '')
    }));

    if (isSheetsConfigured(this.settings)) {
      const res = await bulkCreateSheetRows(this.settings, SHEET_NAMES.IDEES, rows);
      this.data.idees.push(...(res.rows || rows));
    } else {
      this.data.idees.push(...rows);
    }
    this.persistLocal();
    this.notify();
    return rows;
  }

  async updateIdea(id, patch) {
    const idx = this.data.idees.findIndex((i) => String(i.ID) === String(id));
    if (idx === -1) throw new Error('Idea no trobada.');

    const updated = { ...this.data.idees[idx], ...patch };
    if (isSheetsConfigured(this.settings)) {
      const res = await updateSheetRow(this.settings, SHEET_NAMES.IDEES, {
        id: updated.ID,
        _rowIndex: updated._rowIndex,
        row: updated
      });
      this.data.idees[idx] = res.row || updated;
    } else {
      this.data.idees[idx] = updated;
    }
    this.persistLocal();
    this.notify();
    return this.data.idees[idx];
  }

  /**
   * Canvi d'estat estricte (Human-in-the-Loop)
   */
  async transitionIdeaStatus(id, newStatus, { confirmedByUser = false } = {}) {
    const idea = this.data.idees.find((i) => String(i.ID) === String(id));
    if (!idea) throw new Error('No s\'ha trobat el contingut.');

    const current = idea.Estat || 'Proposta';
    const allowed = ALLOWED_TRANSITIONS[current] || [];
    if (!allowed.includes(newStatus)) {
      throw new Error(`Transició no permesa de "${current}" a "${newStatus}". Cal seguir el flux d'aprovació.`);
    }

    if ((newStatus === 'Aprovada per publicar' || newStatus === 'Publicada') && !confirmedByUser) {
      throw new Error('Aquesta acció requereix aprovació expressa confirmada per la persona usuària.');
    }

    return this.updateIdea(id, { Estat: newStatus });
  }

  async deleteIdea(id) {
    const idx = this.data.idees.findIndex((i) => String(i.ID) === String(id));
    if (idx === -1) return;
    const target = this.data.idees[idx];
    if (isSheetsConfigured(this.settings)) {
      await deleteSheetRow(this.settings, SHEET_NAMES.IDEES, {
        id: target.ID,
        _rowIndex: target._rowIndex
      });
    }
    this.data.idees.splice(idx, 1);
    this.persistLocal();
    this.notify();
  }

  // ---- MÈTRIQUES ----

  async addMetric(partial) {
    const row = {
      ID_Contingut: partial.ID_Contingut || '',
      'Data_Publicació': partial['Data_Publicació'] || todayISO(),
      Abast: Number(partial.Abast) || 0,
      Comparticions: Number(partial.Comparticions) || 0,
      Guardats: Number(partial.Guardats) || 0,
      Comentaris: Number(partial.Comentaris) || 0,
      Likes: Number(partial.Likes) || 0,
      Nous_Seguidors: Number(partial.Nous_Seguidors) || 0,
      Notes: partial.Notes || ''
    };

    if (isSheetsConfigured(this.settings)) {
      const res = await createSheetRow(this.settings, SHEET_NAMES.METRIQUES, row);
      this.data.metriques.push(res.row || row);
    } else {
      row._localId = `M-${Date.now()}`;
      this.data.metriques.push(row);
    }
    this.persistLocal();
    this.notify();
    return row;
  }

  async bulkAddMetrics(list) {
    const rows = list.map((partial, i) => ({
      ID_Contingut: partial.ID_Contingut || '',
      'Data_Publicació': partial['Data_Publicació'] || todayISO(),
      Abast: Number(partial.Abast) || 0,
      Comparticions: Number(partial.Comparticions) || 0,
      Guardats: Number(partial.Guardats) || 0,
      Comentaris: Number(partial.Comentaris) || 0,
      Likes: Number(partial.Likes) || 0,
      Nous_Seguidors: Number(partial.Nous_Seguidors) || 0,
      Notes: partial.Notes || '',
      _localId: `M-${Date.now()}-${i}`
    }));

    if (isSheetsConfigured(this.settings)) {
      const res = await bulkCreateSheetRows(this.settings, SHEET_NAMES.METRIQUES, rows);
      this.data.metriques.push(...(res.rows || rows));
    } else {
      this.data.metriques.push(...rows);
    }
    this.persistLocal();
    this.notify();
    return rows;
  }

  async deleteMetric(index) {
    const target = this.data.metriques[index];
    if (!target) return;
    if (isSheetsConfigured(this.settings) && target._rowIndex) {
      await deleteSheetRow(this.settings, SHEET_NAMES.METRIQUES, { _rowIndex: target._rowIndex });
      await this.syncFromSheets();
      return;
    }
    this.data.metriques.splice(index, 1);
    this.persistLocal();
    this.notify();
  }

  // ---- TENDÈNCIES ----

  async addTrend(partial) {
    const row = {
      Data: partial.Data || todayISO(),
      'Tendència': partial['Tendència'] || '',
      Font_Real: partial.Font_Real || '',
      'Aplicació_Risoterapia': partial['Aplicació_Risoterapia'] || ''
    };

    if (isSheetsConfigured(this.settings)) {
      const res = await createSheetRow(this.settings, SHEET_NAMES.TENDENCIES, row);
      this.data.tendencies.push(res.row || row);
    } else {
      this.data.tendencies.push(row);
    }
    this.persistLocal();
    this.notify();
    return row;
  }

  // ---- MEMÒRIA ESTRATÈGICA ----

  async addMemoryRule(partial) {
    const row = {
      Data: partial.Data || todayISO(),
      Aprenentatge: partial.Aprenentatge || '',
      'Acció_Recomanada': partial['Acció_Recomanada'] || '',
      Activa: partial.Activa === false ? 'NO' : 'SI'
    };

    if (isSheetsConfigured(this.settings)) {
      const res = await createSheetRow(this.settings, SHEET_NAMES.MEMORIA, row);
      this.data.memoria.push(res.row || row);
    } else {
      this.data.memoria.push(row);
    }
    this.persistLocal();
    this.notify();
    return row;
  }

  async toggleMemoryRule(index) {
    const target = this.data.memoria[index];
    if (!target) return;
    const nextActive = isRuleActive(target) ? 'NO' : 'SI';
    const updated = { ...target, Activa: nextActive };

    if (isSheetsConfigured(this.settings) && target._rowIndex) {
      const res = await updateSheetRow(this.settings, SHEET_NAMES.MEMORIA, {
        _rowIndex: target._rowIndex,
        row: updated
      });
      this.data.memoria[index] = res.row || updated;
    } else {
      this.data.memoria[index] = updated;
    }
    this.persistLocal();
    this.notify();
  }

  async deleteMemoryRule(index) {
    const target = this.data.memoria[index];
    if (!target) return;
    if (isSheetsConfigured(this.settings) && target._rowIndex) {
      await deleteSheetRow(this.settings, SHEET_NAMES.MEMORIA, { _rowIndex: target._rowIndex });
      await this.syncFromSheets();
      return;
    }
    this.data.memoria.splice(index, 1);
    this.persistLocal();
    this.notify();
  }

  exportBackupJson() {
    return JSON.stringify(
      {
        exportedAt: new Date().toISOString(),
        app: '@risoterapia.terrassa',
        data: this.data
      },
      null,
      2
    );
  }

  importBackupJson(jsonText) {
    const parsed = JSON.parse(jsonText);
    const d = parsed.data || parsed;
    if (!d || typeof d !== 'object') {
      throw new Error('Fitxer de còpia de seguretat no vàlid.');
    }
    this.data = {
      idees: Array.isArray(d.idees) ? d.idees : this.data.idees,
      metriques: Array.isArray(d.metriques) ? d.metriques : this.data.metriques,
      tendencies: Array.isArray(d.tendencies) ? d.tendencies : this.data.tendencies,
      memoria: Array.isArray(d.memoria) ? d.memoria : this.data.memoria
    };
    this.persistLocal();
    this.notify();
  }
}

export const store = new AppStore();
