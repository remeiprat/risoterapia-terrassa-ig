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
let showManualTrendForm = false;
let groundingQuotaWarning = false;

export function renderRadarView(container, store) {
  const savedTrends = [...store.data.tendencies].reverse();

  container.innerHTML = `
    <div class="view-header">
      <div>
        <h1>Radar de Tendències</h1>
        <p class="muted">Investigació real en directe amb <strong>Google Search Grounding</strong> de Gemini o registre manual de tendències reals (mai inventades).</p>
      </div>
      <div class="view-header-actions">
        <button type="button" class="btn btn-secondary" id="toggle-manual-trend">${showManualTrendForm ? 'Tancar formulari manual' : '+ Afegir tendència manualment'}</button>
      </div>
    </div>

    ${groundingQuotaWarning ? `
      <div class="callout callout-warn">
        <strong>Avís sobre Google Search Grounding (capa gratuïta):</strong> Google bloqueja la cerca en directe sense compte de facturació vinculat a Google AI Studio. La resta de mòduls funcionen 100% gratis amb la teva clau actual. Pots registrar aquí manualment qualsevol tendència real que vegis a Instagram.
        <div style="margin-top:0.5rem;">
          <button type="button" class="btn btn-primary btn-sm" id="open-manual-from-warn">+ Afegir tendència manualment</button>
        </div>
      </div>
    ` : ''}

    ${showManualTrendForm ? `
      <section class="card card-highlight">
        <h2>Afegir tendència real manualment</h2>
        <p class="muted small">Desa formats o dinàmiques reals que hagis vist a Instagram perquè alimentin el Laboratori d'Idees (pestanya <code>Tendencies</code>).</p>
        <form id="manual-trend-form">
          <div class="form-grid">
            <div class="field">
              <label for="mt-name">Tendència o format real detectat *</label>
              <input type="text" id="mt-name" required placeholder="Ex: Carrusel de 6 fotos tipus 'Coses que només passen a...'" />
            </div>
            <div class="field">
              <label for="mt-source">Font real (enllaç d'Instagram, article o compte)</label>
              <input type="text" id="mt-source" placeholder="Ex: https://www.instagram.com/reel/... o @compte" />
            </div>
          </div>
          <div class="field">
            <label for="mt-app">Com l'aplicarem a @risoterapia.terrassa *</label>
            <textarea id="mt-app" required placeholder="Ex: Adaptar-ho a humor blanc quotidià de Terrassa i públic +55 per fomentar comparticions per WhatsApp."></textarea>
          </div>
          <div style="display:flex;gap:0.55rem;flex-wrap:wrap;">
            <button type="submit" class="btn btn-primary" id="mt-save-btn">Desar a Tendències</button>
            <button type="button" class="btn btn-secondary" id="mt-save-and-idea-btn">Desar i crear Proposta al Laboratori</button>
          </div>
        </form>
      </section>
    ` : ''}

    <section class="card card-teal">
      <h2>Investigar tendències reals d'Instagram</h2>
      <p class="muted small">Gemini consultarà Google Search en temps real, mostrarà les fonts verificables trobades i valorarà amb rigor si encaixen o no amb <strong>@risoterapia.terrassa</strong>. <em>(Requereix facturació activa a Google AI Studio per al tool de cerca).</em></p>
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
        ? `<div class="callout">Encara no has desat cap tendència. Executa una investigació o afegeix-ne una manualment amb el botó de dalt.</div>`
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

  container.querySelector('#toggle-manual-trend').addEventListener('click', () => {
    showManualTrendForm = !showManualTrendForm;
    renderRadarView(container, store);
  });

  const openFromWarn = container.querySelector('#open-manual-from-warn');
  if (openFromWarn) {
    openFromWarn.addEventListener('click', () => {
      showManualTrendForm = true;
      renderRadarView(container, store);
    });
  }

  const manualForm = container.querySelector('#manual-trend-form');
  if (manualForm) {
    const saveManualTrend = async ({ alsoCreateIdea = false } = {}) => {
      const name = container.querySelector('#mt-name').value.trim();
      const source = container.querySelector('#mt-source').value.trim();
      const appText = container.querySelector('#mt-app').value.trim();
      if (!name || !appText) {
        showToast('Omple el nom de la tendència i com l\'aplicarem.', 'warn');
        return;
      }
      const btnId = alsoCreateIdea ? '#mt-save-and-idea-btn' : '#mt-save-btn';
      const actionBtn = container.querySelector(btnId);
      setButtonLoading(actionBtn, true, 'Desant...');
      try {
        await store.addTrend({
          Data: todayISO(),
          'Tendència': name,
          Font_Real: source || 'Observació manual a Instagram',
          'Aplicació_Risoterapia': appText
        });
        if (alsoCreateIdea) {
          await store.addIdea({
            Format: 'Reel',
            'Títol/Tema': name,
            'Justificació estratègica': `Tendència real registrada manualment (${source || 'observació a Instagram'}). Aplicació: ${appText}`
          });
        }
        showManualTrendForm = false;
        renderRadarView(container, store);
        showToast(
          alsoCreateIdea
            ? 'Tendència desada i enviada com a Proposta al Laboratori!'
            : 'Tendència manual desada a Google Sheets!',
          'success'
        );
      } catch (err) {
        showToast(err.message, 'error');
      } finally {
        setButtonLoading(actionBtn, false);
      }
    };

    manualForm.addEventListener('submit', (e) => {
      e.preventDefault();
      saveManualTrend({ alsoCreateIdea: false });
    });

    container.querySelector('#mt-save-and-idea-btn').addEventListener('click', () => {
      saveManualTrend({ alsoCreateIdea: true });
    });
  }

  const form = container.querySelector('#radar-form');
  const btn = container.querySelector('#radar-submit-btn');

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const focusTopic = container.querySelector('#radar-focus').value;
    setButtonLoading(btn, true, 'Cercant a Google Search...');
    try {
      groundingQuotaWarning = false;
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
      if (err.code === 'GROUNDING_QUOTA') {
        groundingQuotaWarning = true;
        renderRadarView(container, store);
      }
      showToast(err.message, 'error', 6500);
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
