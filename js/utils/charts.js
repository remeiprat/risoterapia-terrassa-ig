/**
 * Gràfics SVG nets, responsius i sense dependències externes (funcionen offline).
 */

import { escapeHtml, formatDecimal, formatNumber } from './ui.js';

/**
 * Gràfic de barres horitzontals comparant Formats per Comparticions i Nous Seguidors mitjans
 */
export function renderFormatComparisonChart(byFormat = []) {
  const active = byFormat.filter((f) => f.count > 0);
  if (active.length === 0) {
    return `<div class="empty-chart">Registra com a mínim una publicació amb mètriques per comparar formats.</div>`;
  }

  const maxShares = Math.max(...active.map((f) => f.avgComparticions), 1);
  const maxFollowers = Math.max(...active.map((f) => f.avgNousSeguidors), 1);

  return `
    <div class="bar-chart-list">
      ${active
        .map((f) => {
          const sharePct = Math.round((f.avgComparticions / maxShares) * 100);
          const followPct = Math.round((f.avgNousSeguidors / maxFollowers) * 100);
          return `
            <div class="bar-group">
              <div class="bar-group-head">
                <strong>${escapeHtml(f.format)}</strong>
                <span class="muted">${f.count} ${f.count === 1 ? 'publicació' : 'publicacions'} · Abast mitjà: ${formatNumber(f.avgAbast)}</span>
              </div>
              <div class="bar-row">
                <span class="bar-label">Comparticions/post</span>
                <div class="bar-track">
                  <div class="bar-fill bar-shares" style="width:${Math.max(sharePct, 4)}%"></div>
                </div>
                <span class="bar-val">${formatDecimal(f.avgComparticions, 1)}</span>
              </div>
              <div class="bar-row">
                <span class="bar-label">Nous seguidors/post</span>
                <div class="bar-track">
                  <div class="bar-fill bar-followers" style="width:${Math.max(followPct, 4)}%"></div>
                </div>
                <span class="bar-val">${formatDecimal(f.avgNousSeguidors, 1)}</span>
              </div>
            </div>
          `;
        })
        .join('')}
    </div>
  `;
}

/**
 * Gràfic SVG de línies/barres d'evolució temporal (Comparticions i Nous Seguidors)
 */
export function renderTimelineSvg(timeline = []) {
  if (timeline.length === 0) {
    return `<div class="empty-chart">Encara no hi ha evolució temporal disponible.</div>`;
  }

  const items = timeline.slice(-12);
  const width = 620;
  const height = 220;
  const padLeft = 42;
  const padRight = 20;
  const padTop = 24;
  const padBottom = 42;
  const chartW = width - padLeft - padRight;
  const chartH = height - padTop - padBottom;

  const maxShares = Math.max(...items.map((i) => i.comparticions), 1);
  const maxFollowers = Math.max(...items.map((i) => i.nousSeguidors), 1);
  const stepX = items.length > 1 ? chartW / (items.length - 1) : chartW / 2;

  const pointsShares = items.map((item, idx) => {
    const x = items.length === 1 ? padLeft + chartW / 2 : padLeft + idx * stepX;
    const y = padTop + chartH - (item.comparticions / maxShares) * chartH;
    return { x, y, item };
  });

  const pointsFollowers = items.map((item, idx) => {
    const x = items.length === 1 ? padLeft + chartW / 2 : padLeft + idx * stepX;
    const y = padTop + chartH - (item.nousSeguidors / maxFollowers) * chartH;
    return { x, y, item };
  });

  const sharePath = pointsShares.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
  const followPath = pointsFollowers.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');

  return `
    <div class="svg-chart-wrap">
      <div class="chart-legend">
        <span><i class="dot dot-shares"></i> Comparticions (màx: ${formatNumber(maxShares)})</span>
        <span><i class="dot dot-followers"></i> Nous seguidors (màx: ${formatNumber(maxFollowers)})</span>
      </div>
      <svg viewBox="0 0 ${width} ${height}" class="timeline-svg" role="img" aria-label="Evolució de comparticions i nous seguidors">
        <line x1="${padLeft}" y1="${padTop}" x2="${padLeft}" y2="${padTop + chartH}" stroke="#D9CFC0" stroke-width="1"/>
        <line x1="${padLeft}" y1="${padTop + chartH}" x2="${width - padRight}" y2="${padTop + chartH}" stroke="#D9CFC0" stroke-width="1"/>
        <line x1="${padLeft}" y1="${padTop + chartH / 2}" x2="${width - padRight}" y2="${padTop + chartH / 2}" stroke="#EFE8DC" stroke-dasharray="4 4"/>
        ${items.length > 1 ? `<path d="${sharePath}" fill="none" stroke="#C85A32" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>` : ''}
        ${items.length > 1 ? `<path d="${followPath}" fill="none" stroke="#0F5C5C" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>` : ''}
        ${pointsShares
          .map(
            (p) => `
          <circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="5" fill="#C85A32">
            <title>${escapeHtml(p.item.titol)} (${escapeHtml(p.item['Data_Publicació'])}): ${p.item.comparticions} comparticions</title>
          </circle>
          <text x="${p.x.toFixed(1)}" y="${height - 14}" text-anchor="middle" font-size="11" fill="#635B52">${escapeHtml(String(p.item['Data_Publicació'] || '').slice(5))}</text>
        `
          )
          .join('')}
        ${pointsFollowers
          .map(
            (p) => `
          <circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="4.5" fill="#0F5C5C">
            <title>${escapeHtml(p.item.titol)} (${escapeHtml(p.item['Data_Publicació'])}): +${p.item.nousSeguidors} seguidors</title>
          </circle>
        `
          )
          .join('')}
      </svg>
    </div>
  `;
}
