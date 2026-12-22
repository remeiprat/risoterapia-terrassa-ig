/**
 * MÒDUL 1: Radar de Tendències (Investigació Real amb Google Search Grounding)
 */

import { todayISO } from '../config.js';
import { researchTrends } from '../services/geminiService.js';
import {
  escapeHtml,
  formatDateCatalan,
  renderFormatBadge,
  setButtonLoading,
  showToast
} from '../utils/ui.js';

let lastResearchResult = null;

export function renderRadarView(container, store) {
  const savedTrends = [...store.data.tendencies].reverse();

  container.innerHTML = `
    <div class="view-header">
      <div>
        <h1>Radar de Tendències</h1>
        <p class="muted">Investigació real en directe amb <strong>Google Search Grounding</strong> de Gemini (mai tendències inventades).</p>
      </div>
    </div>

    <section class="card card-teal">
      <h2>Investigar tendències reals d'Instagram</h2>
      <p class="muted small">Gemini consultarà Google Search en temps real, mostrarà les fonts verificables trobades i valorarà amb rigor si encaixen o no amb <strong>@risoterapia.terrassa</strong>.</p>
      <form id="radar-form" class="form-grid" style="align-items:end;">
        <div class="field" style="grid-column:span 2;margin-bottom:0;">
          <label for="radar-focus">Focus opcional (deixa-ho en blanc per a un radar general)</label>
          <input type="text" id="radar-focus" placeholder="Ex: formats de Reels d'humor blanc quotidià, carrusels compartibles, benestar +55..." />
        </div>
        <div class="field" style="margin-bottom:0;">
          <button type="submit" class="btn btn-accent" id="radar-submit-btn">Investigar tendències reals</button>
        </div>
      </form>
    </section>

    <div id="radar-results-slot">${renderResearchResults(lastResearchResult)}</div>

    <section class="card">
      <h2>Històric de tendències desades (${savedTrends.length})</h2>
      <p class="muted small">Aquest registre alimenta el Laboratori d'Idees i es desa a la pestanya <code>Tendencies</code> de Google Sheets.</p>
      ${savedTrends.length === 0
        ? `<div class="callout">Encara no has desat cap tendència. Executa una investigació a dalt i desa les que t'interessin.</div>`
        : `
          <div class="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Data</th>
                  <th>Tendència</th>
                  <th>Font real</th>
                  <th>Aplicació @risoterapia.terrassa</th>
                </tr>
              </thead>
              <tbody>
                ${savedTrends.map((t) => `
                  <tr>
                    <td style="white-space:nowrap;">${formatDateCatalan(t.Data)}</td>
                    <td><strong>${escapeHtml(t['Tendència'])}</strong></td>
                    <td>${renderSourceLink(t.Font_Real)}</td>
                    <td>${escapeHtml(t['Aplicació_Risoterapia'])}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        `}
    </section>
  `;

  const form = container.querySelector('#radar-form');
  const btn = container.querySelector('#radar-submit-btn');

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const focusTopic = container.querySelector('#radar-focus').value;
    setButtonLoading(btn, true, 'Cercant a Google Search...');
    try {
      lastResearchResult = await researchTrends({
        settings: store.settings,
        focusTopic,
        strategicMemory: store.getActiveStrategicMemory()
      });
      renderRadarView(container, store);
      showToast(
        lastResearchResult.grounded
          ? `Investigació completada amb ${lastResearchResult.groundingChunks.length} fonts reals.`
          : 'Investigació completada (sense fonts web directes retornades).',
        lastResearchResult.grounded ? 'success' : 'warn'
      );
    } catch (err) {
      showToast(err.message, 'error', 5500);
    } finally {
      setButtonLoading(btn, false);
    }
  });

  bindResultButtons(container, store);
}

function renderSourceLink(font) {
  const txt = String(font || '').trim();
  if (!txt) return '<span class="muted">No especificada</span>';
  const urlMatch = txt.match(/https?:\/\/\S+/);
  if (urlMatch) {
    const url = urlMatch[0].replace(/[),.;]+$/, '');
    const label = txt.replace(url, '').trim() || url;
    return `<a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(label)}</a>`;
  }
  return escapeHtml(txt);
}

