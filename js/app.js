/**
 * Punt d'entrada principal de la PWA @risoterapia.terrassa
 */

import { isSheetsConfigured } from './services/sheetsService.js';
import { store } from './state.js';
import { showToast } from './utils/ui.js';
import { renderAnaliticaView } from './views/analiticaView.js';
import { renderCalendariView } from './views/calendariView.js';
import { renderCervellView } from './views/cervellView.js';
import { renderConfigView } from './views/configView.js';
import { renderDashboardView } from './views/dashboardView.js';
import { renderEstudiView } from './views/estudiView.js';
import { renderIdeesView } from './views/ideesView.js';
import { renderManualView } from './views/manualView.js';
import { renderRadarView } from './views/radarView.js';

const ROUTES = [
  { id: 'dashboard', label: 'Resum', short: 'Resum', icon: '☀', render: renderDashboardView },
  { id: 'radar', label: 'Radar de Tendències', short: 'Radar', icon: '◎', render: renderRadarView },
  { id: 'idees', label: 'Laboratori d\'Idees', short: 'Idees', icon: '✦', render: renderIdeesView },
  { id: 'estudi', label: 'Estudi de Creació', short: 'Estudi', icon: '✎', render: renderEstudiView },
  { id: 'calendari', label: 'Calendari Editorial', short: 'Calendari', icon: '▦', render: renderCalendariView },
  { id: 'analitica', label: 'Analítica i Guanyadors', short: 'Analítica', icon: '▲', render: renderAnaliticaView },
  { id: 'cervell', label: 'Cervell Estratègic', short: 'Cervell', icon: '◈', render: renderCervellView },
  { id: 'manual', label: 'Manual d\'ús', short: 'Manual', icon: '▤', render: renderManualView },
  { id: 'config', label: 'Configuració', short: 'Config', icon: '⚙', render: renderConfigView }
];

function renderNavigation() {
  const pendingCount = store.data.idees.filter(
    (i) => i.Estat === 'Proposta' || i.Estat === 'Pendent d\'aprovació final'
  ).length;

  const desktopNav = document.getElementById('desktop-nav');
  desktopNav.innerHTML = ROUTES.map((r) => `
    <button type="button" class="nav-btn ${store.activeRoute === r.id ? 'active' : ''}" data-route="${r.id}">
      <span aria-hidden="true">${r.icon}</span>
      <span>${r.label}</span>
      ${r.id === 'idees' && pendingCount > 0 ? `<span class="nav-count" title="Pendents d'aprovació">${pendingCount}</span>` : ''}
    </button>
  `).join('');

  const mobileNav = document.getElementById('mobile-nav');
  mobileNav.innerHTML = ROUTES.filter((r) => r.id !== 'config' && r.id !== 'manual').map((r) => `
    <button type="button" class="mob-nav-btn ${store.activeRoute === r.id ? 'active' : ''}" data-route="${r.id}">
      <span class="mob-nav-icon" aria-hidden="true">${r.icon}</span>
      <span>${r.short}</span>
    </button>
  `).join('');

  document.querySelectorAll('[data-route]').forEach((btn) => {
    btn.onclick = () => {
      store.setRoute(btn.dataset.route);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };
  });
}

function renderSyncIndicator() {
  const chip = document.getElementById('desktop-sync-chip');
  const mobileLabel = document.getElementById('mobile-sync-label');

  let dotCls = 'local';
  let label = 'Mode local';

  if (store.syncState === 'syncing') {
    dotCls = 'syncing';
    label = 'Sincronitzant...';
  } else if (store.syncState === 'synced') {
    dotCls = 'synced';
    label = 'Google Sheets OK';
  } else if (store.syncState === 'error') {
    dotCls = 'error';
    label = 'Error de sincronització';
  } else if (isSheetsConfigured(store.settings)) {
    dotCls = 'synced';
    label = 'Sheets connectat';
  }

  if (chip) {
    chip.querySelector('span').innerHTML = `<i class="sync-dot ${dotCls}"></i>${label}`;
  }
  if (mobileLabel) {
    mobileLabel.textContent = label;
  }
}

function renderApp() {
  renderNavigation();
  renderSyncIndicator();

  const main = document.getElementById('app-main');
  const route = ROUTES.find((r) => r.id === store.activeRoute) || ROUTES[0];
  route.render(main, store);
}

async function handleManualSync() {
  if (!isSheetsConfigured(store.settings)) {
    showToast('Connecta primer la URL de Google Apps Script a Configuració.', 'warn');
    store.setRoute('config');
    return;
  }
  try {
    await store.syncFromSheets();
    showToast('Sincronitzat amb Google Sheets!', 'success');
  } catch (err) {
    showToast(err.message, 'error', 5000);
  }
}

function registerServiceWorker() {
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
}

function init() {
  store.subscribe(renderApp);

  document.getElementById('desktop-sync-btn')?.addEventListener('click', handleManualSync);
  document.getElementById('mobile-sync-btn')?.addEventListener('click', handleManualSync);

  renderApp();
  registerServiceWorker();

  // Sincronització inicial silenciosa si Google Sheets està configurat
  if (isSheetsConfigured(store.settings)) {
    store.syncFromSheets().catch(() => {});
  }
}

document.addEventListener('DOMContentLoaded', init);
