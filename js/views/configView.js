/**
 * Vista de Configuració:
 *  - Gemini API Key (desada NOMÉS a localStorage, mai al codi font)
 *  - Google Apps Script Web App URL (Google Sheets gratuït)
 *  - Plantilles de Canva pròpies per format
 *  - Còpia de seguretat local JSON
 *  - Transparència de les 6 Normes Ètiques Permanents
 */

import { ETHICAL_RULES, FORMATS, GEMINI_MODELS } from '../config.js';
import { testGeminiConnection } from '../services/geminiService.js';
import { initSheets, testSheetsConnection } from '../services/sheetsService.js';
import { escapeHtml, setButtonLoading, showToast } from '../utils/ui.js';

export function renderConfigView(container, store) {
  const s = store.settings;

  container.innerHTML = `
    <div class="view-header">
      <div>
        <h1>Configuració</h1>
        <p class="muted">Les teves claus es desen únicament al navegador (<code>localStorage</code>) d'aquest dispositiu i no surten mai al codi font.</p>
      </div>
    </div>

    <form id="config-form">
      <section class="card card-teal">
        <h2>1. Motor d'IA: Gemini API (Google AI Studio · Gratuït)</h2>
        <p class="muted small">Activa el Radar de Tendències (Google Search Grounding), el Laboratori d'Idees, l'Estudi de Creació, la lectura de captures (Visió) i el Cervell Estratègic.</p>
        <div class="form-grid">
          <div class="field">
            <label for="cfg-gemini-key">Gemini API Key</label>
            <div style="display:flex;gap:0.4rem;">
              <input type="password" id="cfg-gemini-key" value="${escapeHtml(s.geminiApiKey)}" placeholder="AQ.Ab... o AIzaSy..." autocomplete="off" />
              <button type="button" class="btn btn-secondary btn-sm" id="toggle-key-vis">Mostrar</button>
            </div>
          </div>
          <div class="field">
            <label for="cfg-gemini-model">Model de Gemini</label>
            <select id="cfg-gemini-model">
              ${GEMINI_MODELS.map((m) => `<option value="${escapeHtml(m.id)}" ${s.geminiModel === m.id ? 'selected' : ''}>${escapeHtml(m.label)}</option>`).join('')}
            </select>
          </div>
          <div class="field">
            <label for="cfg-gemini-custom">Model personalitzat (opcional)</label>
            <input type="text" id="cfg-gemini-custom" value="${escapeHtml(s.customGeminiModel || '')}" placeholder="Deixa-ho buit per usar el desplegable" />
          </div>
        </div>
        <button type="button" class="btn btn-secondary btn-sm" id="test-gemini-btn">Provar connexió amb Gemini</button>
      </section>

      <section class="card card-highlight">
        <h2>2. Base de dades: Google Sheets (Google Apps Script)</h2>
        <p class="muted small">Sincronitza automàticament totes les dades entre el mòbil i l'ordinador al teu Google Drive gratuïtament.</p>
        <div class="form-grid">
          <div class="field" style="grid-column:span 2;">
            <label for="cfg-gas-url">URL de l'Aplicació Web (Google Apps Script)</label>
            <input type="url" id="cfg-gas-url" value="${escapeHtml(s.gasUrl)}" placeholder="https://script.google.com/macros/s/.../exec" />
          </div>
          <div class="field">
            <label for="cfg-gas-token">Token secret opcional (només si l'has posat a Apps Script)</label>
            <input type="password" id="cfg-gas-token" value="${escapeHtml(s.gasToken || '')}" placeholder="Opcional" autocomplete="off" />
          </div>
        </div>
        <div style="display:flex;gap:0.5rem;flex-wrap:wrap;">
          <button type="button" class="btn btn-secondary btn-sm" id="test-sheets-btn">Provar connexió Google Sheets</button>
          <button type="button" class="btn btn-secondary btn-sm" id="init-sheets-btn">Crear/Verificar les 4 pestanyes al Sheet</button>
          <button type="button" class="btn btn-ghost btn-sm" id="sync-now-btn">Sincronitzar ara</button>
        </div>
      </section>

      <section class="card">
        <h2>3. Plantilles pròpies de Canva (1 clic des de l'Estudi)</h2>
        <p class="muted small">Enganxa els enllaços de les teves plantilles de Canva per obrir-les directament quan descarreguis el CSV de Creació en bloc.</p>
        <div class="form-grid">
          ${FORMATS.map((fmt) => `
            <div class="field">
              <label for="cfg-canva-${fmt}">Plantilla de ${fmt}</label>
              <input type="url" id="cfg-canva-${fmt}" value="${escapeHtml(s.canvaTemplates?.[fmt] || '')}" placeholder="https://www.canva.com/design/..." />
            </div>
          `).join('')}
        </div>
      </section>

      <div style="margin-bottom:1.5rem;">
        <button type="submit" class="btn btn-primary">Desar tota la configuració</button>
      </div>
    </form>

    <section class="card">
      <h2>4. Còpia de seguretat local (JSON)</h2>
      <p class="muted small">Pots exportar totes les dades locals o restaurar una còpia en qualsevol moment.</p>
      <div style="display:flex;gap:0.55rem;flex-wrap:wrap;">
        <button type="button" class="btn btn-secondary btn-sm" id="export-backup-btn">Exportar còpia JSON</button>
        <label class="btn btn-secondary btn-sm" style="cursor:pointer;">
          Importar còpia JSON
          <input type="file" id="import-backup-input" accept=".json,application/json" style="display:none;" />
        </label>
      </div>
    </section>

    <section class="card">
      <h2>5. Normes ètiques permanents (no negociables)</h2>
      <p class="muted small">Aquestes 6 regles s'injecten automàticament al <em>System Prompt</em> de totes les crides a Gemini i regulen el flux de la interfície.</p>
      <div class="rules-grid">
        ${ETHICAL_RULES.map((r) => `
          <div class="rule-item">
            <strong>${r.id}. ${escapeHtml(r.title)}</strong>
            <div class="small muted">${escapeHtml(r.description)}</div>
          </div>
        `).join('')}
      </div>
    </section>
  `;

  function collectSettingsFromForm() {
    const canvaTemplates = {};
    FORMATS.forEach((fmt) => {
      canvaTemplates[fmt] = container.querySelector(`#cfg-canva-${fmt}`).value.trim();
    });
    return {
      geminiApiKey: container.querySelector('#cfg-gemini-key').value.trim(),
      geminiModel: container.querySelector('#cfg-gemini-model').value,
      customGeminiModel: container.querySelector('#cfg-gemini-custom').value.trim(),
      gasUrl: container.querySelector('#cfg-gas-url').value.trim(),
      gasToken: container.querySelector('#cfg-gas-token').value.trim(),
      canvaTemplates
    };
  }

  container.querySelector('#toggle-key-vis').addEventListener('click', (e) => {
    const inp = container.querySelector('#cfg-gemini-key');
    const showing = inp.type === 'text';
    inp.type = showing ? 'password' : 'text';
    e.target.textContent = showing ? 'Mostrar' : 'Amagar';
  });

  container.querySelector('#config-form').addEventListener('submit', (e) => {
    e.preventDefault();
    store.saveSettings(collectSettingsFromForm());
    showToast('Configuració desada al dispositiu!', 'success');
  });

  const testGeminiBtn = container.querySelector('#test-gemini-btn');
  testGeminiBtn.addEventListener('click', async () => {
    const current = collectSettingsFromForm();
    store.saveSettings(current);
    setButtonLoading(testGeminiBtn, true, 'Provant Gemini...');
    try {
      const res = await testGeminiConnection(current);
      showToast(`OK (${res.model}): ${res.message}`, 'success', 5000);
    } catch (err) {
      showToast(err.message, 'error', 5500);
    } finally {
      setButtonLoading(testGeminiBtn, false);
    }
  });

  const testSheetsBtn = container.querySelector('#test-sheets-btn');
  testSheetsBtn.addEventListener('click', async () => {
    const current = collectSettingsFromForm();
    store.saveSettings(current);
    setButtonLoading(testSheetsBtn, true, 'Provant Google Sheets...');
    try {
      const res = await testSheetsConnection(current);
      showToast(`Google Sheets connectat! (v${res.version})`, 'success');
    } catch (err) {
      showToast(err.message, 'error', 5500);
    } finally {
      setButtonLoading(testSheetsBtn, false);
    }
  });

  const initSheetsBtn = container.querySelector('#init-sheets-btn');
  initSheetsBtn.addEventListener('click', async () => {
    const current = collectSettingsFromForm();
    store.saveSettings(current);
    setButtonLoading(initSheetsBtn, true, 'Inicialitzant pestanyes...');
    try {
      const res = await initSheets(current);
      showToast(`Pestanyes preparades: ${(res.sheets || []).join(', ')}`, 'success', 5000);
    } catch (err) {
      showToast(err.message, 'error', 5500);
    } finally {
      setButtonLoading(initSheetsBtn, false);
    }
  });

  const syncNowBtn = container.querySelector('#sync-now-btn');
  syncNowBtn.addEventListener('click', async () => {
    const current = collectSettingsFromForm();
    store.saveSettings(current);
    setButtonLoading(syncNowBtn, true, 'Sincronitzant...');
    try {
      await store.syncFromSheets();
      showToast('Dades sincronitzades des de Google Sheets!', 'success');
    } catch (err) {
      showToast(err.message, 'error', 5500);
    } finally {
      setButtonLoading(syncNowBtn, false);
    }
  });

  container.querySelector('#export-backup-btn').addEventListener('click', () => {
    const json = store.exportBackupJson();
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `backup-risoterapia-terrassa-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast('Còpia JSON descarregada!', 'success');
  });

  const importInput = container.querySelector('#import-backup-input');
  importInput.addEventListener('change', async () => {
    const file = importInput.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      store.importBackupJson(text);
      showToast('Còpia local restaurada correctament!', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      importInput.value = '';
    }
  });
}