function renderResearchResults(result) {
  if (!result) return '';

  return `
    <section class="card card-highlight">
      <h2>Resultats de la investigació actual</h2>
      ${!result.grounded ? `
        <div class="callout callout-warn">
          <strong>Avís de transparència (Regla de Zero Invencions):</strong> Google Search Grounding no ha retornat fonts web directes en aquesta consulta. Pren aquests resultats amb cautela i torna a provar amb una consulta més específica.
        </div>
      ` : ''}

      <p>${escapeHtml(result.resumInvestigacio)}</p>

      ${result.groundingChunks.length > 0 ? `
        <div class="sources-box">
          <strong>Fonts reals consultades per Google Search (${result.groundingChunks.length}):</strong>
          <ul>
            ${result.groundingChunks.map((s) => `
              <li><a href="${escapeHtml(s.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(s.title)}</a></li>
            `).join('')}
          </ul>
          ${result.searchQueries.length > 0 ? `<div class="small muted" style="margin-top:0.45rem;">Cerques executades: ${result.searchQueries.map((q) => `<code>${escapeHtml(q)}</code>`).join(' · ')}</div>` : ''}
        </div>
      ` : ''}

      <div style="display:flex;flex-direction:column;gap:0.85rem;">
        ${result.tendencies.map((t, idx) => {
          const isLowFit = String(t.encaix || '').toLowerCase().includes('baix');
          return `
            <div class="idea-card" style="margin:0;${isLowFit ? 'border-left:4px solid var(--danger);background:#FFF9F9;' : 'border-left:4px solid var(--primary);'}">
              <div class="idea-card-head">
                ${renderFormatBadge(t.formatRecomanat)}
                <span class="badge ${isLowFit ? 'badge-discarded' : 'badge-ready'}">Encaix: ${escapeHtml(t.encaix)}</span>
                <span class="small muted">Font: ${t.fontUrl ? `<a href="${escapeHtml(t.fontUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(t.fontDescripcio || t.fontUrl)}</a>` : escapeHtml(t.fontDescripcio || 'Resultat de cerca')}</span>
              </div>
              <h3>${escapeHtml(t.tendencia)}</h3>
              <div class="why-box">
                <strong>Per què encaixa (o no) amb @risoterapia.terrassa</strong>
                ${escapeHtml(t.perQueEncaixa)}
              </div>
              <p><strong>Aplicació proposada:</strong> ${escapeHtml(t.aplicacioRisoterapia)}</p>
              <div class="idea-actions">
                <button type="button" class="btn btn-secondary btn-sm" data-save-trend="${idx}">Desar a Tendències</button>
                ${!isLowFit ? `<button type="button" class="btn btn-primary btn-sm" data-trend-to-idea="${idx}">Enviar com a Proposta al Laboratori</button>` : ''}
              </div>
            </div>
          `;
        }).join('')}
      </div>
    </section>
  `;
}

function bindResultButtons(container, store) {
  if (!lastResearchResult) return;

  container.querySelectorAll('[data-save-trend]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const idx = Number(btn.dataset.saveTrend);
      const t = lastResearchResult.tendencies[idx];
      if (!t) return;
      setButtonLoading(btn, true, 'Desant...');
      try {
        await store.addTrend({
          Data: todayISO(),
          'Tendència': t.tendencia,
          Font_Real: t.fontUrl ? `${t.fontDescripcio} ${t.fontUrl}`.trim() : (t.fontDescripcio || 'Google Search Grounding'),
          'Aplicació_Risoterapia': t.aplicacioRisoterapia
        });
        showToast('Tendència desada a Google Sheets / memòria local!', 'success');
      } catch (err) {
        showToast(err.message, 'error');
      } finally {
        setButtonLoading(btn, false);
      }
    });
  });

  container.querySelectorAll('[data-trend-to-idea]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const idx = Number(btn.dataset.trendToIdea);
      const t = lastResearchResult.tendencies[idx];
      if (!t) return;
      setButtonLoading(btn, true, 'Creant proposta...');
      try {
        await store.addIdea({
          Format: ['Reel', 'Carrusel', 'Story', 'Post'].includes(t.formatRecomanat) ? t.formatRecomanat : 'Reel',
          'Títol/Tema': t.tendencia,
          'Justificació estratègica': `Tendència real detectada (${t.fontDescripcio || 'Google Search'}). ${t.perQueEncaixa} Aplicació: ${t.aplicacioRisoterapia}`
        });
        showToast('Proposta creada al Laboratori d\'Idees (pendent de la teva aprovació)!', 'success');
      } catch (err) {
        showToast(err.message, 'error');
      } finally {
        setButtonLoading(btn, false);
      }
    });
  });
}
