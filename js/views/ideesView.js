/**
 * MÒDUL 2: Laboratori d'Idees Originals (Amb Flux d'Aprovació Estricte Human-in-the-Loop)
 */

import { ALLOWED_TRANSITIONS, FORMATS, WORKFLOW_STATES } from '../config.js';
import { generateOriginalIdeas } from '../services/geminiService.js';
import {
  escapeHtml,
  formatDateCatalan,
  renderFormatBadge,
  renderStateBadge,
  setButtonLoading,
  showConfirmModal,
  showToast
} from '../utils/ui.js';

let activeStateFilter = 'Totes';
let activeFormatFilter = 'Tots';
let showManualForm = false;

export function renderIdeesView(container, store) {
  const allIdeas = store.data.idees;
  const activeMemoryCount = store.getActiveStrategicMemory().length;

  const filtered = [...allIdeas]
    .reverse()
    .filter((i) => {
      const matchState = activeStateFilter === 'Totes' || (i.Estat || 'Proposta') === activeStateFilter;
      const matchFormat = activeFormatFilter === 'Tots' || i.Format === activeFormatFilter;
      return matchState && matchFormat;
    });

  container.innerHTML = `
    <div class="view-header">
      <div>
        <h1>Laboratori d'Idees Originals</h1>
        <p class="muted">Consulta automàticament l'històric (${allIdeas.length} peces) i la Memòria Estratègica (${activeMemoryCount} regles actives) per evitar fórmules gastades.</p>
      </div>
      <div class="view-header-actions">
        <button type="button" class="btn btn-secondary" id="toggle-manual-idea">${showManualForm ? 'Tancar formulari manual' : '+ Afegir idea manualment'}</button>
      </div>
    </div>

    <section class="card card-teal">
      <h2>Generar noves propostes amb IA</h2>
      <p class="muted small">Totes les idees entren obligatòriament en estat <strong>Proposta</strong> amb la seva justificació estratègica. Cap idea passa a producció sense el teu clic.</p>
      <form id="generate-ideas-form" class="form-grid" style="align-items:end;">
        <div class="field" style="margin-bottom:0;">
          <label for="gen-count">Quantitat</label>
          <select id="gen-count">
            <option value="3">3 propostes</option>
            <option value="4" selected>4 propostes</option>
            <option value="6">6 propostes</option>
          </select>
        </div>
        <div class="field" style="margin-bottom:0;">
          <label for="gen-format">Format preferit</label>
          <select id="gen-format">
            <option value="Variat">Variat (mix equilibrat)</option>
            ${FORMATS.map((f) => `<option value="${f}">${f}</option>`).join('')}
          </select>
        </div>
        <div class="field" style="grid-column:span 2;margin-bottom:0;">
          <label for="gen-theme">Tema o situació quotidiana opcional</label>
          <input type="text" id="gen-theme" placeholder="Ex: anècdotes de Terrassa, grups de WhatsApp familiars, beneficis científics del riure..." />
        </div>
        <div class="field" style="margin-bottom:0;">
          <button type="submit" class="btn btn-primary" id="gen-ideas-btn">Generar idees originals</button>
        </div>
      </form>
    </section>

    ${showManualForm ? `
      <section class="card card-highlight">
        <h2>Afegir idea manualment</h2>
        <form id="manual-idea-form">
          <div class="form-grid">
            <div class="field">
              <label for="man-format">Format</label>
              <select id="man-format" required>
                ${FORMATS.map((f) => `<option value="${f}">${f}</option>`).join('')}
              </select>
            </div>
            <div class="field">
              <label for="man-date">Data prevista (opcional)</label>
              <input type="date" id="man-date" />
            </div>
          </div>
          <div class="field">
            <label for="man-title">Títol o tema</label>
            <input type="text" id="man-title" required placeholder="Ex: Les 4 fases d'un àudio de WhatsApp de més de 3 minuts" />
          </div>
          <div class="field">
            <label for="man-why">Per què recomano aquest contingut (justificació estratègica obligatòria)</label>
            <textarea id="man-why" required placeholder="Explica per què és original i per què el públic +55 tindrà ganes de compartir-ho..."></textarea>
          </div>
          <button type="submit" class="btn btn-primary">Desar com a Proposta</button>
        </form>
      </section>
    ` : ''}

    <div class="workflow-bar" role="tablist" aria-label="Filtrar per estat">
      ${['Totes', ...WORKFLOW_STATES].map((st) => {
        const count = st === 'Totes' ? allIdeas.length : allIdeas.filter((i) => (i.Estat || 'Proposta') === st).length;
        return `<button type="button" class="filter-pill ${activeStateFilter === st ? 'active' : ''}" data-state-filter="${escapeHtml(st)}">${escapeHtml(st)} (${count})</button>`;
      }).join('')}
    </div>

    <div class="workflow-bar" aria-label="Filtrar per format">
      ${['Tots', ...FORMATS].map((fmt) => `
        <button type="button" class="filter-pill ${activeFormatFilter === fmt ? 'active' : ''}" data-format-filter="${escapeHtml(fmt)}">${escapeHtml(fmt)}</button>
      `).join('')}
    </div>

    ${filtered.length === 0
      ? `<div class="card"><p class="muted" style="margin:0;">No hi ha cap idea amb aquest filtre. Genera noves propostes amb Gemini o canvia el filtre.</p></div>`
      : filtered.map((idea) => renderIdeaCard(idea)).join('')}
  `;

  container.querySelector('#toggle-manual-idea').addEventListener('click', () => {
    showManualForm = !showManualForm;
    renderIdeesView(container, store);
  });

  container.querySelectorAll('[data-state-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeStateFilter = btn.dataset.stateFilter;
      renderIdeesView(container, store);
    });
  });

  container.querySelectorAll('[data-format-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeFormatFilter = btn.dataset.formatFilter;
      renderIdeesView(container, store);
    });
  });

  const genForm = container.querySelector('#generate-ideas-form');
  const genBtn = container.querySelector('#gen-ideas-btn');
  genForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const count = Number(container.querySelector('#gen-count').value) || 4;
    const formatPreference = container.querySelector('#gen-format').value;
    const themeHint = container.querySelector('#gen-theme').value;

    setButtonLoading(genBtn, true, 'Pensant idees originals...');
    try {
      const proposals = await generateOriginalIdeas({
        settings: store.settings,
        count,
        formatPreference,
        themeHint,
        existingIdeas: store.data.idees,
        strategicMemory: store.getActiveStrategicMemory(),
        recentTrends: store.data.tendencies
      });

      if (proposals.length === 0) {
        throw new Error('Gemini no ha retornat cap proposta. Torna-ho a provar.');
      }

      const toSave = proposals.map((p) => ({
        Format: FORMATS.includes(p.format) ? p.format : 'Carrusel',
        'Títol/Tema': p.titol,
        'Justificació estratègica': p.justificacioEstrategica,
        'Guió': p.ganxoPrincipal ? `Ganxo inicial proposat:\n${p.ganxoPrincipal}` : '',
        CTA: p.ctaSuggerit || ''
      }));

      await store.bulkAddIdeas(toSave);
      activeStateFilter = 'Proposta';
      renderIdeesView(container, store);
      showToast(`S'han afegit ${toSave.length} propostes pendents de la teva aprovació!`, 'success');
    } catch (err) {
      showToast(err.message, 'error', 5500);
    } finally {
      setButtonLoading(genBtn, false);
    }
  });

  const manualForm = container.querySelector('#manual-idea-form');
  if (manualForm) {
    manualForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        await store.addIdea({
          Format: container.querySelector('#man-format').value,
          'Data prevista': container.querySelector('#man-date').value,
          'Títol/Tema': container.querySelector('#man-title').value.trim(),
          'Justificació estratègica': container.querySelector('#man-why').value.trim()
        });
        showManualForm = false;
        activeStateFilter = 'Proposta';
        renderIdeesView(container, store);
        showToast('Idea manual desada com a Proposta!', 'success');
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  }

  // Botons de transició Human-in-the-Loop
  container.querySelectorAll('[data-transition-id]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = btn.dataset.transitionId;
      const targetState = btn.dataset.nextState;
      const idea = store.data.idees.find((i) => String(i.ID) === String(id));
      if (!idea) return;

      let confirmed = true;
      if (targetState === 'Aprovada per publicar' || targetState === 'Publicada' || targetState === 'Descartada') {
        confirmed = await showConfirmModal({
          title: `Confirmació expressa: ${targetState}`,
          message: `Peça: "${idea['Títol/Tema']}"\n\n${
            targetState === 'Publicada'
              ? 'Confirmes que ja has publicat realment aquest contingut a @risoterapia.terrassa?'
              : targetState === 'Aprovada per publicar'
                ? 'Confirmes que has revisat el guió, el text i el disseny i aproves definitivament aquesta peça per publicar?'
                : 'Vols marcar aquesta idea com a Descartada?'
          }`,
          confirmLabel: `Sí, passar a ${targetState}`,
          danger: targetState === 'Descartada'
        });
      }

      if (!confirmed) return;

      setButtonLoading(btn, true, 'Actualitzant...');
      try {
        await store.transitionIdeaStatus(id, targetState, { confirmedByUser: true });
        showToast(`Estat actualitzat a: ${targetState}`, 'success');
      } catch (err) {
        showToast(err.message, 'error');
      } finally {
        setButtonLoading(btn, false);
      }
    });
  });

  container.querySelectorAll('[data-open-studio]').forEach((btn) => {
    btn.addEventListener('click', () => {
      store.setRoute('estudi', { ideaId: btn.dataset.openStudio });
    });
  });

  container.querySelectorAll('[data-delete-idea]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = btn.dataset.deleteIdea;
      const ok = await showConfirmModal({
        title: 'Eliminar aquesta idea?',
        message: 'Aquesta acció l\'esborrarà de la llista i de Google Sheets.',
        confirmLabel: 'Eliminar',
        danger: true
      });
      if (!ok) return;
      try {
        await store.deleteIdea(id);
        showToast('Idea eliminada.', 'info');
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  });
}

