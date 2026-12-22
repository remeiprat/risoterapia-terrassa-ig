/**
 * Servei semiautomàtic per a Canva (Briefing visual + exportació CSV per a Canva Bulk Create)
 */

import { BRAND } from '../config.js';

/**
 * Deserialitza el camp Kit_Canva que pot venir com a string JSON des de Google Sheets o com a objecte.
 */
export function parseCanvaKit(raw) {
  if (!raw) return null;
  if (typeof raw === 'object') return raw;
  try {
    return JSON.parse(String(raw));
  } catch (_) {
    return {
      tipusPlantilla: '',
      paletaColors: BRAND.palette,
      tipografiaSuggerida: '',
      notesDisseny: String(raw),
      diapositives: []
    };
  }
}

export function serializeCanvaKit(kit) {
  if (!kit) return '';
  if (typeof kit === 'string') return kit;
  return JSON.stringify(kit);
}

function escapeCsvCell(value) {
  const str = String(value ?? '').replace(/\r?\n/g, ' ');
  if (/[",;\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Genera el fitxer CSV compatible amb "Creació en bloc" (Bulk Create) de Canva.
 * Inclou BOM UTF-8 (\uFEFF) perquè els accents catalans es llegeixin perfectament a Canva i Excel.
 */
export function buildCanvaBulkCsv(idea, kitRaw) {
  const kit = parseCanvaKit(kitRaw);
  const slides = Array.isArray(kit?.diapositives) && kit.diapositives.length > 0
    ? kit.diapositives
    : [
        {
          numero: 1,
          titol: idea['Títol/Tema'] || '',
          subtitol: idea.Format || '',
          cos: (idea.Copy || '').slice(0, 180),
          elementVisual: 'Imatge càlida i neta coherent amb @risoterapia.terrassa',
          ctaPeu: idea.CTA || BRAND.handle
        }
      ];

  const paleta = Array.isArray(kit?.paletaColors) ? kit.paletaColors.join(' | ') : BRAND.palette.join(' | ');

  const headers = [
    'Diapositiva',
    'Titol',
    'Subtitol',
    'Cos',
    'Element_Visual',
    'CTA',
    'Peu_Marca',
    'Paleta_Colors'
  ];

  const rows = slides.map((s, idx) => [
    s.numero || idx + 1,
    s.titol || '',
    s.subtitol || '',
    s.cos || '',
    s.elementVisual || '',
    s.ctaPeu || (idx === slides.length - 1 ? (idea.CTA || 'Comparteix-ho!') : 'Llisca ->'),
    BRAND.handle,
    paleta
  ]);

  const csvLines = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((r) => r.map(escapeCsvCell).join(','))
  ];

  return '\uFEFF' + csvLines.join('\r\n');
}

export function downloadCanvaBulkCsv(idea, kitRaw) {
  const csv = buildCanvaBulkCsv(idea, kitRaw);
  const safeSlug = String(idea['Títol/Tema'] || idea.ID || 'peca')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 42);

  const filename = `canva-bulk-${idea.Format || 'peca'}-${safeSlug || 'risoterapia'}.csv`.toLowerCase();
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return filename;
}

export function getCanvaTemplateUrl(format, settings, ideaSpecificUrl = '') {
  if (ideaSpecificUrl && ideaSpecificUrl.trim()) {
    return ideaSpecificUrl.trim();
  }
  const templates = settings?.canvaTemplates || {};
  return (templates[format] || '').trim();
}
