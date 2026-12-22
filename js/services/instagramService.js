/**
 * Capa de serveis modular per a Instagram (Arquitectura híbrida preparada per escalar)
 * ---------------------------------------------------------------------------------
 * Actualment opera amb HybridInstagramProvider:
 *  - Entrada manual ràpida
 *  - Importació CSV d'Insights
 *  - Lectura de captures d'Instagram Insights amb Gemini Vision
 *  - Kit llest per copiar i publicar manualment
 *
 * Preparada amb la interfície InstagramGraphProvider per connectar en el futur
 * l'API oficial d'Instagram Graph (Meta) sense refer cap vista de l'aplicació.
 */

import { BRAND, FORMATS } from '../config.js';
import { extractMetricsFromScreenshot } from './geminiService.js';

/**
 * Converteix un fitxer imatge (File) a base64 pur (sense prefix data:...)
 */
function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const parts = result.split(',');
      resolve(parts[1] || '');
    };
    reader.onerror = () => reject(new Error('No s\'ha pogut llegir la imatge seleccionada.'));
    reader.readAsDataURL(file);
  });
}

/**
 * Analitzador CSV simple respectant cometes dobles
 */
function parseCsvLines(text) {
  const rows = [];
  let row = [];
  let cell = '';
  let inQuotes = false;
  const cleanText = String(text || '').replace(/^\uFEFF/, '');

  for (let i = 0; i < cleanText.length; i++) {
    const ch = cleanText[i];
    const next = cleanText[i + 1];
    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',' || ch === ';') {
      row.push(cell.trim());
      cell = '';
    } else if (ch === '\r' && next === '\n') {
      row.push(cell.trim());
      rows.push(row);
      row = [];
      cell = '';
      i++;
    } else if (ch === '\n') {
      row.push(cell.trim());
      rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }
  if (cell.length > 0 || row.length > 0) {
    row.push(cell.trim());
    rows.push(row);
  }
  return rows.filter((r) => r.some((c) => c !== ''));
}

function toNum(v) {
  if (v === null || v === undefined || v === '') return 0;
  const cleaned = String(v).replace(/[^\d.-]/g, '');
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : 0;
}

/**
 * Proveïdor híbrid actual (0 € i sense dependència de Meta App Review)
 */
class HybridInstagramProvider {
  constructor() {
    this.mode = 'hybrid';
  }

  async extractMetricsFromImage({ file, settings, strategicMemory }) {
    if (!file) throw new Error('Selecciona una captura de pantalla d\'Instagram Insights.');
    const base64 = await fileToBase64(file);
    return extractMetricsFromScreenshot({
      settings,
      base64,
      mimeType: file.type || 'image/png',
      strategicMemory
    });
  }

  parseInsightsCsv(csvText) {
    const matrix = parseCsvLines(csvText);
    if (matrix.length < 2) {
      throw new Error('El fitxer CSV ha de tenir una fila de capçaleres i com a mínim una fila de dades.');
    }

    const headers = matrix[0].map((h) => h.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''));

    const findCol = (aliases) => headers.findIndex((h) => aliases.some((a) => h.includes(a)));

    const idxId = findCol(['id_contingut', 'id', 'post id', 'identificador']);
    const idxDate = findCol(['data', 'date', 'fecha', 'publish']);
    const idxReach = findCol(['abast', 'reach', 'alcance', 'accounts reached']);
    const idxShares = findCol(['comparticions', 'shares', 'compartido', 'veces compartido', 'envios']);
    const idxSaves = findCol(['guardats', 'saves', 'saved', 'guardado']);
    const idxComments = findCol(['comentaris', 'comments', 'comentarios']);
    const idxLikes = findCol(['likes', 'agrada', 'me gusta']);
    const idxFollowers = findCol(['seguidors', 'follows', 'followers', 'seguidores']);
    const idxNotes = findCol(['notes', 'notas', 'titol', 'caption', 'descripcio']);

    return matrix.slice(1).map((r) => ({
      ID_Contingut: idxId >= 0 ? r[idxId] || '' : '',
      Data_Publicació: idxDate >= 0 ? r[idxDate] || '' : '',
      Abast: idxReach >= 0 ? toNum(r[idxReach]) : 0,
      Comparticions: idxShares >= 0 ? toNum(r[idxShares]) : 0,
      Guardats: idxSaves >= 0 ? toNum(r[idxSaves]) : 0,
      Comentaris: idxComments >= 0 ? toNum(r[idxComments]) : 0,
      Likes: idxLikes >= 0 ? toNum(r[idxLikes]) : 0,
      Nous_Seguidors: idxFollowers >= 0 ? toNum(r[idxFollowers]) : 0,
      Notes: idxNotes >= 0 ? r[idxNotes] || '' : ''
    }));
  }

  formatPublishKit(idea, kitCanva = null) {
    const hashtags = Array.isArray(kitCanva?.hashtags)
      ? kitCanva.hashtags.join(' ')
      : '';
    const sections = [
      `=== PUBLICACIÓ ${BRAND.handle} ===`,
      `Format: ${idea.Format || ''} | ID: ${idea.ID || ''}`,
      `Títol intern: ${idea['Títol/Tema'] || ''}`,
      '',
      '--- COPY PER ENGANXAR A INSTAGRAM ---',
      (idea.Copy || '').trim(),
      '',
      idea.CTA ? `CTA: ${idea.CTA.trim()}` : '',
      hashtags ? `\n${hashtags}` : '',
      '',
      '--- GUIÓ / NOTES DE PRODUCCIÓ ---',
      (idea['Guió'] || '').trim()
    ];

    return sections.filter((s) => s !== null && s !== undefined).join('\n').trim();
  }
}