function renderIdeaCard(idea) {
  const estat = idea.Estat || 'Proposta';
  const nextStates = ALLOWED_TRANSITIONS[estat] || [];
  const canOpenStudio = [
    'Aprovada per produir',
    'En producció (Guió/Canva)',
    'Pendent d\'aprovació final',
    'Aprovada per publicar',
    'Publicada'
  ].includes(estat);

  return `
    <article class="idea-card">
      <div class="idea-card-head">
        ${renderFormatBadge(idea.Format)}
        ${renderStateBadge(estat)}
        <span class="small muted">ID: ${escapeHtml(idea.ID)}</span>
        ${idea['Data prevista'] ? `<span class="small muted">· Previst: ${formatDateCatalan(idea['Data prevista'])}</span>` : ''}
      </div>

      <h3>${escapeHtml(idea['Títol/Tema'])}</h3>

      <div class="why-box">
        <strong>Per què recomano aquest contingut</strong>
        ${escapeHtml(idea['Justificació estratègica'] || 'Sense justificació registrada.')}
      </div>

      ${idea.CTA ? `<p class="small"><strong>CTA suggerit:</strong> ${escapeHtml(idea.CTA)}</p>` : ''}

      <div class="idea-actions">
        ${nextStates.map((st) => {
          const isPrimary =
            st === 'Aprovada per produir' ||
            st === 'Aprovada per publicar' ||
            st === 'Publicada';
          const isDiscard = st === 'Descartada';
          const cls = isDiscard ? 'btn-ghost' : isPrimary ? 'btn-primary' : 'btn-secondary';
          return `<button type="button" class="btn ${cls} btn-sm" data-transition-id="${escapeHtml(idea.ID)}" data-next-state="${escapeHtml(st)}">→ ${escapeHtml(st)}</button>`;
        }).join('')}

        ${canOpenStudio ? `
          <button type="button" class="btn btn-accent btn-sm" data-open-studio="${escapeHtml(idea.ID)}">Obrir a l'Estudi de Creació</button>
        ` : ''}

        <button type="button" class="btn btn-ghost btn-sm" style="margin-left:auto;color:var(--danger);" data-delete-idea="${escapeHtml(idea.ID)}">Eliminar</button>
      </div>
    </article>
  `;
}
