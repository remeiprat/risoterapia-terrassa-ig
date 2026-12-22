/**
 * MÒDUL 5: Analítica de Rendiment i Detecció de Guanyadors
 * Inclou lectura de captures d'Instagram Insights amb Gemini Vision, entrada manual i importació CSV.
 */

import { todayISO } from '../config.js';
import { computePerformanceAnalytics, instagramService } from '../services/instagramService.js';
import { renderFormatComparisonChart, renderTimelineSvg } from '../utils/charts.js';
import {
  escapeHtml,
  formatDateCatalan,
  formatDecimal,
  formatNumber,
  renderFormatBadge,
  setButtonLoading,
  showConfirmModal,
  showToast
} from '../utils/ui.js';

let previewImageUrl = null;
let selectedImageFile = null;
let visionExtractionNote = '';
let draftMetrics = {
  ID_Contingut: '',
  Data_Publicació: todayISO(),
  Abast: '',
  Comparticions: '',
  Guardats: '',
  Comentaris: '',
  Likes: '',
  Nous_Seguidors: '',
  Notes: ''
};

export function renderAnaliticaView(container, store) {
  const analytics = computePerformanceAnalytics(store.data.idees, store.data.metriques);
  const ideasList = [...store.data.idees].reverse();

  container.innerHTML = `
    <div class="view-header">
      <div>
        <h1>Analítica i Detecció de Guanyadors</h1>
        <p class="muted">Registra mètriques reals (manualment, per CSV o pujant captures d'Instagram Insights llegides per Gemini Vision).</p>
      </div>
    </div>

    <div class="grid-4" style="margin-bottom:1.15rem;">
      <div class="kpi-card">
        <div class="kpi-label">Abast total</div>
        <div class="kpi-value">${formatNumber(analytics.totals.abast)}</div>
        <div class="kpi-sub">${analytics.totals.posts} publicacions analitzades</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Comparticions totals</div>
        <div class="kpi-value accent">${formatNumber(analytics.totals.comparticions)}</div>
        <div class="kpi-sub">Taxa: ${formatDecimal(analytics.avgShareRate, 2)}% sobre abast</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Nous seguidors generats</div>
        <div class="kpi-value">${formatNumber(analytics.totals.nousSeguidors)}</div>
        <div class="kpi-sub">Creixement 100% orgànic</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Guardats + Comentaris</div>
        <div class="kpi-value">${formatNumber(analytics.totals.guardats + analytics.totals.comentaris)}</div>
        <div class="kpi-sub">${formatNumber(analytics.totals.guardats)} guardats · ${formatNumber(analytics.totals.comentaris)} comentaris</div>
      </div>
    </div>

    <div class="grid-2">
      <section class="card card-highlight">
        <h2>Lectura automàtica de captura d'Instagram Insights (IA Visió)</h2>
        <p class="muted small">Puja una captura de pantalla de les estadístiques d'un Reel o post. Gemini llegirà només les xifres visibles (mai n'inventarà) i omplirà el formulari perquè ho revisis abans de desar.</p>
        <label class="upload-box" for="insights-image-input" style="display:block;">
          <strong>Fes clic per triar una captura d'Instagram Insights</strong>
          <div class="small muted">Formats suportats: PNG, JPG, WEBP</div>
          <input type="file" id="insights-image-input" accept="image/*" style="display:none;" />
          ${previewImageUrl ? `<img src="${previewImageUrl}" alt="Vista prèvia captura Insights" class="preview-img" />` : ''}
        </label>
        <div style="margin-top:0.75rem;display:flex;gap:0.55rem;flex-wrap:wrap;align-items:center;">
          <button type="button" class="btn btn-accent btn-sm" id="extract-vision-btn">Extreure mètriques amb Gemini Vision</button>
          <label class="btn btn-secondary btn-sm" style="cursor:pointer;">
            Importar CSV d'Insights
            <input type="file" id="insights-csv-input" accept=".csv,text/csv" style="display:none;" />
          </label>
        </div>
        ${visionExtractionNote ? `<div class="callout callout-info" style="margin-top:0.75rem;margin-bottom:0;"><strong>Lectura Gemini Vision:</strong> ${escapeHtml(visionExtractionNote)}</div>` : ''}
      </section>

      <section class="card card-teal">
        <h2>Registrar mètriques reals</h2>
        <form id="metrics-form">
          <div class="form-grid">
            <div class="field">
              <label for="m-idea">Contingut vinculat (opcional)</label>
              <select id="m-idea">
                <option value="">-- Sense vincular / entrada lliure --</option>
                ${ideasList.map((i) => `
                  <option value="${escapeHtml(i.ID)}" ${draftMetrics.ID_Contingut === i.ID ? 'selected' : ''}>
                    [${escapeHtml(i.Format)}] ${escapeHtml(String(i['Títol/Tema'] || '').slice(0, 45))}
                  </option>
                `).join('')}
              </select>
            </div>
            <div class="field">
              <label for="m-date">Data publicació</label>
              <input type="date" id="m-date" value="${escapeHtml(draftMetrics.Data_Publicació)}" required />
            </div>
          </div>

          <div class="form-grid" style="grid-template-columns:repeat(3, minmax(0, 1fr));">
            <div class="field">
              <label for="m-abast">Abast</label>
              <input type="number" min="0" id="m-abast" value="${escapeHtml(draftMetrics.Abast)}" required />
            </div>
            <div class="field">
              <label for="m-comp">Comparticions *</label>
              <input type="number" min="0" id="m-comp" value="${escapeHtml(draftMetrics.Comparticions)}" required />
            </div>
            <div class="field">
              <label for="m-seg">Nous seguidors *</label>
              <input type="number" min="0" id="m-seg" value="${escapeHtml(draftMetrics.Nous_Seguidors)}" required />
            </div>
            <div class="field">
              <label for="m-guard">Guardats</label>
              <input type="number" min="0" id="m-guard" value="${escapeHtml(draftMetrics.Guardats)}" />
            </div>
            <div class="field">
              <label for="m-com">Comentaris</label>
              <input type="number" min="0" id="m-com" value="${escapeHtml(draftMetrics.Comentaris)}" />
            </div>
            <div class="field">
              <label for="m-likes">M'agrada</label>
              <input type="number" min="0" id="m-likes" value="${escapeHtml(draftMetrics.Likes)}" />
            </div>
          </div>

          <div class="field">
            <label for="m-notes">Notes (ganxo utilitzat, tema o observacions)</label>
            <input type="text" id="m-notes" value="${escapeHtml(draftMetrics.Notes)}" placeholder="Ex: Ganxo amb humor de WhatsApp familiar · molt compartit" />
          </div>

          <button type="submit" class="btn btn-primary" id="metrics-save-btn">Desar mètriques reals</button>
        </form>
      </section>
    </div>

    <div class="grid-2">
      <section class="card">
        <h2>Comparativa per Format (Comparticions i Nous Seguidors)</h2>
        <p class="muted small">Mitjana real per publicació segons les dades registrades.</p>
        ${renderFormatComparisonChart(analytics.byFormat)}
      </section>

      <section class="card">
        <h2>Evolució temporal (Comparticions i Nous Seguidors)</h2>
        <p class="muted small">Passa el ratolí o toca els punts per veure el detall de cada peça.</p>
        ${renderTimelineSvg(analytics.timeline)}
      </section>
    </div>

    <section class="card card-highlight">
      <h2>Detecció automàtica de guanyadors</h2>
      ${analytics.topWinners.length === 0
        ? `<p class="muted" style="margin:0;">Encara no hi ha mètriques reals registrades. Afegeix les primeres publicacions per detectar quins temes i formats porten més comparticions i nous seguidors.</p>`
        : `
          <div class="grid-2">
            <div>
              <h3>Top per Comparticions</h3>
              <ol style="padding-left:1.2rem;margin:0.4rem 0 0;">
                ${analytics.topByShares.map((r) => `
                  <li style="margin-bottom:0.5rem;">
                    ${renderFormatBadge(r.format)} <strong>${escapeHtml(r.titol)}</strong><br/>
                    <span class="small muted">${formatNumber(r.comparticions)} comparticions (${formatDecimal(r.shareRate, 1)}% abast) · +${formatNumber(r.nousSeguidors)} seguidors</span>
                  </li>
                `).join('')}
              </ol>
            </div>
            <div>
              <h3>Top per Nous Seguidors</h3>
              <ol style="padding-left:1.2rem;margin:0.4rem 0 0;">
                ${analytics.topByFollowers.map((r) => `
                  <li style="margin-bottom:0.5rem;">
                    ${renderFormatBadge(r.format)} <strong>${escapeHtml(r.titol)}</strong><br/>
                    <span class="small muted">+${formatNumber(r.nousSeguidors)} nous seguidors · ${formatNumber(r.comparticions)} comparticions · Abast: ${formatNumber(r.abast)}</span>
                  </li>
                `).join('')}
              </ol>
            </div>
          </div>
        `}
    </section>

    <section class="card">
      <h2>Històric complet de mètriques (${store.data.metriques.length})</h2>
      ${store.data.metriques.length === 0
        ? `<div class="callout">Cap fila registrada encara a la pestanya <code>Metriques</code>.</div>`
        : `
          <div class="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Data</th>
                  <th>Contingut / Notes</th>
                  <th>Abast</th>
                  <th>Comparticions</th>
                  <th>Nous seg.</th>
                  <th>Guardats</th>
                  <th>Comentaris</th>
                  <th>Likes</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                ${analytics.enriched.map((r, idx) => `
                  <tr>
                    <td style="white-space:nowrap;">${formatDateCatalan(r['Data_Publicació'])}</td>
                    <td>
                      ${renderFormatBadge(r.format)} <strong>${escapeHtml(r.titol)}</strong>
                      ${r.Notes && r.Notes !== r.titol ? `<div class="small muted">${escapeHtml(r.Notes)}</div>` : ''}
                    </td>
                    <td>${formatNumber(r.abast)}</td>
                    <td><strong style="color:var(--accent);">${formatNumber(r.comparticions)}</strong></td>
                    <td><strong style="color:var(--primary);">+${formatNumber(r.nousSeguidors)}</strong></td>
                    <td>${formatNumber(r.guardats)}</td>
                    <td>${formatNumber(r.comentaris)}</td>
                    <td>${formatNumber(r.likes)}</td>
                    <td><button type="button" class="btn btn-ghost btn-sm" style="color:var(--danger);" data-del-metric="${idx}">✕</button></td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        `}
    </section>
  `;

  const imgInput = container.querySelector('#insights-image-input');
  imgInput.addEventListener('change', () => {
    const file = imgInput.files?.[0];
    if (!file) return;
    selectedImageFile = file;
    if (previewImageUrl) URL.revokeObjectURL(previewImageUrl);
    previewImageUrl = URL.createObjectURL(file);
    visionExtractionNote = '';
    const box = container.querySelector('.upload-box');
    const existingImg = box.querySelector('img');
    if (existingImg) {
      existingImg.src = previewImageUrl;
    } else {
      const img = document.createElement('img');
      img.src = previewImageUrl;
      img.alt = 'Vista prèvia captura Insights';
      img.className = 'preview-img';
      box.appendChild(img);
    }
  });

  const visionBtn = container.querySelector('#extract-vision-btn');
  visionBtn.addEventListener('click', async () => {
    if (!selectedImageFile) {
      showToast('Primer selecciona una captura de pantalla d\'Instagram Insights.', 'warn');
      return;
    }
    setButtonLoading(visionBtn, true, 'Llegint captura amb Gemini Vision...');
    try {
      const extracted = await instagramService.extractMetricsFromImage({
        file: selectedImageFile,
        settings: store.settings,
        strategicMemory: store.getActiveStrategicMemory()
      });

      draftMetrics = {
        ...draftMetrics,
        Data_Publicació: extracted.dataDetectada || todayISO(),
        Abast: extracted.abast ?? '',
        Comparticions: extracted.comparticions ?? '',
        Guardats: extracted.guardats ?? '',
        Comentaris: extracted.comentaris ?? '',
        Likes: extracted.likes ?? '',
        Nous_Seguidors: extracted.nousSeguidors ?? '',
        Notes: [extracted.titolOReferenciaDetectada, extracted.notesLectura].filter(Boolean).join(' · ')
      };
      visionExtractionNote = extracted.notesLectura || 'Xifres llegides. Revisa-les abans de desar.';
      renderAnaliticaView(container, store);
      showToast('Captura llegida! Revisa les xifres i fes clic a "Desar mètriques reals".', 'success');
    } catch (err) {
      showToast(err.message, 'error', 5500);
    } finally {
      setButtonLoading(visionBtn, false);
    }
  });

  // Importació CSV
  const csvInput = container.querySelector('#insights-csv-input');
  csvInput.addEventListener('change', async () => {
    const file = csvInput.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsedRows = instagramService.parseInsightsCsv(text);
      if (parsedRows.length === 0) {
        showToast('No s\'ha trobat cap fila vàlida al CSV.', 'warn');
        return;
      }
      const ok = await showConfirmModal({
        title: `Importar ${parsedRows.length} files del CSV?`,
        message: 'S\'afegiran a la pestanya Metriques perquè puguis analitzar-les i detectar guanyadors.',
        confirmLabel: 'Importar dades'
      });
      if (!ok) return;
      await store.bulkAddMetrics(parsedRows);
      showToast(`S'han importat ${parsedRows.length} registres de mètriques!`, 'success');
    } catch (err) {
      showToast(err.message, 'error', 5500);
    } finally {
      csvInput.value = '';
    }
  });

  // Desar formulari manual
  const form = container.querySelector('#metrics-form');
  const saveBtn = container.querySelector('#metrics-save-btn');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    setButtonLoading(saveBtn, true, 'Desant...');
    try {
      const payload = {
        ID_Contingut: container.querySelector('#m-idea').value,
        Data_Publicació: container.querySelector('#m-date').value || todayISO(),
        Abast: Number(container.querySelector('#m-abast').value) || 0,
        Comparticions: Number(container.querySelector('#m-comp').value) || 0,
        Guardats: Number(container.querySelector('#m-guard').value) || 0,
        Comentaris: Number(container.querySelector('#m-com').value) || 0,
        Likes: Number(container.querySelector('#m-likes').value) || 0,
        Nous_Seguidors: Number(container.querySelector('#m-seg').value) || 0,
        Notes: container.querySelector('#m-notes').value.trim()
      };

      draftMetrics = {
        ID_Contingut: '',
        Data_Publicació: todayISO(),
        Abast: '',
        Comparticions: '',
        Guardats: '',
        Comentaris: '',
        Likes: '',
        Nous_Seguidors: '',
        Notes: ''
      };
      visionExtractionNote = '';
      if (previewImageUrl) URL.revokeObjectURL(previewImageUrl);
      previewImageUrl = null;
      selectedImageFile = null;

      await store.addMetric(payload);
      showToast('Mètriques reals desades!', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setButtonLoading(saveBtn, false);
    }
  });

  container.querySelectorAll('[data-del-metric]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const idx = Number(btn.dataset.delMetric);
      const ok = await showConfirmModal({
        title: 'Eliminar aquest registre de mètriques?',
        message: 'S\'esborrarà de la pestanya Metriques.',
        confirmLabel: 'Eliminar',
        danger: true
      });
      if (!ok) return;
      try {
        await store.deleteMetric(idx);
        showToast('Registre eliminat.', 'info');
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  });
}
