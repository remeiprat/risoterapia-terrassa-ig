/**
 * MÒDUL 4: Calendari Editorial Interactiu (Vista Mensual i Setmanal + Proposta IA)
 */

import { FORMATS, todayISO } from '../config.js';
import { proposeEditorialCalendar } from '../services/geminiService.js';
import {
  escapeHtml,
  formatDateCatalan,
  renderFormatBadge,
  renderStateBadge,
  setButtonLoading,
  showToast
} from '../utils/ui.js';

let calMode = 'month'; // 'month' | 'week'
let cursorDate = new Date();
let lastProposal = null;
let selectedCalendarIdeaId = null;

function toIsoDate(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function getMonday(d) {
  const copy = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const day = copy.getDay();
  const diff = (day === 0 ? -6 : 1) - day;
  copy.setDate(copy.getDate() + diff);
  return copy;
}

export function renderCalendariView(container, store) {
  const ideas = store.data.idees.filter((i) => i.Estat !== 'Descartada');
  const byDate = new Map();
  ideas.forEach((i) => {
    const key = String(i['Data prevista'] || '').trim();
    if (!key) return;
    if (!byDate.has(key)) byDate.set(key, []);
    byDate.get(key).push(i);
  });

  const unscheduled = ideas.filter((i) => !i['Data prevista']);
  const selectedIdea = ideas.find((i) => String(i.ID) === String(selectedCalendarIdeaId)) || null;

  const periodLabel = calMode === 'month'
    ? new Intl.DateTimeFormat('ca-ES', { month: 'long', year: 'numeric' }).format(cursorDate)
    : (() => {
        const mon = getMonday(cursorDate);
        const sun = new Date(mon);
        sun.setDate(mon.getDate() + 6);
        return `Setmana del ${formatDateCatalan(toIsoDate(mon))} al ${formatDateCatalan(toIsoDate(sun))}`;
      })();

  container.innerHTML = `
    <div class="view-header">
      <div>
        <h1>Calendari Editorial</h1>
        <p class="muted">Planificació visual mensual i setmanal per format i estat d'aprovació.</p>
      </div>
      <div class="view-header-actions">
        <button type="button" class="btn ${calMode === 'month' ? 'btn-primary' : 'btn-secondary'} btn-sm" id="cal-mode-month">Vista mensual</button>
        <button type="button" class="btn ${calMode === 'week' ? 'btn-primary' : 'btn-secondary'} btn-sm" id="cal-mode-week">Vista setmanal</button>
      </div>
    </div>

    <section class="card card-teal">
      <h2>Proposar calendari editorial amb IA</h2>
      <p class="muted small">Gemini dissenyarà un calendari equilibrat (2-3 publicacions setmanals + Stories), explicant-te la distribució estratègica. Totes les peces entraran com a <strong>Proposta</strong>.</p>
      <form id="cal-propose-form" class="form-grid" style="align-items:end;">
        <div class="field" style="margin-bottom:0;">
          <label for="cal-start">Data d'inici</label>
          <input type="date" id="cal-start" value="${todayISO()}" required />
        </div>
        <div class="field" style="margin-bottom:0;">
          <label for="cal-weeks">Durada</label>
          <select id="cal-weeks">
            <option value="1">1 setmana</option>
            <option value="2" selected>2 setmanes</option>
            <option value="4">4 setmanes (mes complet)</option>
          </select>
        </div>
        <div class="field" style="margin-bottom:0;">
          <label for="cal-rate">Publicacions / setmana</label>
          <select id="cal-rate">
            <option value="2">2 publicacions + Stories</option>
            <option value="3" selected>3 publicacions + Stories</option>
          </select>
        </div>
        <div class="field" style="margin-bottom:0;">
          <button type="submit" class="btn btn-accent" id="cal-propose-btn">Proposar calendari</button>
        </div>
      </form>
    </section>

    ${lastProposal ? renderProposalPreview(lastProposal) : ''}

    <section class="card">
      <div class="view-header" style="margin-bottom:0.9rem;align-items:center;">
        <div style="display:flex;align-items:center;gap:0.5rem;">
          <button type="button" class="btn btn-secondary btn-sm" id="cal-prev">←</button>
          <h2 style="margin:0;text-transform:capitalize;">${escapeHtml(periodLabel)}</h2>
          <button type="button" class="btn btn-secondary btn-sm" id="cal-next">→</button>
          <button type="button" class="btn btn-ghost btn-sm" id="cal-today">Avui</button>
        </div>
        <div style="display:flex;gap:0.4rem;flex-wrap:wrap;">
          ${FORMATS.map((f) => renderFormatBadge(f)).join('')}
        </div>
      </div>

      ${calMode === 'month' ? renderMonthGrid(cursorDate, byDate) : renderWeekGrid(cursorDate, byDate)}
    </section>

    ${selectedIdea ? `
      <section class="card card-highlight">
        <div class="idea-card-head">
          ${renderFormatBadge(selectedIdea.Format)}
          ${renderStateBadge(selectedIdea.Estat)}
          <span class="small muted">ID: ${escapeHtml(selectedIdea.ID)}</span>
        </div>
        <h3>${escapeHtml(selectedIdea['Títol/Tema'])}</h3>
        <div class="why-box">
          <strong>Per què recomano aquest contingut</strong>
          ${escapeHtml(selectedIdea['Justificació estratègica'] || 'Sense justificació.')}
        </div>
        <div class="form-grid" style="align-items:end;">
          <div class="field" style="margin-bottom:0;">
            <label for="cal-edit-date">Reprogramar data</label>
            <input type="date" id="cal-edit-date" value="${escapeHtml(selectedIdea['Data prevista'] || '')}" />
          </div>
          <div style="display:flex;gap:0.5rem;flex-wrap:wrap;">
            <button type="button" class="btn btn-primary btn-sm" id="cal-save-date">Desar data</button>
            ${selectedIdea.Estat === 'Proposta'
              ? `<button type="button" class="btn btn-secondary btn-sm" id="cal-go-lab">Revisar al Laboratori</button>`
              : `<button type="button" class="btn btn-accent btn-sm" id="cal-go-studio">Obrir a l'Estudi</button>`}
            <button type="button" class="btn btn-ghost btn-sm" id="cal-close-detail">Tancar</button>
          </div>
        </div>
      </section>
    ` : ''}

    ${unscheduled.length > 0 ? `
      <section class="card">
        <h3>Idees actives sense data assignada (${unscheduled.length})</h3>
        <p class="muted small">Assigna'ls una data per situar-les al calendari editorial.</p>
        <div style="display:flex;flex-direction:column;gap:0.55rem;">
          ${unscheduled.slice(0, 10).map((item) => `
            <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:0.6rem;padding:0.6rem;border:1px solid var(--border);border-radius:10px;">
              <div>
                ${renderFormatBadge(item.Format)} ${renderStateBadge(item.Estat)}
                <strong style="margin-left:0.35rem;">${escapeHtml(item['Títol/Tema'])}</strong>
              </div>
              <div style="display:flex;gap:0.4rem;align-items:center;">
                <input type="date" data-assign-date-input="${escapeHtml(item.ID)}" style="width:auto;padding:0.35rem 0.5rem;" />
                <button type="button" class="btn btn-secondary btn-sm" data-assign-date-btn="${escapeHtml(item.ID)}">Assignar</button>
              </div>
            </div>
          `).join('')}
        </div>
      </section>
    ` : ''}
  `;

  container.querySelector('#cal-mode-month').addEventListener('click', () => {
    calMode = 'month';
    renderCalendariView(container, store);
  });
  container.querySelector('#cal-mode-week').addEventListener('click', () => {
    calMode = 'week';
    renderCalendariView(container, store);
  });

  container.querySelector('#cal-prev').addEventListener('click', () => {
    if (calMode === 'month') {
      cursorDate = new Date(cursorDate.getFullYear(), cursorDate.getMonth() - 1, 1);
    } else {
      cursorDate = new Date(cursorDate.getFullYear(), cursorDate.getMonth(), cursorDate.getDate() - 7);
    }
    renderCalendariView(container, store);
  });

  container.querySelector('#cal-next').addEventListener('click', () => {
    if (calMode === 'month') {
      cursorDate = new Date(cursorDate.getFullYear(), cursorDate.getMonth() + 1, 1);
    } else {
      cursorDate = new Date(cursorDate.getFullYear(), cursorDate.getMonth(), cursorDate.getDate() + 7);
    }
    renderCalendariView(container, store);
  });

  container.querySelector('#cal-today').addEventListener('click', () => {
    cursorDate = new Date();
    renderCalendariView(container, store);
  });

  container.querySelectorAll('[data-cal-idea]').forEach((btn) => {
    btn.addEventListener('click', () => {
      selectedCalendarIdeaId = btn.dataset.calIdea;
      renderCalendariView(container, store);
    });
  });

  if (selectedIdea) {
    container.querySelector('#cal-save-date').addEventListener('click', async () => {
      const newDate = container.querySelector('#cal-edit-date').value;
      try {
        await store.updateIdea(selectedIdea.ID, { 'Data prevista': newDate });
        showToast('Data actualitzada al calendari!', 'success');
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
    const goLab = container.querySelector('#cal-go-lab');
    if (goLab) goLab.addEventListener('click', () => store.setRoute('idees'));
    const goStudio = container.querySelector('#cal-go-studio');
    if (goStudio) goStudio.addEventListener('click', () => store.setRoute('estudi', { ideaId: selectedIdea.ID }));
    container.querySelector('#cal-close-detail').addEventListener('click', () => {
      selectedCalendarIdeaId = null;
      renderCalendariView(container, store);
    });
  }

  container.querySelectorAll('[data-assign-date-btn]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = btn.dataset.assignDateBtn;
      const input = container.querySelector(`[data-assign-date-input="${CSS.escape(id)}"]`);
      if (!input || !input.value) {
        showToast('Tria una data abans d\'assignar.', 'warn');
        return;
      }
      try {
        await store.updateIdea(id, { 'Data prevista': input.value });
        showToast('Peça afegida al calendari!', 'success');
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  });

  // Proposar calendari IA
  const propForm = container.querySelector('#cal-propose-form');
  const propBtn = container.querySelector('#cal-propose-btn');
  propForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    setButtonLoading(propBtn, true, 'Planificant calendari...');
    try {
      lastProposal = await proposeEditorialCalendar({
        settings: store.settings,
        startDate: container.querySelector('#cal-start').value || todayISO(),
        weeks: Number(container.querySelector('#cal-weeks').value) || 2,
        postsPerWeek: Number(container.querySelector('#cal-rate').value) || 3,
        includeStories: true,
        existingIdeas: store.data.idees,
        strategicMemory: store.getActiveStrategicMemory()
      });
      renderCalendariView(container, store);
      showToast('Proposta de calendari generada! Revisa-la abans d\'afegir-la.', 'success');
    } catch (err) {
      showToast(err.message, 'error', 5500);
    } finally {
      setButtonLoading(propBtn, false);
    }
  });

  const acceptPropBtn = container.querySelector('#cal-accept-proposal');
  if (acceptPropBtn && lastProposal) {
    acceptPropBtn.addEventListener('click', async () => {
      setButtonLoading(acceptPropBtn, true, 'Afegint propostes...');
      try {
        const rows = (lastProposal.peces || []).map((p) => ({
          'Data prevista': p.dataPrevista || '',
          Format: FORMATS.includes(p.format) ? p.format : 'Carrusel',
          'Títol/Tema': p.titol,
          'Justificació estratègica': p.justificacioEstrategica
        }));
        lastProposal = null;
        await store.bulkAddIdeas(rows);
        showToast(`${rows.length} peces afegides al calendari en estat Proposta (pendents d'aprovació)!`, 'success');
      } catch (err) {
        showToast(err.message, 'error');
      } finally {
        setButtonLoading(acceptPropBtn, false);
      }
    });
  }

  const discardPropBtn = container.querySelector('#cal-discard-proposal');
  if (discardPropBtn) {
    discardPropBtn.addEventListener('click', () => {
      lastProposal = null;
      renderCalendariView(container, store);
    });
  }
}

function renderProposalPreview(proposal) {
  const peces = Array.isArray(proposal.peces) ? proposal.peces : [];
  return `
    <section class="card card-highlight">
      <h2>Proposta de calendari editorial (${peces.length} peces)</h2>
      <div class="why-box">
        <strong>Distribució estratègica recomanada</strong>
        ${escapeHtml(proposal.explicacioEstrategica || '')}
      </div>
      <div class="table-wrap" style="margin-bottom:0.85rem;">
        <table>
          <thead>
            <tr>
              <th>Data</th>
              <th>Format</th>
              <th>Títol / Tema</th>
              <th>Per què recomano aquest contingut</th>
            </tr>
          </thead>
          <tbody>
            ${peces.map((p) => `
              <tr>
                <td style="white-space:nowrap;">${formatDateCatalan(p.dataPrevista)}</td>
                <td>${renderFormatBadge(p.format)}</td>
                <td><strong>${escapeHtml(p.titol)}</strong></td>
                <td class="small">${escapeHtml(p.justificacioEstrategica)}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
      <div style="display:flex;gap:0.55rem;flex-wrap:wrap;">
        <button type="button" class="btn btn-primary" id="cal-accept-proposal">Afegir totes al calendari (com a Propostes)</button>
        <button type="button" class="btn btn-secondary" id="cal-discard-proposal">Descartar proposta</button>
      </div>
    </section>
  `;
}

function renderMonthGrid(refDate, byDate) {
  const year = refDate.getFullYear();
  const month = refDate.getMonth();
  const firstDay = new Date(year, month, 1);
  const start = getMonday(firstDay);
  const today = todayISO();

  const days = [];
  for (let i = 0; i < 42; i++) {
    const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
    days.push(d);
  }

  const dows = ['Dl', 'Dt', 'Dc', 'Dj', 'Dv', 'Ds', 'Dg'];

  return `
    <div class="calendar-grid">
      ${dows.map((d) => `<div class="cal-dow">${d}</div>`).join('')}
      ${days.map((d) => {
        const iso = toIsoDate(d);
        const items = byDate.get(iso) || [];
        const isOther = d.getMonth() !== month;
        const isToday = iso === today;
        return `
          <div class="cal-cell ${isOther ? 'other-month' : ''} ${isToday ? 'is-today' : ''}">
            <div class="cal-day-num">${d.getDate()}${isToday ? ' · Avui' : ''}</div>
            ${items.map((item) => `
              <button type="button" class="cal-item format-${String(item.Format || 'post').toLowerCase()}" data-cal-idea="${escapeHtml(item.ID)}" title="${escapeHtml(item.Estat)}">
                <strong>${escapeHtml(item.Format)}</strong> · ${escapeHtml(String(item['Títol/Tema'] || '').slice(0, 38))}
                <div style="font-size:0.68rem;opacity:0.8;">${escapeHtml(item.Estat)}</div>
              </button>
            `).join('')}
          </div>
        `;
      }).join('')}
    </div>
  `;
}

function renderWeekGrid(refDate, byDate) {
  const mon = getMonday(refDate);
  const today = todayISO();
  const dows = ['Dilluns', 'Dimarts', 'Dimecres', 'Dijous', 'Divendres', 'Dissabte', 'Diumenge'];

  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + i);
    return { date: d, iso: toIsoDate(d), label: dows[i] };
  });

  return `
    <div class="calendar-grid">
      ${days.map(({ date, iso, label }) => {
        const items = byDate.get(iso) || [];
        return `
          <div class="cal-cell ${iso === today ? 'is-today' : ''}" style="min-height:170px;">
            <div class="cal-day-num">${label} ${date.getDate()}</div>
            ${items.length === 0 ? `<div class="small muted" style="opacity:0.6;">—</div>` : ''}
            ${items.map((item) => `
              <button type="button" class="cal-item format-${String(item.Format || 'post').toLowerCase()}" data-cal-idea="${escapeHtml(item.ID)}">
                <strong>${escapeHtml(item.Format)}</strong>
                <div>${escapeHtml(item['Títol/Tema'])}</div>
                <div style="font-size:0.7rem;margin-top:0.2rem;opacity:0.85;">${escapeHtml(item.Estat)}</div>
              </button>
            `).join('')}
          </div>
        `;
      }).join('')}
    </div>
  `;
}
