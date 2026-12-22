/**
 * MÒDUL 6: Cervell Estratègic (Aprenentatge Continu i Memòria Estratègica)
 */

import { todayISO } from '../config.js';
import { analyzeStrategicBrain, isRuleActive } from '../services/geminiService.js';
import {
  escapeHtml,
  formatDateCatalan,
  setButtonLoading,
  showConfirmModal,
  showToast
} from '../utils/ui.js';

let lastBrainAnalysis = null;

export function renderCervellView(container, store) {
  const memoria = store.data.memoria;
  const activeRules = store.getActiveStrategicMemory();
  const metricsCount = store.data.metriques.length;

  container.innerHTML = `
    <div class="view-header">
      <div>
        <h1>Cervell Estratègic</h1>
        <p class="muted">Analitza les mètriques reals del compte i actualitza la <strong>Memòria Estratègica</strong> que s'injecta automàticament en totes les futures generacions d'idees i calendaris.</p>
      </div>
    </div>

    <section class="card card-teal">
      <div class="view-header" style="margin-bottom:0.5rem;">
        <div>
          <h2>Anàlisi estratègica basada en dades reals</h2>
          <p class="muted small">Actualment hi ha <strong>${metricsCount}</strong> publicacions amb mètriques registrades. Si hi ha poques dades, el Cervell t'ho dirà amb transparència sense inventar patrons.</p>
        </div>
        <button type="button" class="btn btn-accent" id="brain-analyze-btn" ${metricsCount === 0 ? 'disabled' : ''}>Analitzar mètriques i extreure aprenentatges</button>
      </div>
      ${metricsCount === 0 ? `<div class="callout callout-warn" style="margin-bottom:0;">Encara no hi ha mètriques registrades. Ves a <strong>Analítica</strong> per afegir les teves primeres dades reals abans d'executar l'anàlisi automàtica (o afegeix regles manuals a sota).</div>` : ''}
    </section>

    ${lastBrainAnalysis ? renderBrainAnalysisResult(lastBrainAnalysis) : ''}

    <section class="card card-highlight">
      <h2>Memòria Estratègica (${activeRules.length} actives de ${memoria.length})</h2>
      <p class="muted small">Totes les regles marcades com a <strong>ACTIVES</strong> s'envien automàticament dins el <em>System Prompt</em> de Gemini cada vegada que demanes idees, guions o un calendari.</p>

      ${memoria.length === 0
        ? `<div class="callout">Encara no hi ha regles a la pestanya <code>Memoria_Estrategica</code>.</div>`
        : `
          <div class="table-wrap" style="margin-bottom:1rem;">
            <table>
              <thead>
                <tr>
                  <th>Estat</th>
                  <th>Data</th>
                  <th>Aprenentatge</th>
                  <th>Acció recomanada</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                ${memoria.map((r, idx) => {
                  const active = isRuleActive(r);
                  return `
                    <tr>
                      <td>
                        <button type="button" class="btn btn-sm ${active ? 'btn-primary' : 'btn-secondary'}" data-toggle-rule="${idx}">
                          ${active ? '✓ Activa' : 'Inactiva'}
                        </button>
                      </td>
                      <td style="white-space:nowrap;">${formatDateCatalan(r.Data)}</td>
                      <td><strong>${escapeHtml(r.Aprenentatge)}</strong></td>
                      <td>${escapeHtml(r['Acció_Recomanada'])}</td>
                      <td>
                        <button type="button" class="btn btn-ghost btn-sm" style="color:var(--danger);" data-del-rule="${idx}">✕</button>
                      </td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
        `}

      <h3>Afegir regla manualment a la Memòria Estratègica</h3>
      <form id="manual-rule-form" class="form-grid" style="align-items:end;">
        <div class="field" style="margin-bottom:0;">
          <label for="rule-learn">Aprenentatge observat</label>
          <input type="text" id="rule-learn" required placeholder="Ex: Els carrusels sobre anècdotes de Terrassa doblen les comparticions" />
        </div>
        <div class="field" style="margin-bottom:0;">
          <label for="rule-action">Acció recomanada per a la IA</label>
          <input type="text" id="rule-action" required placeholder="Ex: Incloure mínim 1 carrusel local de Terrassa per setmana" />
        </div>
        <div class="field" style="margin-bottom:0;">
          <button type="submit" class="btn btn-primary">Desar regla activa</button>
        </div>
      </form>
    </section>
  `;

  const analyzeBtn = container.querySelector('#brain-analyze-btn');
  if (analyzeBtn) {
    analyzeBtn.addEventListener('click', async () => {
      setButtonLoading(analyzeBtn, true, 'Analitzant rendiment real...');
      try {
        lastBrainAnalysis = await analyzeStrategicBrain({
          settings: store.settings,
          idees: store.data.idees,
          metriques: store.data.metriques,
          currentMemory: store.data.memoria
        });
        renderCervellView(container, store);
        showToast('Anàlisi estratègica completada! Revisa i aprova les regles que vulguis desar.', 'success');
      } catch (err) {
        showToast(err.message, 'error', 5500);
      } finally {
        setButtonLoading(analyzeBtn, false);
      }
    });
  }

  container.querySelectorAll('[data-save-brain-rule]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const idx = Number(btn.dataset.saveBrainRule);
      const r = lastBrainAnalysis?.novesReglesMemoria?.[idx];
      if (!r) return;
      setButtonLoading(btn, true, 'Desant...');
      try {
        r._saved = true;
        await store.addMemoryRule({
          Data: todayISO(),
          Aprenentatge: r.aprenentatge,
          'Acció_Recomanada': r.accioRecomanada,
          Activa: true
        });
        showToast('Regla desada i activada a la Memòria Estratègica!', 'success');
      } catch (err) {
        r._saved = false;
        showToast(err.message, 'error');
      } finally {
        setButtonLoading(btn, false);
      }
    });
  });

  container.querySelector('#manual-rule-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await store.addMemoryRule({
        Data: todayISO(),
        Aprenentatge: container.querySelector('#rule-learn').value.trim(),
        'Acció_Recomanada': container.querySelector('#rule-action').value.trim(),
        Activa: true
      });
      showToast('Regla afegida a la Memòria Estratègica!', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  });

  container.querySelectorAll('[data-toggle-rule]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      try {
        await store.toggleMemoryRule(Number(btn.dataset.toggleRule));
        showToast('Estat de la regla actualitzat.', 'info');
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  });

  container.querySelectorAll('[data-del-rule]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const idx = Number(btn.dataset.delRule);
      const ok = await showConfirmModal({
        title: 'Eliminar aquesta regla estratègica?',
        message: 'Deixarà d\'injectar-se en futures generacions.',
        confirmLabel: 'Eliminar',
        danger: true
      });
      if (!ok) return;
      try {
        await store.deleteMemoryRule(idx);
        showToast('Regla eliminada.', 'info');
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  });
}

function renderBrainAnalysisResult(a) {
  return `
    <section class="card">
      <h2>Conclusions de l'última anàlisi</h2>
      ${a.avisMostra ? `<div class="callout callout-warn"><strong>Transparència de mostra:</strong> ${escapeHtml(a.avisMostra)}</div>` : ''}
      <p>${escapeHtml(a.resumExecutiu || '')}</p>

      <div class="grid-3" style="margin-bottom:1rem;">
        <div class="callout callout-success" style="margin:0;">
          <strong>Què funciona millor</strong>
          <ul style="margin:0.4rem 0 0;padding-left:1.1rem;">
            ${(a.queFuncionaMillor || []).map((x) => `<li>${escapeHtml(x)}</li>`).join('')}
          </ul>
        </div>
        <div class="callout callout-warn" style="margin:0;">
          <strong>Què cal ajustar</strong>
          <ul style="margin:0.4rem 0 0;padding-left:1.1rem;">
            ${(a.queCalAjustar || []).map((x) => `<li>${escapeHtml(x)}</li>`).join('')}
          </ul>
        </div>
        <div class="callout callout-info" style="margin:0;">
          <strong>Formats a potenciar</strong>
          <ul style="margin:0.4rem 0 0;padding-left:1.1rem;">
            ${(a.formatsAPotenciar || []).map((x) => `<li>${escapeHtml(x)}</li>`).join('')}
          </ul>
        </div>
      </div>

      ${Array.isArray(a.novesReglesMemoria) && a.novesReglesMemoria.length > 0 ? `
        <h3>Regles proposades per desar a la Memòria Estratègica</h3>
        <p class="muted small">Tu decideixes quines regles aproves per incorporar al criteri del Director de Màrqueting.</p>
        ${a.novesReglesMemoria.map((r, i) => `
          <div class="idea-card" style="margin-bottom:0.65rem;">
            <strong>${escapeHtml(r.aprenentatge)}</strong>
            <p class="small" style="margin:0.3rem 0;"><strong>Acció recomanada:</strong> ${escapeHtml(r.accioRecomanada)}</p>
            <div class="why-box" style="margin:0.4rem 0;">
              <strong>Per què ho recomano (dades reals)</strong>
              ${escapeHtml(r.perQue || '')}
            </div>
            <button type="button" class="btn ${r._saved ? 'btn-secondary' : 'btn-primary'} btn-sm" data-save-brain-rule="${i}" ${r._saved ? 'disabled' : ''}>${r._saved ? '✓ Desada a la Memòria' : '✓ Aprovar i desar a Memòria Estratègica'}</button>
          </div>
        `).join('')}
      ` : ''}
    </section>
  `;
}
