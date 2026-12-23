/**
 * Servei d'IA amb Gemini API (Google AI Studio · capa gratuïta)
 * Inclou:
 *  - System Prompt permanent amb les 6 normes ètiques + Memòria Estratègica activa
 *  - Google Search Grounding per a investigació real de tendències
 *  - Visió multimodal per llegir captures d'Instagram Insights
 */

import { BRAND, DEPRECATED_GEMINI_MODELS, buildPermanentSystemPrompt, todayISO } from '../config.js';

const API_BASE = 'https://generativelanguage.googleapis.com/v1beta/models';

function getActiveModel(settings) {
  const custom = (settings.customGeminiModel || '').trim();
  if (custom) return custom;
  const chosen = (settings.geminiModel || '').trim();
  if (!chosen || DEPRECATED_GEMINI_MODELS.includes(chosen)) {
    return 'gemini-3.5-flash-lite';
  }
  return chosen;
}

function assertApiKey(settings) {
  const key = (settings.geminiApiKey || '').trim();
  if (!key) {
    throw new Error(
      'Falta la Gemini API Key. Ves a Configuració per introduir la teva clau gratuïta de Google AI Studio.'
    );
  }
  return key;
}

/**
 * Extreu JSON robustament fins i tot si el model hi posa blocs ```json ... ```
 */
function parseJsonSafely(text) {
  const cleaned = String(text || '').trim();
  try {
    return JSON.parse(cleaned);
  } catch (_) {
    const fenced = cleaned.match(/```(?:json)?\s*([\s\S]*?)```/i);
    if (fenced && fenced[1]) {
      try {
        return JSON.parse(fenced[1].trim());
      } catch (_) {}
    }
    const firstBrace = cleaned.indexOf('{');
    const lastBrace = cleaned.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      try {
        return JSON.parse(cleaned.slice(firstBrace, lastBrace + 1));
      } catch (_) {}
    }
    const firstBracket = cleaned.indexOf('[');
    const lastBracket = cleaned.lastIndexOf(']');
    if (firstBracket !== -1 && lastBracket > firstBracket) {
      try {
        return JSON.parse(cleaned.slice(firstBracket, lastBracket + 1));
      } catch (_) {}
    }
    throw new Error('No s\'ha pogut interpretar la resposta estructurada de Gemini. Torna-ho a provar.');
  }
}

/**
 * Crida genèrica a l'API REST de Gemini
 */
