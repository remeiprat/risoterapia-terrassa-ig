/**
 * Utilitats d'interfície: escapat HTML segur, toasts, modals de confirmació,
 * còpia al porta-retalls i formatatge en català.
 */

import { STATE_META } from '../config.js';

export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function formatNumber(n) {
  const num = Number(n);
  if (!Number.isFinite(num)) return '0';
  return new Intl.NumberFormat('ca-ES').format(Math.round(num));
}

export function formatDecimal(n, digits = 1) {
  const num = Number(n);
  if (!Number.isFinite(num)) return '0';
  return new Intl.NumberFormat('ca-ES', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits
  }).format(num);
}

export function formatDateCatalan(isoDate) {
  if (!isoDate) return 'Sense data';
  const parts = String(isoDate).split('-');
  if (parts.length !== 3) return isoDate;
  const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  if (Number.isNaN(d.getTime())) return isoDate;
  return new Intl.DateTimeFormat('ca-ES', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  }).format(d);
}

export function renderStateBadge(estat) {
  const meta = STATE_META[estat] || { badge: 'badge-proposal', short: estat || 'Proposta' };
  return `<span class="badge ${meta.badge}">${escapeHtml(estat || 'Proposta')}</span>`;
}

export function renderFormatBadge(format) {
  const cls = `format-${String(format || 'post').toLowerCase()}`;
  return `<span class="format-pill ${cls}">${escapeHtml(format || 'Post')}</span>`;
}

export function showToast(message, type = 'info', duration = 3800) {
  const container = document.getElementById('toast-container');
  if (!container) return;

  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.setAttribute('role', 'status');
  toast.textContent = message;
  container.appendChild(toast);

  requestAnimationFrame(() => toast.classList.add('toast-visible'));

  setTimeout(() => {
    toast.classList.remove('toast-visible');
    setTimeout(() => toast.remove(), 260);
  }, duration);
}

export async function copyToClipboard(text, successMsg = 'Copiat al porta-retalls!') {
  try {
    await navigator.clipboard.writeText(text);
    showToast(successMsg, 'success');
    return true;
  } catch (_) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
      showToast(successMsg, 'success');
      return true;
    } catch (err) {
      showToast('No s\'ha pogut copiar automàticament.', 'error');
      return false;
    } finally {
      ta.remove();
    }
  }
}

/**
 * Modal de confirmació explícita (garanteix Human-in-the-Loop)
 */
export function showConfirmModal({
  title,
  message,
  confirmLabel = 'Confirmar',
  cancelLabel = 'Cancel·lar',
  danger = false
}) {
  return new Promise((resolve) => {
    const root = document.getElementById('modal-root');
    if (!root) {
      resolve(window.confirm(`${title}\n\n${message}`));
      return;
    }

    root.innerHTML = `
      <div class="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="modal-title">
        <div class="modal-card">
          <h3 id="modal-title">${escapeHtml(title)}</h3>
          <p class="modal-message">${escapeHtml(message)}</p>
          <div class="modal-actions">
            <button type="button" class="btn btn-secondary" data-modal-cancel>${escapeHtml(cancelLabel)}</button>
            <button type="button" class="btn ${danger ? 'btn-danger' : 'btn-primary'}" data-modal-confirm>${escapeHtml(confirmLabel)}</button>
          </div>
        </div>
      </div>
    `;

    const close = (result) => {
      root.innerHTML = '';
      resolve(result);
    };

    root.querySelector('[data-modal-cancel]').addEventListener('click', () => close(false));
    root.querySelector('[data-modal-confirm]').addEventListener('click', () => close(true));
    root.querySelector('.modal-backdrop').addEventListener('click', (e) => {
      if (e.target.classList.contains('modal-backdrop')) close(false);
    });
  });
}

export function setButtonLoading(btn, isLoading, loadingText = 'Processant...') {
  if (!btn) return;
  if (isLoading) {
    btn.dataset.originalText = btn.innerHTML;
    btn.disabled = true;
    btn.innerHTML = `<span class="spinner" aria-hidden="true"></span> ${escapeHtml(loadingText)}`;
  } else {
    btn.disabled = false;
    if (btn.dataset.originalText) {
      btn.innerHTML = btn.dataset.originalText;
      delete btn.dataset.originalText;
    }
  }
}
