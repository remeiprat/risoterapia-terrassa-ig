/**
 * MÒDUL 3: Estudi de Creació (Guions, Copy, CTA, Hashtags i Kit Canva Bulk Create)
 */

import { FORMATS } from '../config.js';
import {
  downloadCanvaBulkCsv,
  getCanvaTemplateUrl,
  parseCanvaKit,
  serializeCanvaKit
} from '../services/canvaService.js';
import { generateCreationKit } from '../services/geminiService.js';
import { instagramService } from '../services/instagramService.js';
import {
  copyToClipboard,
  escapeHtml,
  renderFormatBadge,
  renderStateBadge,
  setButtonLoading,
  showConfirmModal,
  showToast
} from '../utils/ui.js';

export function renderEstudiView(container, store) {
  // Només les idees aprovades (o més avançades) entren a producció (Human-in-the-Loop!)
  const eligibleIdeas = store.data.idees.filter(
    (i) => i.Estat !== 'Proposta' && i.Estat !== 'Descartada'
  );

  let selectedId = store.selectedIdeaIdForStudio;
  if (!eligibleIdeas.some((i) => String(i.ID) === String(selectedId))) {
    selectedId = eligibleIdeas[0]?.ID || null;
    store.selectedIdeaIdForStudio = selectedId;
  }

  const idea = eligibleIdeas.find((i) => String(i.ID) === String(selectedId)) || null;
  const kit = idea ? parseCanvaKit(idea.Kit_Canva) : null;
  const templateUrl = idea ? getCanvaTemplateUrl(idea.Format, store.settings, idea['Enllaç_Plantilla']) : '';

  container.innerHTML = `
    <div class="view-header">
      <div>
        <h1>Estudi de Creació</h1>
        <p class="muted">Guions detallats, copy compartible, hashtags locals i Kit Canva amb exportació CSV per a <strong>Creació en bloc</strong>.</p>
      </div>
    </div>

    ${eligibleIdeas.length === 0 ? `
      <div class="card">
        <h2>Cap idea aprovada per produir encara</h2>
        <p class="muted">Per respectar el flux d'aprovació estricte (Human-in-the-Loop), primer has d'aprovar una proposta al <strong>Laboratori d'Idees</strong> (passar-la a <code>Aprovada per produir</code>).</p>
        <button type="button" class="btn btn-primary" id="studio-goto-ideas">Anar al Laboratori d'Idees</button>
      </div>
    ` : `
      <section class="card card-teal">
        <div class="form-grid" style="align-items:end;">
          <div class="field" style="grid-column:span 2;margin-bottom:0;">
            <label for="studio-select-idea">Selecciona la peça aprovada a produir</label>
            <select id="studio-select-idea">
              ${eligibleIdeas.map((item) => `
                <option value="${escapeHtml(item.ID)}" ${String(item.ID) === String(selectedId) ? 'selected' : ''}>
                  [${escapeHtml(item.Format)}] ${escapeHtml(item['Títol/Tema'])} — (${escapeHtml(item.Estat)})
                </option>
              `).join('')}
            </select>
          </div>
          <div class="field" style="margin-bottom:0;">
            <button type="button" class="btn btn-accent" id="studio-generate-btn">Generar Guió, Copy i Kit Canva</button>
          </div>
        </div>
      </section>

      ${idea ? renderStudioWorkspace(idea, kit, templateUrl) : ''}
    `}
  `;

  const gotoBtn = container.querySelector('#studio-goto-ideas');
  if (gotoBtn) {
    gotoBtn.addEventListener('click', () => store.setRoute('idees'));
    return;
  }

  const selectEl = container.querySelector('#studio-select-idea');
  selectEl.addEventListener('change', () => {
    store.selectedIdeaIdForStudio = selectEl.value;
    renderEstudiView(container, store);
  });

  if (!idea) return;

  // Generar tot el kit creatiu amb 1 clic
  const genBtn = container.querySelector('#studio-generate-btn');
  genBtn.addEventListener('click', async () => {
    setButtonLoading(genBtn, true, 'Redactant guió i kit Canva...');
    try {
      const result = await generateCreationKit({
        settings: store.settings,
        idea,
        strategicMemory: store.getActiveStrategicMemory()
      });

      const mergedKit = {
        ...(result.kitCanva || {}),
        ganxosAlternatius: result.ganxosAlternatius || [],
        hashtags: result.hashtags || []
      };

      const nextEstat = idea.Estat === 'Aprovada per produir'
        ? 'En producció (Guió/Canva)'
        : idea.Estat;

      await store.updateIdea(idea.ID, {
        Estat: nextEstat,
        'Guió': result.guioComplet || '',
        Copy: result.copyCaption || '',
        CTA: result.cta || '',
        Kit_Canva: serializeCanvaKit(mergedKit)
      });

      showToast('Paquet creatiu generat i desat!', 'success');
    } catch (err) {
      showToast(err.message, 'error', 5500);
    } finally {
      setButtonLoading(genBtn, false);
    }
  });

  // Desar edicions manuals
  const saveBtn = container.querySelector('#studio-save-btn');
  saveBtn.addEventListener('click', async () => {
    setButtonLoading(saveBtn, true, 'Desant...');
    try {
      const currentKit = parseCanvaKit(idea.Kit_Canva) || {};
      const hashtagsText = container.querySelector('#studio-hashtags').value.trim();
      currentKit.hashtags = hashtagsText
        ? hashtagsText.split(/\s+/).filter(Boolean)
        : [];

      await store.updateIdea(idea.ID, {
        Format: container.querySelector('#studio-format').value,
        'Data prevista': container.querySelector('#studio-date').value,
        'Guió': container.querySelector('#studio-script').value,
        Copy: container.querySelector('#studio-copy').value,
        CTA: container.querySelector('#studio-cta').value,
        'Enllaç_Plantilla': container.querySelector('#studio-template-url').value.trim(),
        Kit_Canva: serializeCanvaKit(currentKit)
      });
      showToast('Canvis desats correctament!', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setButtonLoading(saveBtn, false);
    }
  });

  // Descarregar CSV Canva Bulk Create
  const csvBtn = container.querySelector('#studio-canva-csv-btn');
  csvBtn.addEventListener('click', () => {
    const filename = downloadCanvaBulkCsv(idea, idea.Kit_Canva);
    showToast(`Descarregat ${filename} llest per a Canva Creació en bloc!`, 'success');
  });

  // Copiar tot per publicar
  const copyAllBtn = container.querySelector('#studio-copy-all-btn');
  copyAllBtn.addEventListener('click', () => {
    const text = instagramService.formatPublishKit(idea, kit);
    copyToClipboard(text, 'Kit complet copiat! Només cal enganxar-lo a Instagram.');
  });

  // Copiar només Copy + CTA + Hashtags
  const copyCaptionBtn = container.querySelector('#studio-copy-caption-btn');
  copyCaptionBtn.addEventListener('click', () => {
    const hashtags = Array.isArray(kit?.hashtags) ? kit.hashtags.join(' ') : '';
    const fullCaption = [idea.Copy || '', idea.CTA || '', hashtags].filter(Boolean).join('\n\n');
    copyToClipboard(fullCaption, 'Text (caption) + CTA + hashtags copiats!');
  });

  // Flux d'aprovació final Human-in-the-Loop
  container.querySelectorAll('[data-studio-state]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const targetState = btn.dataset.studioState;
      const confirmed = await showConfirmModal({
        title: `Confirmar canvi d'estat a "${targetState}"`,
        message: targetState === 'Publicada'
          ? `Confirmes que ja has publicat realment "${idea['Títol/Tema']}" a Instagram?`
          : targetState === 'Aprovada per publicar'
            ? `Confirmes l'aprovació final de "${idea['Títol/Tema']}" per deixar-la llesta per publicar?`
            : `Vols enviar "${idea['Títol/Tema']}" a "${targetState}"?`,
        confirmLabel: `Sí, ${targetState}`
      });
      if (!confirmed) return;

      setButtonLoading(btn, true, 'Actualitzant...');
      try {
        await store.transitionIdeaStatus(idea.ID, targetState, { confirmedByUser: true });
        showToast(`Peça marcada com a: ${targetState}`, 'success');
      } catch (err) {
        showToast(err.message, 'error');
      } finally {
        setButtonLoading(btn, false);
      }
    });
  });
}