export async function callGemini({
  settings,
  prompt,
  strategicMemory = [],
  useSearchGrounding = false,
  jsonMode = false,
  imageBase64 = null,
  imageMimeType = null,
  temperature = 0.7
}) {
  const apiKey = assertApiKey(settings);
  const model = getActiveModel(settings);
  const url = `${API_BASE}/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const parts = [];
  if (imageBase64 && imageMimeType) {
    parts.push({
      inline_data: {
        mime_type: imageMimeType,
        data: imageBase64
      }
    });
  }
  parts.push({ text: prompt });

  const body = {
    system_instruction: {
      parts: [{ text: buildPermanentSystemPrompt(strategicMemory) }]
    },
    contents: [
      {
        role: 'user',
        parts
      }
    ],
    generationConfig: {
      temperature
    }
  };

  if (useSearchGrounding) {
    body.tools = [{ google_search: {} }];
  } else if (jsonMode) {
    body.generationConfig.responseMimeType = 'application/json';
  }

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });

  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    const apiMsg = payload?.error?.message || `Error HTTP ${res.status}`;
    const isQuota = res.status === 429 || /quota|billing|resource_exhausted/i.test(apiMsg);
    if (useSearchGrounding && isQuota) {
      const err = new Error(
        'Google Search Grounding no està inclòs a la capa gratuïta de Google AI Studio (requereix facturació activa). La resta de mòduls (Laboratori d\'Idees, Estudi, Calendari, Visió i Cervell) continuen funcionant 100% gratis! Mentrestant, pots afegir tendències reals manualment des d\'aquesta mateixa pantalla.'
      );
      err.code = 'GROUNDING_QUOTA';
      throw err;
    }
    throw new Error(`Gemini API: ${apiMsg}`);
  }

  const candidate = payload?.candidates?.[0];
  const text = (candidate?.content?.parts || [])
    .map((p) => p.text || '')
    .join('\n')
    .trim();

  if (!text) {
    throw new Error('Gemini no ha retornat contingut. Revisa la clau o prova un altre model a Configuració.');
  }

  const groundingMeta = candidate?.groundingMetadata || null;
  const groundingChunks = (groundingMeta?.groundingChunks || [])
    .filter((c) => c?.web?.uri)
    .map((c) => ({
      title: c.web.title || c.web.uri,
      url: c.web.uri
    }));

  const searchQueries = groundingMeta?.webSearchQueries || [];

  return {
    text,
    model,
    groundingChunks,
    searchQueries,
    grounded: groundingChunks.length > 0
  };
}

/**
 * Prova ràpida de connexió amb Gemini API
 */
export async function testGeminiConnection(settings) {
  const res = await callGemini({
    settings,
    prompt: 'Respon únicament amb la frase exacta: "Connexió activa amb Gemini per a @risoterapia.terrassa."',
    temperature: 0.1
  });
  return { ok: true, model: res.model, message: res.text };
}

/**
 * MÒDUL 1: Radar de Tendències amb Google Search Grounding real
 */
export async function researchTrends({ settings, focusTopic = '', strategicMemory = [] }) {
  const topicText = focusTopic.trim()
    ? `Tema o focus específic sol·licitat per la persona usuària: "${focusTopic.trim()}".`
    : 'Investiga tendències actuals d\'Instagram (Reels, carrusels, dinàmiques d\'humor blanc quotidià, comunitat sènior +55 i benestar basat en evidència).';

  const prompt = `Fes una cerca real a Google Search ara mateix (data actual: ${todayISO()}) per detectar tendències i formats d'Instagram que estiguin funcionant actualment.
${topicText}

REGLA CRÍTICA DE ZERO INVENCIONS:
- Només informa de tendències, formats o exemples que surtin realment als resultats de cerca.
- Si sobre algun punt no trobes resultats recents o fiables, indica-ho explícitament en lloc d'inventar-ho.
- Mai inventis URLs ni estadístiques.

Retorna EXCLUSIVAMENT un objecte JSON vàlid (sense text fora del JSON) amb aquesta estructura:
{
  "resumInvestigacio": "Resum breu en català del que s'ha trobat realment avui (o avís si els resultats són limitats)",
  "tendencies": [
    {
      "tendencia": "Nom clar de la tendència o format real detectat",
      "formatRecomanat": "Reel | Carrusel | Story | Post",
      "encaix": "Alt | Mitjà | Baix (descartar)",
      "fontDescripcio": "Nom del mitjà, creador o font real detectada a la cerca",
      "fontUrl": "URL exacta trobada a la cerca o cadena buida si no n'hi ha",
      "perQueEncaixa": "Explicació transparent de per què encaixa (o NO encaixa) amb @risoterapia.terrassa i públic +55",
      "aplicacioRisoterapia": "Com adaptar-ho de manera original, blanca i compartible a Terrassa sense copiar clixés"
    }
  ]
}
Inclou entre 4 i 6 tendències ben diferenciades (inclou-ne almenys 1 que expliquis per què NO encaixa o cal descartar per rigor editorial).`;

  const res = await callGemini({
    settings,
    prompt,
    strategicMemory,
    useSearchGrounding: true,
    temperature: 0.4
  });

  const parsed = parseJsonSafely(res.text);
  return {
    resumInvestigacio: parsed.resumInvestigacio || '',
    tendencies: Array.isArray(parsed.tendencies) ? parsed.tendencies : [],
    groundingChunks: res.groundingChunks,
    searchQueries: res.searchQueries,
    grounded: res.grounded,
    model: res.model
  };
}

/**
 * MÒDUL 2: Laboratori d'Idees Originals (consultant històric i Memòria Estratègica)
 */
export async function generateOriginalIdeas({
  settings,
  count = 4,
  formatPreference = 'Variat',
  themeHint = '',
  existingIdeas = [],
  strategicMemory = [],
  recentTrends = []
}) {
  const historySummary = existingIdeas.length > 0
    ? existingIdeas
        .slice(-30)
        .map((it) => `- [${it.Format || '?'}] ${it['Títol/Tema']} (Estat: ${it.Estat || '?'})`)
        .join('\n')
    : '(Encara no hi ha històric d\'idees guardades)';

  const trendsSummary = recentTrends.length > 0
    ? recentTrends
        .slice(-8)
        .map((t) => `- ${t['Tendència']}: ${t['Aplicació_Risoterapia']}`)
        .join('\n')
    : '(Cap tendència desada recentment)';

  const prompt = `Genera ${count} propostes d'idees ORIGINALS per a ${BRAND.handle}.
Preferència de format: ${formatPreference}.
${themeHint.trim() ? `Temàtica o inspiració sol·licitada: "${themeHint.trim()}".` : 'Combina humor blanc quotidià (situacions reals que fan somriure i compartir per WhatsApp), observacions properes de Terrassa i alguna píndola divulgativa científica i laica sobre els beneficis del riure.'}

HISTÒRIC D'IDEES JA EXISTENTS (PROHIBIT REPETIR TEMES O FÓRMULES SIMILARS):
${historySummary}

TENDÈNCIES REALS DESADES RECENTMENT (pots inspirar-te si té sentit):
${trendsSummary}

REQUISITS OBLIGATORIS:
- Cada idea ha de ser fresca, evitar tòpics gastats i maximitzar el potencial de COMPARTICIÓ.
- La promoció dels tallers presencials ha de ser nul·la o molt subtil (màxim 1 idea amb menció natural al final).
- Cada idea ha d'incloure obligatòriament el camp "justificacioEstrategica" ("Per què recomano aquest contingut") explicant originalitat, potencial de compartició i coherència amb la Memòria Estratègica.
- Totes les idees es crearan en estat "Proposta" pendents d'aprovació humana.

Retorna EXCLUSIVAMENT JSON vàlid amb aquesta estructura:
{
  "idees": [
    {
      "format": "Reel | Carrusel | Story | Post",
      "titol": "Títol clar i atractiu en català",
      "justificacioEstrategica": "Per què recomano aquest contingut (2-4 frases concretes i honestes)",
      "ganxoPrincipal": "Frase d'obertura dels primers 3 segons o portada",
      "ctaSuggerit": "Crida a l'acció orientada a compartir o comentar de manera natural"
    }
  ]
}`;

  const res = await callGemini({
    settings,
    prompt,
    strategicMemory,
    jsonMode: true,
    temperature: 0.85
  });

  const parsed = parseJsonSafely(res.text);
  return Array.isArray(parsed.idees) ? parsed.idees : [];
}

/**
 * MÒDUL 3: Estudi de Creació (Guió detallat, Copy, CTA, Hashtags i Kit Canva)
 */
export async function generateCreationKit({ settings, idea, strategicMemory = [] }) {
  const format = idea.Format || 'Carrusel';

  const formatSpecificInstructions = {
    Reel: `Crea un guió detallat de Reel (30-50 segons):
- Ganxo dels primers 3 segons (text en pantalla + frase parlada + gest/pla visual).
- Desenvolupament escena per escena amb indicacions visuals, ritme i àudio/veu.
- Tancament memorable orientat a compartir.
- Al Kit Canva inclou com a mínim: Portada del Reel + 3-4 targetes/rètols de suport visual.`,
    Carrusel: `Crea un guió de Carrusel (6 a 8 diapositives):
- Diapositiva 1: Portada magnètica amb ganxo clar i llegible per a públic +55.
- Diapositives 2 a N-1: Desenvolupament àgil, un sol concepte per diapositiva, humor intel·ligent o dada rigorosa (mai inventada!).
- Última diapositiva: Tancament càlid + CTA per compartir amb algú a qui li traurà un somriure.
- El Kit Canva ha de contenir EXACTAMENT totes les diapositives llestes per a Canva Bulk Create.`,
    Story: `Crea una seqüència interactiva de 4 a 5 Stories:
- Inclou elements interactius reals d'Instagram (Enquesta, Caixa de preguntes, Termòmetre o Qüestionari).
- Ritme proper i conversacional que convidi a respondre o reenviar.
- El Kit Canva ha de detallar cada Story diapositiva per diapositiva.`,
    Post: `Crea una publicació estàtica d'alt impacte compartible (vinyeta, reflexió enginyosa o infografia clara):
- Text visual curt i llegible d'un sol cop d'ull.
- Copy que ampliï la conversa als comentaris.
- El Kit Canva ha de detallar la peça principal (i 1 variació opcional per compartir a Story).`
  };

  const prompt = `Desenvolupa el paquet creatiu complet per a aquesta idea APROVADA de ${BRAND.handle}:
- ID: ${idea.ID}
- Format: ${format}
- Títol/Tema: ${idea['Títol/Tema']}
- Justificació estratègica original: ${idea['Justificació estratègica'] || '(no especificada)'}
- Data prevista: ${idea['Data prevista'] || '(pendent de calendari)'}

${formatSpecificInstructions[format] || formatSpecificInstructions.Carrusel}

REGLA DE RIGOR: Si menciones qualsevol benefici fisiològic o psicològic del riure, parla de consens científic general (ex: alliberament d'endorfines, reducció de cortisol, cohesió social) sense inventar percentatges ni noms d'estudis ficticis.

Retorna EXCLUSIVAMENT JSON vàlid amb aquesta estructura:
{
  "guioComplet": "Guió complet i llegible en text pla amb salts de línia (inclou ganxo 3s, desenvolupament visual/àudio, ritme i tancament)",
  "ganxosAlternatius": ["Ganxo alternatiu 1", "Ganxo alternatiu 2", "Ganxo alternatiu 3"],
  "copyCaption": "Text complet de la descripció d'Instagram (sense els hashtags al final, to proper i català impecable)",
  "cta": "Crida a l'acció principal enfocada a compartir o comentar",
  "hashtags": ["#RisoterapiaTerrassa", "#Terrassa", "... (entre 8 i 12 hashtags equilibrats locals i temàtics)"],
  "kitCanva": {
    "tipusPlantilla": "${format}",
    "paletaColors": ["#0F5C5C", "#FAF6F0", "#C85A32", "#E58E26"],
    "tipografiaSuggerida": "Combinació llegible i gran per a públic +55 (ex: Playfair Display / Montserrat Bold + Open Sans)",
    "notesDisseny": "Recomanacions pràctiques de composició, contrast i mida de lletra per a mòbil",
    "diapositives": [
      {
        "numero": 1,
        "titol": "Títol curt i potent",
        "subtitol": "Subtítol o etiqueta superior",
        "cos": "Text breu del cos (màxim 20-25 paraules per facilitar lectura)",
        "elementVisual": "Descripció concreta de la foto, il·lustració o icona a buscar a Canva",
        "ctaPeu": "Text breu al peu o fletxa (ex: Llisca -> o Comparteix-ho)"
      }
    ]
  }
}`;

  const res = await callGemini({
    settings,
    prompt,
    strategicMemory,
    jsonMode: true,
    temperature: 0.75
  });

  return parseJsonSafely(res.text);
}

/**
 * MÒDUL 4: Proposta de Calendari Editorial Estratègic
 */
export async function proposeEditorialCalendar({
  settings,
  startDate = todayISO(),
  weeks = 2,
  postsPerWeek = 3,
  includeStories = true,
  existingIdeas = [],
  strategicMemory = []
}) {
  const existingTitles = existingIdeas
    .slice(-25)
    .map((i) => `- ${i['Data prevista'] || 'sense data'} | ${i.Format} | ${i['Títol/Tema']}`)
    .join('\n') || '(Cap contingut planificat encara)';

  const totalPosts = weeks * postsPerWeek + (includeStories ? weeks * 2 : 0);

  const prompt = `Dissenya una proposta de calendari editorial orgànic per a ${BRAND.handle}.
- Data d'inici: ${startDate}
- Durada: ${weeks} setmanes
- Ritme: ${postsPerWeek} publicacions principals per setmana (combinant Reels, Carrusels i Posts) ${includeStories ? '+ 2 seqüències de Stories interactives per setmana' : ''} (aprox. ${totalPosts} peces en total).

CONTINGUTS JA EXISTENTS (NO REPETIR TEMES NI SOLAPAR DATES SI ÉS POSSIBLE):
${existingTitles}

REQUISITS:
- Explica clarament la distribució estratègica (per què aquests dies, formats i equilibri entre humor compartible, Terrassa i benestar rigorós).
- La promoció de tallers presencials com a màxim en 1 peça cada 2 setmanes, integrada de forma molt natural.
- Totes les peces proposades quedaran en estat "Proposta" pendents d'aprovació de la persona usuària.

Retorna EXCLUSIVAMENT JSON vàlid:
{
  "explicacioEstrategica": "Explicació transparent de la lògica del calendari (ritme, mix de formats, dies escollits i objectiu de comparticions)",
  "peces": [
    {
      "dataPrevista": "YYYY-MM-DD",
      "format": "Reel | Carrusel | Story | Post",
      "titol": "Títol clar en català",
      "justificacioEstrategica": "Per què recomano aquesta peça aquest dia concret"
    }
  ]
}`;

  const res = await callGemini({
    settings,
    prompt,
    strategicMemory,
    jsonMode: true,
    temperature: 0.75
  });

  return parseJsonSafely(res.text);
}

/**
 * MÒDUL 5: Visió Multimodal per llegir captures d'Instagram Insights
 */
export async function extractMetricsFromScreenshot({ settings, base64, mimeType, strategicMemory = [] }) {
  const prompt = `Analitza aquesta captura de pantalla d'Instagram Insights d'una publicació de ${BRAND.handle}.

REGLA ABSOLUTA DE ZERO INVENCIONS:
- Llegeix ÚNICAMENT les xifres que siguin clarament visibles a la imatge.
- Si una mètrica NO apareix a la captura o és il·legible, posa-hi null (mai 0 inventat ni estimacions).
- Converteix abreviacions com "1,2 mil" o "1.2K" al nombre enter corresponent (1200) només si es veu clarament.

Retorna EXCLUSIVAMENT JSON vàlid:
{
  "abast": null,
  "comparticions": null,
  "guardats": null,
  "comentaris": null,
  "likes": null,
  "nousSeguidors": null,
  "dataDetectada": "",
  "titolOReferenciaDetectada": "",
  "notesLectura": "Explica breument quines mètriques has vist clarament i quines no sortien a la captura"
}`;

  const res = await callGemini({
    settings,
    prompt,
    strategicMemory,
    imageBase64: base64,
    imageMimeType: mimeType,
    jsonMode: true,
    temperature: 0.1
  });

  return parseJsonSafely(res.text);
}

/**
 * MÒDUL 6: Cervell Estratègic (Aprenentatge continu basat en mètriques reals)
 */
export async function analyzeStrategicBrain({
  settings,
  idees = [],
  metriques = [],
  currentMemory = []
}) {
  const ideaMap = new Map(idees.map((i) => [String(i.ID), i]));
  const joinedMetrics = metriques.map((m) => {
    const idea = ideaMap.get(String(m.ID_Contingut));
    return {
      id: m.ID_Contingut,
      data: m['Data_Publicació'],
      format: idea?.Format || 'Desconegut',
      titol: idea?.['Títol/Tema'] || m.Notes || 'Sense títol vinculat',
      abast: Number(m.Abast) || 0,
      comparticions: Number(m.Comparticions) || 0,
      guardats: Number(m.Guardats) || 0,
      comentaris: Number(m.Comentaris) || 0,
      likes: Number(m.Likes) || 0,
      nousSeguidors: Number(m.Nous_Seguidors) || 0,
      notes: m.Notes || ''
    };
  });

  const existingRulesText = currentMemory.length > 0
    ? currentMemory.map((r) => `- [${r.Activa === true || r.Activa === 'SI' || r.Activa === 'TRUE' ? 'ACTIVA' : 'INACTIVA'}] ${r.Aprenentatge} -> ${r['Acció_Recomanada']}`).join('\n')
    : '(Cap regla prèvia)';

  const prompt = `Analitza les dades REALS de rendiment de ${BRAND.handle} i genera conclusions per a la Memòria Estratègica.

MÈTRIQUES REALS REGISTRADES (${joinedMetrics.length} publicacions):
${JSON.stringify(joinedMetrics, null, 2)}

MEMÒRIA ESTRATÈGICA ACTUAL:
${existingRulesText}

REGLA DE ZERO INVENCIONS I TRANSPARÈNCIA:
- Basa les conclusions EXCLUSIVAMENT en les dades anteriors.
- Si hi ha poques dades (menys de 3 publicacions), digues-ho clarament a "avisMostra" i presenta les recomanacions com a primeres pistes prudents, mai com a certeses estadístiques.
- Fixa't especialment en COMPARTICIONS i NOUS SEGUIDORS.
- Prohibit recomanar tàctiques no orgàniques.

Retorna EXCLUSIVAMENT JSON vàlid:
{
  "avisMostra": "Avís honest sobre el volum de dades analitzat (buit si la mostra és sòlida)",
  "resumExecutiu": "Diagnòstic clar en 3-4 frases en català",
  "queFuncionaMillor": ["Punt 1 basat en dades reals", "Punt 2..."],
  "queCalAjustar": ["Punt 1 basat en dades reals", "Punt 2..."],
  "formatsAPotenciar": ["Format i motiu basat en dades reals"],
  "novesReglesMemoria": [
    {
      "aprenentatge": "Conclusió concreta i verificable extreta de les mètriques",
      "accioRecomanada": "Instrucció accionable que l'app injectarà en futures generacions d'idees i calendaris",
      "perQue": "Explicació transparent de quines dades concretes sostenen aquesta regla"
    }
  ]
}`;

  const res = await callGemini({
    settings,
    prompt,
    strategicMemory: currentMemory.filter((m) => isRuleActive(m)),
    jsonMode: true,
    temperature: 0.35
  });

  return parseJsonSafely(res.text);
}

export function isRuleActive(rule) {
  const v = String(rule?.Activa ?? '').trim().toUpperCase();
  return rule?.Activa === true || v === 'SI' || v === 'SÍ' || v === 'TRUE' || v === '1';
}
