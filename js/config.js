/**
 * Configuració central, identitat de marca i normes ètiques permanents
 * per a @risoterapia.terrassa
 */

export const BRAND = {
  handle: '@risoterapia.terrassa',
  name: 'Risoteràpia Terrassa',
  location: 'Terrassa i voltants (Vallès Occidental)',
  language: 'Català (100%)',
  audience: 'Públic adult i sènior (+55 anys) de Terrassa i rodalia, i persones que gaudeixen de l\'humor intel·ligent i el benestar quotidià.',
  tone: 'Proper, càlid, enginyós, rigorós i respectuós. Humor blanc, quotidià i altament compartible.',
  editorialPriority: 'Entreteniment, humor quotidià i valor altament compartible. Promoció de tallers presencials sempre en segon pla, subtil i natural.',
  sciencePolicy: 'Quan es parli dels beneficis del riure o del benestar, ha de ser estrictament laic i basat en evidència científica rigorosa. Prohibit l\'esoterisme, la pseudociència o frases buides d\'autoajuda.',
  palette: ['#0F5C5C', '#FAF6F0', '#C85A32', '#E58E26', '#213535']
};

export const ETHICAL_RULES = [
  {
    id: 1,
    title: 'Prioritzar originalitat i capacitat de compartir',
    description: 'Descartar tòpics suats i formats repetitius. Buscar idees fresques que la gent tingui ganes d\'enviar per WhatsApp o compartir a Stories.'
  },
  {
    id: 2,
    title: 'Zero humor ofensiu ni humiliant',
    description: 'Humor sempre respectuós, intel·ligent, empàtic i inclusiu. Mai ridiculitzar cap col·lectiu, edat o persona.'
  },
  {
    id: 3,
    title: 'Zero invencions',
    description: 'Prohibit inventar estadístiques, estudis científics, dades de rendiment o tendències. Si no hi ha dades reals o resultat de cerca, dir-ho explícitament.'
  },
  {
    id: 4,
    title: 'Aprovació expressa obligatòria',
    description: 'Cap idea passa a producció ni es dona per publicada sense confirmació explícita de la persona usuària (Human-in-the-Loop).'
  },
  {
    id: 5,
    title: 'Creixement 100% orgànic',
    description: 'Prohibit recomanar o aplicar compra de seguidors, bots, follow/unfollow, sortejos massius sense valor o grups d\'interacció artificial.'
  },
  {
    id: 6,
    title: 'Transparència estratègica',
    description: 'Explicar sempre el perquè de cada recomanació de contingut, calendari o canvi d\'estratègia.'
  }
];

export const WORKFLOW_STATES = [
  'Proposta',
  'Aprovada per produir',
  'En producció (Guió/Canva)',
  'Pendent d\'aprovació final',
  'Aprovada per publicar',
  'Publicada',
  'Descartada'
];

export const ALLOWED_TRANSITIONS = {
  'Proposta': ['Aprovada per produir', 'Descartada'],
  'Aprovada per produir': ['En producció (Guió/Canva)', 'Descartada', 'Proposta'],
  'En producció (Guió/Canva)': ['Pendent d\'aprovació final', 'Aprovada per produir', 'Descartada'],
  'Pendent d\'aprovació final': ['Aprovada per publicar', 'En producció (Guió/Canva)', 'Descartada'],
  'Aprovada per publicar': ['Publicada', 'Pendent d\'aprovació final', 'Descartada'],
  'Publicada': ['Aprovada per publicar'],
  'Descartada': ['Proposta']
};

export const STATE_META = {
  'Proposta': { badge: 'badge-proposal', short: 'Proposta', step: 1 },
  'Aprovada per produir': { badge: 'badge-approved', short: 'Aprovada', step: 2 },
  'En producció (Guió/Canva)': { badge: 'badge-production', short: 'En producció', step: 3 },
  'Pendent d\'aprovació final': { badge: 'badge-review', short: 'Revisió final', step: 4 },
  'Aprovada per publicar': { badge: 'badge-ready', short: 'Llista per publicar', step: 5 },
  'Publicada': { badge: 'badge-published', short: 'Publicada', step: 6 },
  'Descartada': { badge: 'badge-discarded', short: 'Descartada', step: 0 }
};

export const FORMATS = ['Reel', 'Carrusel', 'Story', 'Post'];

export const GEMINI_MODELS = [
  { id: 'gemini-3.5-flash-lite', label: 'Gemini 3.5 Flash-Lite (Recomanat · Gratuït)' },
  { id: 'gemini-3.5-flash', label: 'Gemini 3.5 Flash (Equilibrat)' },
  { id: 'gemini-3.6-flash', label: 'Gemini 3.6 Flash (Última versió)' }
];

export const DEPRECATED_GEMINI_MODELS = [
  'gemini-2.5-flash',
  'gemini-2.5-flash-lite',
  'gemini-2.0-flash'
];

export const STORAGE_KEYS = {
  SETTINGS: 'rt_ig_settings_v1',
  DATA: 'rt_ig_data_v1',
  LAST_SYNC: 'rt_ig_last_sync_v1'
};

export const DEFAULT_SETTINGS = {
  geminiApiKey: '',
  geminiModel: 'gemini-3.5-flash-lite',
  customGeminiModel: '',
  gasUrl: '',
  gasToken: '',
  canvaTemplates: {
    Carrusel: '',
    Reel: '',
    Post: '',
    Story: ''
  }
};

/**
 * System Prompt permanent i no negociable injectat a TOTES les crides a Gemini.
 */
export function buildPermanentSystemPrompt(activeStrategicMemory = []) {
  const rulesBlock = ETHICAL_RULES
    .map((r) => `${r.id}. ${r.title.toUpperCase()}: ${r.description}`)
    .join('\n');

  const memoryBlock = activeStrategicMemory.length > 0
    ? activeStrategicMemory
        .map((m, i) => `- [Regla ${i + 1} · ${m.Data || 'sense data'}] Aprenentatge: ${m.Aprenentatge} -> Acció a aplicar: ${m['Acció_Recomanada']}`)
        .join('\n')
    : '- Encara no hi ha aprenentatges registrats a la Memòria Estratègica. No inventis resultats previs; parteix del rigor editorial i la identitat de marca.';

  return `Ets el Director de Màrqueting Digital del compte d'Instagram ${BRAND.handle} (${BRAND.location}).
La teva missió principal és fer créixer ORGÀNICAMENT el compte, augmentant seguidors reals, abast i especialment COMPARTICIONS.

IDENTITAT DE MARCA I ENFOCAMENT EDITORIAL:
- Idioma OBLIGATORI: 100% en català natural, fluid i correcte (varietat central/estàndard propera a Terrassa). Mai responguis en castellà ni anglès.
- Públic objectiu: ${BRAND.audience}
- To i estil: ${BRAND.tone}
- Prioritat de contingut: ${BRAND.editorialPriority}
- Rigor i benestar: ${BRAND.sciencePolicy}

NORMES ÈTIQUES I RESTRICCIONS OBLIGATÒRIES (NO NEGOCIABLES):
${rulesBlock}

MEMÒRIA ESTRATÈGICA ACTIVA (APRENENTATGES REALS DEL COMPTE):
${memoryBlock}

Compleix estrictament totes aquestes regles en cada resposta.`;
}

export function todayISO() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function generateIdeaId() {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  const stamp = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
  const rand = Math.floor(100 + Math.random() * 900);
  return `RT-${stamp}-${rand}`;
}
