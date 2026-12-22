/**
 * Vista Resum (Tauler de Direcció Editorial)
 */

import { BRAND } from '../config.js';
import { computePerformanceAnalytics } from '../services/instagramService.js';
import { isSheetsConfigured } from '../services/sheetsService.js';
import {
  escapeHtml,
  formatDateCatalan,
  formatNumber,
  renderFormatBadge,
  renderStateBadge
} from '../utils/ui.js';

export function renderDashboardView(container, store) {
  const { idees, metriques, tendencies, memoria } = store.data;
  const activeMemory = store.getActiveStrategicMemory();
  const analytics = computePerformanceAnalytics(idees, metriques);

  const pendingProposals = idees.filter((i) => i.Estat === 'Proposta');
  const pendingFinalReview = idees.filter((i) => i.Estat === 'Pendent d\'aprovació final');
  const readyToPublish = idees.filter((i) => i.Estat === 'Aprovada per publicar');
  const upcoming = idees
    .filter((i) => i['Data prevista'] && i.Estat !== 'Descartada' && i.Estat !== 'Publicada')
    .sort((a, b) => String(a['Data prevista']).localeCompare(String(b['Data prevista'])))
    .slice(0, 5);

  const hasGemini = Boolean((store.settings.geminiApiKey || '').trim());
  const hasSheets = isSheetsConfigured(store.settings);

  container.innerHTML = `
    <div class="view-header">
      <div>
        <h1>Tauler de Direcció Editorial</h1>
        <p class="muted">${escapeHtml(BRAND.handle)} · Creixement orgànic, humor blanc compartible i rigor científic</p>
      </div>
      <div class="view-header-actions">
        <button type="button" class="btn btn-primary" data-goto="idees">+ Generar idees</button>
        <button type="button" class="btn btn-accent" data-goto="radar">Investigar tendències</button>
      </div>
    </div>

    ${!hasGemini || !hasSheets ? `
      <div class="callout callout-warn">
        <strong>Posada en marxa pendent:</strong>
        ${!hasGemini ? '• Falta introduir la <strong>Gemini API Key</strong> gratuïta (Google AI Studio). ' : ''}
        ${!hasSheets ? '• Encara no has connectat <strong>Google Sheets</strong> (ara treballes en mode local en aquest dispositiu).' : ''}
        <div style="margin-top:0.55rem;">
          <button type="button" class="btn btn-secondary btn-sm" data-goto="config">Anar a Configuració</button>
        </div>
      </div>
    ` : ''}

    <div class="grid-4" style="margin-bottom:1.25rem;">
      <div class="kpi-card">
        <div class="kpi-label">Comparticions registrades</div>
        <div class="kpi-value accent">${formatNumber(analytics.totals.comparticions)}</div>
        <div class="kpi-sub">Taxa mitjana: ${analytics.avgShareRate.toFixed(1)}% sobre abast</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Nous seguidors reals</div>
        <div class="kpi-value">${formatNumber(analytics.totals.nousSeguidors)}</div>
        <div class="kpi-sub">${analytics.totals.posts} publicacions amb mètriques</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Pendents d'aprovació</div>
        <div class="kpi-value">${pendingProposals.length + pendingFinalReview.length}</div>
        <div class="kpi-sub">${pendingProposals.length} propostes · ${pendingFinalReview.length} revisions finals</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Memòria Estratègica activa</div>
        <div class="kpi-value">${activeMemory.length}</div>
        <div class="kpi-sub">${tendencies.length} tendències desades · ${memoria.length} regles totals</div>
      </div>
    </div>

    <div class="grid-2">
      <section class="card card-highlight">
        <h2>Cua d'aprovació humana</h2>
        <p class="muted small">Cap contingut passa a producció ni es publica sense el teu vistiplau exprés.</p>
        ${pendingProposals.length === 0 && pendingFinalReview.length === 0 && readyToPublish.length === 0
          ? `<div class="callout">No tens cap decisió pendent ara mateix. Pots generar noves propostes al Laboratori d'Idees.</div>`
          : `
            <div style="display:flex;flex-direction:column;gap:0.65rem;">
              ${[...pendingFinalReview, ...readyToPublish, ...pendingProposals].slice(0, 6).map((item) => `
                <div style="padding:0.75rem;border:1px solid var(--border);border-radius:10px;background:#fff;">
                  <div style="display:flex;flex-wrap:wrap;gap:0.4rem;align-items:center;margin-bottom:0.35rem;">
                    ${renderFormatBadge(item.Format)}
                    ${renderStateBadge(item.Estat)}
                    <span class="small muted">${formatDateCatalan(item['Data prevista'])}</span>
                  </div>
                  <div style="font-weight:700;margin-bottom:0.45rem;">${escapeHtml(item['Títol/Tema'])}</div>
                  <div style="display:flex;gap:0.45rem;flex-wrap:wrap;">
                    ${item.Estat === 'Proposta'
                      ? `<button type="button" class="btn btn-primary btn-sm" data-goto="idees">Revisar al Laboratori</button>`
                      : `<button type="button" class="btn btn-primary btn-sm" data-open-studio="${escapeHtml(item.ID)}">Obrir a l'Estudi</button>`}
                  </div>
                </div>
              `).join('')}
            </div>
          `}
      </section>

      <section class="card card-teal">
        <h2>Properes peces planificades</h2>
        <p class="muted small">Agenda editorial d'humor blanc i benestar amb rigor.</p>
        ${upcoming.length === 0
          ? `<div class="callout">Encara no hi ha peces amb data al calendari. <button type="button" class="btn btn-ghost btn-sm" data-goto="calendari" style="margin-top:0.45rem;">Proposar calendari editorial</button></div>`
          : `
            <div style="display:flex;flex-direction:column;gap:0.6rem;">
              ${upcoming.map((item) => `
                <div style="display:flex;justify-content:space-between;align-items:center;gap:0.75rem;padding:0.65rem;border-bottom:1px solid var(--border);">
                  <div>
                    <div class="small muted">${formatDateCatalan(item['Data prevista'])}</div>
                    <div style="font-weight:700;">${escapeHtml(item['Títol/Tema'])}</div>
                  </div>
                  <div style="display:flex;flex-direction:column;align-items:flex-end;gap:0.3rem;">
                    ${renderFormatBadge(item.Format)}
                    ${renderStateBadge(item.Estat)}
                  </div>
                </div>
              `).join('')}
            </div>
          `}
      </section>
    </div>

    <section class="card">
      <h2>Què està funcionant millor (dades reals)</h2>
      ${analytics.totals.posts === 0
        ? `<p class="muted">Quan registris mètriques reals (manualment, per CSV o pujant captures d'Instagram Insights), aquí veuràs els formats guanyadors i el Cervell Estratègic començarà a aprendre.</p>
           <button type="button" class="btn btn-secondary btn-sm" data-goto="analitica">Registrar primeres mètriques</button>`
        : `
          <div class="grid-3">
            <div class="callout callout-info" style="margin:0;">
              <strong>Format líder en comparticions</strong><br/>
              ${analytics.bestFormatShares ? `${escapeHtml(analytics.bestFormatShares.format)} (${analytics.bestFormatShares.avgComparticions.toFixed(1)} comparticions/post)` : 'Insuficients dades'}
            </div>
            <div class="callout callout-success" style="margin:0;">
              <strong>Format líder en nous seguidors</strong><br/>
              ${analytics.bestFormatFollowers ? `${escapeHtml(analytics.bestFormatFollowers.format)} (+${analytics.bestFormatFollowers.avgNousSeguidors.toFixed(1)} seguidors/post)` : 'Insuficients dades'}
            </div>
            <div class="callout" style="margin:0;">
              <strong>Peça més compartida</strong><br/>
              ${analytics.topByShares[0] ? `${escapeHtml(analytics.topByShares[0].titol)} (${formatNumber(analytics.topByShares[0].comparticions)} comparticions)` : '—'}
            </div>
          </div>
        `}
    </section>
  `;

  container.querySelectorAll('[data-goto]').forEach((btn) => {
    btn.addEventListener('click', () => store.setRoute(btn.dataset.goto));
  });

  container.querySelectorAll('[data-open-studio]').forEach((btn) => {
    btn.addEventListener('click', () => store.setRoute('estudi', { ideaId: btn.dataset.openStudio }));
  });
}