function renderStudioWorkspace(idea, kit, templateUrl) {
  const slides = Array.isArray(kit?.diapositives) ? kit.diapositives : [];
  const palette = Array.isArray(kit?.paletaColors) ? kit.paletaColors : ['#0F5C5C', '#FAF6F0', '#C85A32', '#E58E26'];
  const hooks = Array.isArray(kit?.ganxosAlternatius) ? kit.ganxosAlternatius : [];
  const hashtags = Array.isArray(kit?.hashtags) ? kit.hashtags : [];

  return `
    <section class="card">
      <div class="idea-card-head">
        ${renderFormatBadge(idea.Format)}
        ${renderStateBadge(idea.Estat)}
        <span class="small muted">ID: ${escapeHtml(idea.ID)}</span>
      </div>
      <h2>${escapeHtml(idea['Títol/Tema'])}</h2>
      <div class="why-box">
        <strong>Per què recomano aquest contingut</strong>
        ${escapeHtml(idea['Justificació estratègica'])}
      </div>

      <div class="form-grid" style="margin-top:0.8rem;">
        <div class="field">
          <label for="studio-format">Format</label>
          <select id="studio-format">
            ${FORMATS.map((f) => `<option value="${f}" ${idea.Format === f ? 'selected' : ''}>${f}</option>`).join('')}
          </select>
        </div>
        <div class="field">
          <label for="studio-date">Data prevista de publicació</label>
          <input type="date" id="studio-date" value="${escapeHtml(idea['Data prevista'] || '')}" />
        </div>
        <div class="field">
          <label for="studio-template-url">Enllaç plantilla Canva d'aquesta peça</label>
          <input type="url" id="studio-template-url" value="${escapeHtml(templateUrl)}" placeholder="https://www.canva.com/design/..." />
        </div>
      </div>

      ${hooks.length > 0 ? `
        <div class="callout callout-info">
          <strong>Ganxos / Títols alternatius per triar:</strong>
          <ul style="margin:0.35rem 0 0;padding-left:1.2rem;">
            ${hooks.map((h) => `<li>${escapeHtml(h)}</li>`).join('')}
          </ul>
        </div>
      ` : ''}

      <div class="field">
        <label for="studio-script">Guió detallat (ganxo 3s, desenvolupament visual/àudio, ritme i tancament)</label>
        <textarea id="studio-script" style="min-height:170px;">${escapeHtml(idea['Guió'] || '')}</textarea>
      </div>

      <div class="grid-2">
        <div class="field">
          <label for="studio-copy">Text de la publicació (Copy / Caption)</label>
          <textarea id="studio-copy" style="min-height:140px;">${escapeHtml(idea.Copy || '')}</textarea>
        </div>
        <div>
          <div class="field">
            <label for="studio-cta">Crida a l'acció (CTA orientat a compartir o comentar)</label>
            <textarea id="studio-cta" style="min-height:64px;">${escapeHtml(idea.CTA || '')}</textarea>
          </div>
          <div class="field">
            <label for="studio-hashtags">Hashtags locals i temàtics (separats per espais)</label>
            <input type="text" id="studio-hashtags" value="${escapeHtml(hashtags.join(' '))}" placeholder="#RisoterapiaTerrassa #Terrassa ..." />
          </div>
        </div>
      </div>

      <div style="display:flex;flex-wrap:wrap;gap:0.55rem;margin-top:0.5rem;">
        <button type="button" class="btn btn-primary" id="studio-save-btn">Desar canvis</button>
        <button type="button" class="btn btn-secondary" id="studio-copy-caption-btn">Copiar Copy + CTA + Hashtags</button>
        <button type="button" class="btn btn-accent" id="studio-copy-all-btn">Copiar tot per publicar</button>
      </div>
    </section>

    <section class="card card-highlight">
      <div class="view-header" style="margin-bottom:0.8rem;">
        <div>
          <h2>Kit Visual per a Canva (Bulk Create)</h2>
          <p class="muted small">Estructura exacta diapositiva per diapositiva llesta per importar a Canva.</p>
        </div>
        <div class="view-header-actions">
          <button type="button" class="btn btn-primary btn-sm" id="studio-canva-csv-btn">Descarregar CSV per a Canva Bulk Create</button>
          ${templateUrl ? `<a href="${escapeHtml(templateUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary btn-sm">Obrir plantilla de Canva ↗</a>` : `<span class="small muted" style="align-self:center;">(Afegeix l'URL de la plantilla a Configuració)</span>`}
        </div>
      </div>

      <div class="palette-swatches">
        ${palette.map((hex) => `
          <span class="swatch"><span class="swatch-dot" style="background:${escapeHtml(hex)}"></span>${escapeHtml(hex)}</span>
        `).join('')}
      </div>

      ${kit?.tipografiaSuggerida ? `<p class="small"><strong>Tipografia suggerida:</strong> ${escapeHtml(kit.tipografiaSuggerida)}</p>` : ''}
      ${kit?.notesDisseny ? `<p class="small muted"><strong>Notes de disseny:</strong> ${escapeHtml(kit.notesDisseny)}</p>` : ''}

      ${slides.length === 0
        ? `<div class="callout">Fes clic a <strong>"Generar Guió, Copy i Kit Canva"</strong> per obtenir l'estructura detallada diapositiva per diapositiva.</div>`
        : `
          <div class="slides-grid">
            ${slides.map((s, i) => `
              <div class="slide-card">
                <div class="slide-num">Diapositiva ${escapeHtml(s.numero || i + 1)}</div>
                ${s.subtitol ? `<div class="small muted">${escapeHtml(s.subtitol)}</div>` : ''}
                <h4 style="margin-top:0.2rem;">${escapeHtml(s.titol || '')}</h4>
                <p class="small">${escapeHtml(s.cos || '')}</p>
                <div class="small" style="padding-top:0.45rem;border-top:1px dashed var(--border);">
                  <strong>Visual suggerit:</strong> ${escapeHtml(s.elementVisual || '')}
                </div>
                ${s.ctaPeu ? `<div class="small muted" style="margin-top:0.3rem;"><strong>Peu / CTA:</strong> ${escapeHtml(s.ctaPeu)}</div>` : ''}
              </div>
            `).join('')}
          </div>
        `}
    </section>

    <section class="card">
      <h3>Aprovació i publicació (Human-in-the-Loop)</h3>
      <p class="muted small">Avança l'estat només quan hagis revisat o publicat manualment la peça.</p>
      <div style="display:flex;flex-wrap:wrap;gap:0.55rem;">
        ${idea.Estat === 'En producció (Guió/Canva)' ? `<button type="button" class="btn btn-secondary" data-studio-state="Pendent d'aprovació final">→ Enviar a Revisió Final</button>` : ''}
        ${idea.Estat === 'Pendent d\'aprovació final' ? `<button type="button" class="btn btn-primary" data-studio-state="Aprovada per publicar">✓ Aprovar definitivament per publicar</button>` : ''}
        ${idea.Estat === 'Aprovada per publicar' ? `<button type="button" class="btn btn-accent" data-studio-state="Publicada">✓ Confirmar que ja s'ha publicat a Instagram</button>` : ''}
        ${idea.Estat === 'Aprovada per produir' ? `<button type="button" class="btn btn-secondary" data-studio-state="En producció (Guió/Canva)">→ Passar a En producció (Guió/Canva)</button>` : ''}
      </div>
    </section>
  `;
}