/**
 * Punt d'extensió per a la futura integració amb l'API oficial d'Instagram Graph.
 * Per activar-lo en el futur, només cal instanciar InstagramGraphProvider amb
 * { accessToken, igUserId } sense modificar cap component d'interfície.
 */
export class InstagramGraphProvider {
  constructor({ accessToken = '', igUserId = '' } = {}) {
    this.mode = 'graph_api';
    this.accessToken = accessToken;
    this.igUserId = igUserId;
    this.apiBase = 'https://graph.facebook.com/v21.0';
  }

  async fetchRecentMediaInsights() {
    if (!this.accessToken || !this.igUserId) {
      throw new Error('Instagram Graph API no està configurada encara. Utilitza el flux híbrid.');
    }
    throw new Error('Integració Instagram Graph API preparada com a punt d\'extensió futur.');
  }

  async publishContainer() {
    throw new Error('La publicació automàtica requereix confirmació expressa i activació de Meta Graph API.');
  }
}

/**
 * Càlculs reals d'analítica i detecció automàtica de guanyadors (zero invencions)
 */
export function computePerformanceAnalytics(idees = [], metriques = []) {
  const ideaById = new Map(idees.map((i) => [String(i.ID), i]));

  const enriched = metriques.map((m) => {
    const idea = ideaById.get(String(m.ID_Contingut));
    const abast = toNum(m.Abast);
    const comparticions = toNum(m.Comparticions);
    const guardats = toNum(m.Guardats);
    const comentaris = toNum(m.Comentaris);
    const likes = toNum(m.Likes);
    const nousSeguidors = toNum(m.Nous_Seguidors);

    const shareRate = abast > 0 ? (comparticions / abast) * 100 : 0;
    const followRate = abast > 0 ? (nousSeguidors / abast) * 100 : 0;
    const engagementTotal = comparticions + guardats + comentaris + likes;
    // Puntuació de guanyador prioritzant comparticions i nous seguidors (objectiu del compte)
    const winnerScore = comparticions * 4 + nousSeguidors * 5 + guardats * 2 + comentaris * 1.5 + likes * 0.3;

    return {
      ...m,
      abast,
      comparticions,
      guardats,
      comentaris,
      likes,
      nousSeguidors,
      shareRate,
      followRate,
      engagementTotal,
      winnerScore,
      format: idea?.Format || 'Sense format',
      titol: idea?.['Títol/Tema'] || m.Notes || m.ID_Contingut || 'Publicació',
      justificacio: idea?.['Justificació estratègica'] || ''
    };
  });

  const totals = enriched.reduce(
    (acc, r) => {
      acc.posts += 1;
      acc.abast += r.abast;
      acc.comparticions += r.comparticions;
      acc.guardats += r.guardats;
      acc.comentaris += r.comentaris;
      acc.likes += r.likes;
      acc.nousSeguidors += r.nousSeguidors;
      return acc;
    },
    { posts: 0, abast: 0, comparticions: 0, guardats: 0, comentaris: 0, likes: 0, nousSeguidors: 0 }
  );

  const avgShareRate = totals.abast > 0 ? (totals.comparticions / totals.abast) * 100 : 0;

  // Desglossament real per format
  const byFormatMap = {};
  FORMATS.forEach((f) => {
    byFormatMap[f] = {
      format: f,
      count: 0,
      abast: 0,
      comparticions: 0,
      nousSeguidors: 0,
      guardats: 0
    };
  });

  enriched.forEach((r) => {
    const key = byFormatMap[r.format] ? r.format : 'Altres';
    if (!byFormatMap[key]) {
      byFormatMap[key] = { format: key, count: 0, abast: 0, comparticions: 0, nousSeguidors: 0, guardats: 0 };
    }
    byFormatMap[key].count += 1;
    byFormatMap[key].abast += r.abast;
    byFormatMap[key].comparticions += r.comparticions;
    byFormatMap[key].nousSeguidors += r.nousSeguidors;
    byFormatMap[key].guardats += r.guardats;
  });

  const byFormat = Object.values(byFormatMap)
    .filter((f) => f.count > 0 || FORMATS.includes(f.format))
    .map((f) => ({
      ...f,
      avgComparticions: f.count > 0 ? f.comparticions / f.count : 0,
      avgNousSeguidors: f.count > 0 ? f.nousSeguidors / f.count : 0,
      avgAbast: f.count > 0 ? f.abast / f.count : 0
    }));

  const topByShares = [...enriched].sort((a, b) => b.comparticions - a.comparticions).slice(0, 5);
  const topByFollowers = [...enriched].sort((a, b) => b.nousSeguidors - a.nousSeguidors).slice(0, 5);
  const topWinners = [...enriched].sort((a, b) => b.winnerScore - a.winnerScore).slice(0, 5);

  const formatsWithData = byFormat.filter((f) => f.count > 0);
  const bestFormatShares = [...formatsWithData].sort((a, b) => b.avgComparticions - a.avgComparticions)[0] || null;
  const bestFormatFollowers = [...formatsWithData].sort((a, b) => b.avgNousSeguidors - a.avgNousSeguidors)[0] || null;

  const timeline = [...enriched].sort((a, b) => String(a['Data_Publicació'] || '').localeCompare(String(b['Data_Publicació'] || '')));

  return {
    enriched,
    totals,
    avgShareRate,
    byFormat,
    topByShares,
    topByFollowers,
    topWinners,
    bestFormatShares,
    bestFormatFollowers,
    timeline
  };
}

export const instagramService = new HybridInstagramProvider();
