/**
 * Vista Manual d'Instruccions integrat a l'aplicació
 * Guia completa, clara i pràctica en català per gestionar @risoterapia.terrassa
 */

import { BRAND, ETHICAL_RULES } from '../config.js';
import { escapeHtml } from '../utils/ui.js';

const SECTIONS = [
  { id: 'man-filosofia', label: '1. Filosofia' },
  { id: 'man-flux', label: '2. Com funciona' },
  { id: 'man-moduls', label: '3. Mòdul per mòdul' },
  { id: 'man-canva', label: '4. Guia Canva' },
  { id: 'man-rutina', label: '5. Rutina setmanal' },
  { id: 'man-mobil', label: '6. Mòbil i sincronització' },
  { id: 'man-faq', label: '7. Dubtes freqüents' }
];

export function renderManualView(container, store) {
  container.innerHTML = `
    <div class="view-header">
      <div>
        <h1>Manual d'Instruccions</h1>
        <p class="muted">Guia pràctica pas a pas per treure el màxim profit a l'app de <strong>${escapeHtml(BRAND.handle)}</strong>.</p>
      </div>
      <div class="view-header-actions no-print">
        <button type="button" class="btn btn-primary btn-sm" id="manual-print-btn">Imprimir / Desar en PDF</button>
        <button type="button" class="btn btn-secondary btn-sm" data-goto="dashboard">Tornar al Resum</button>
      </div>
    </div>

    <nav class="card no-print" aria-label="Índex del manual" style="padding:0.9rem 1.1rem;">
      <div class="small muted" style="font-weight:700;margin-bottom:0.5rem;">SALTA DIRECTAMENT A UN APARTAT:</div>
      <div class="workflow-bar" style="margin-bottom:0;">
        ${SECTIONS.map((s) => `<button type="button" class="filter-pill" data-scroll-to="${s.id}">${escapeHtml(s.label)}</button>`).join('')}
      </div>
    </nav>

    <!-- 1. FILOSOFIA -->
    <section class="card card-teal" id="man-filosofia">
      <h2>1. Què és aquesta aplicació i quin és el seu objectiu</h2>
      <p>Aquesta aplicació actua com el teu <strong>Director de Màrqueting Digital personal</strong> per a <strong>${escapeHtml(BRAND.handle)}</strong>. Està pensada perquè puguis crear contingut de qualitat en poc temps, sense quedar-te en blanc i aprenent del que realment funciona al teu compte.</p>
      <div class="grid-3">
        <div class="callout callout-info" style="margin:0;">
          <strong>Objectiu principal</strong><br/>
          Créixer de manera <strong>100% orgànica</strong>, prioritzant les <strong>comparticions</strong> (per WhatsApp i Stories) i els <strong>nous seguidors reals</strong> de Terrassa i rodalia.
        </div>
        <div class="callout callout-success" style="margin:0;">
          <strong>To i públic (+55)</strong><br/>
          Català natural i proper, humor blanc intel·ligent, empàtic i quotidià. Quan es parla de salut o benestar, sempre amb <strong>rigor científic i laic</strong> (mai pseudociència ni tòpics buits).
        </div>
        <div class="callout callout-warn" style="margin:0;">
          <strong>Tu tens sempre l'última paraula</strong><br/>
          Cap idea passa a producció ni es publica sense el teu clic explícit. L'app proposa, justifica <em>per què</em> i prepara la feina; tu decideixes.
        </div>
      </div>
    </section>

    <!-- 2. FLUX COMPLET -->
    <section class="card card-highlight" id="man-flux">
      <h2>2. El cercle de treball complet (en 6 passos)</h2>
      <p class="muted small">Pots començar per qualsevol mòdul, però el flux òptim perquè el compte millori cada mes és aquest:</p>
      <div class="manual-steps-grid">
        <div class="manual-step">
          <span class="manual-step-num">1</span>
          <strong>Radar de Tendències</strong>
          <p class="small muted">Investiga formats actuals reals a Google Search per inspirar-te sense copiar clixés.</p>
          <button type="button" class="btn btn-ghost btn-sm no-print" data-goto="radar">Obrir Radar →</button>
        </div>
        <div class="manual-step">
          <span class="manual-step-num">2</span>
          <strong>Laboratori d'Idees</strong>
          <p class="small muted">Demana idees originals a Gemini (revisa l'històric per no repetir-se) i aprova les millors.</p>
          <button type="button" class="btn btn-ghost btn-sm no-print" data-goto="idees">Obrir Laboratori →</button>
        </div>
        <div class="manual-step">
          <span class="manual-step-num">3</span>
          <strong>Estudi de Creació</strong>
          <p class="small muted">En 1 clic obtens guió detallat, text (copy), hashtags i el CSV per a Canva Bulk Create.</p>
          <button type="button" class="btn btn-ghost btn-sm no-print" data-goto="estudi">Obrir Estudi →</button>
        </div>
        <div class="manual-step">
          <span class="manual-step-num">4</span>
          <strong>Calendari Editorial</strong>
          <p class="small muted">Situa cada peça al dia ideal en vista mensual o setmanal (o demana una proposta de calendari).</p>
          <button type="button" class="btn btn-ghost btn-sm no-print" data-goto="calendari">Obrir Calendari →</button>
        </div>
        <div class="manual-step">
          <span class="manual-step-num">5</span>
          <strong>Publicació i Analítica</strong>
          <p class="small muted">Publica manualment a Instagram i puja captures d'Insights perquè la IA llegeixi les mètriques reals.</p>
          <button type="button" class="btn btn-ghost btn-sm no-print" data-goto="analitica">Obrir Analítica →</button>
        </div>
        <div class="manual-step">
          <span class="manual-step-num">6</span>
          <strong>Cervell Estratègic</strong>
          <p class="small muted">Extreu aprenentatges reals i desa regles actives que milloren automàticament les idees futures.</p>
          <button type="button" class="btn btn-ghost btn-sm no-print" data-goto="cervell">Obrir Cervell →</button>
        </div>
      </div>
    </section>

    <!-- 3. GUIA MÒDUL PER MÒDUL -->
    <section class="card" id="man-moduls">
      <h2>3. Guia detallada mòdul per mòdul</h2>

      <div class="manual-block">
        <h3>☀ Resum (Tauler Principal)</h3>
        <p>És la teva pantalla d'entrada diària. D'un sol cop d'ull hi veus:</p>
        <ul>
          <li><strong>Indicadors clau:</strong> total de comparticions, nous seguidors reals, peces pendents d'aprovar i regles actives del Cervell Estratègic.</li>
          <li><strong>Cua d'aprovació humana:</strong> totes les propostes o revisions finals que esperen el teu vistiplau.</li>
          <li><strong>Properes peces planificades</strong> i quin format està rendint millor amb dades reals.</li>
        </ul>
      </div>

      <div class="manual-block">
        <h3>◎ Radar de Tendències (Investigació real)</h3>
        <ul>
          <li>Escriu un focus opcional (per exemple: <em>"humor quotidià WhatsApp"</em> o <em>"formats de carrusel +55"</em>) o deixa-ho en blanc per a un radar general, i prem <strong>Investigar tendències reals</strong>.</li>
          <li>L'app fa una cerca real a Google Search i mostra les <strong>fonts verificables</strong> amb enllaç directe.</li>
          <li>Per a cada tendència, t'explica amb honestedat si té encaix <strong>Alt</strong>, <strong>Mitjà</strong> o <strong>Baix (descartar)</strong> per a <strong>@risoterapia.terrassa</strong>.</li>
          <li>Pots clicar <strong>Desar a Tendències</strong> (es guarda al Google Sheet) o <strong>Enviar com a Proposta al Laboratori</strong> per convertir-la en contingut.</li>
        </ul>
      </div>

      <div class="manual-block">
        <h3>✦ Laboratori d'Idees i Flux d'Aprovació (Human-in-the-Loop)</h3>
        <p>Aquí neixen totes les peces. Abans de proposar res nou, Gemini llegeix les teves idees anteriors i la Memòria Estratègica per evitar repetir fórmules gastades. Cada idea porta obligatòriament el quadre <strong>"Per què recomano aquest contingut"</strong>.</p>
        <p><strong>Els 7 estats obligatoris d'una peça:</strong></p>
        <ol class="manual-list">
          <li><strong>Proposta:</strong> Idea nova (generada per IA o afegida manualment). Encara NO es pot produir.</li>
          <li><strong>Aprovada per produir:</strong> Hi has donat el vistiplau; ja apareix disponible a l'<em>Estudi de Creació</em>.</li>
          <li><strong>En producció (Guió/Canva):</strong> Ja té guió/copy generat i l'estàs polint o dissenyant a Canva.</li>
          <li><strong>Pendent d'aprovació final:</strong> Acabada i pendent d'una última lectura tranquil·la abans de publicar.</li>
          <li><strong>Aprovada per publicar:</strong> Confirmada definitivament (demana confirmació en finestra emergent).</li>
          <li><strong>Publicada:</strong> La marques tu mateixa <em>només</em> quan ja l'hagis penjat a Instagram.</li>
          <li><strong>Descartada:</strong> Idea arxivada que no es farà (es manté a l'històric perquè la IA no la torni a proposar).</li>
        </ol>
      </div>

      <div class="manual-block">
        <h3>✎ Estudi de Creació</h3>
        <ul>
          <li>Selecciona al desplegable qualsevol peça ja aprovada i prem <strong>Generar Guió, Copy i Kit Canva</strong>.</li>
          <li>En pocs segons rebràs: <strong>guió complet</strong> (amb ganxo dels primers 3 segons en Reels, o diapositiva a diapositiva en Carrusels/Stories), <strong>3 ganxos alternatius</strong>, <strong>text (copy)</strong> en català natural, <strong>CTA orientat a compartir</strong>, <strong>hashtags equilibrats</strong> (Terrassa + temàtics) i el <strong>Kit Visual per a Canva</strong>.</li>
          <li>Pots editar qualsevol camp manualment i clicar <strong>Desar canvis</strong>.</li>
          <li>Quan vagis a publicar a Instagram, prem <strong>Copiar Copy + CTA + Hashtags</strong> o <strong>Copiar tot per publicar</strong> i enganxa-ho directament a l'app d'Instagram.</li>
        </ul>
      </div>

      <div class="manual-block">
        <h3>▦ Calendari Editorial</h3>
        <ul>
          <li>Alterna entre <strong>Vista mensual</strong> i <strong>Vista setmanal</strong>. Cada color identifica el format (Reel, Carrusel, Story, Post) i mostra l'estat d'aprovació.</li>
          <li>Fes clic a qualsevol peça del calendari per veure'n el detall, canviar-li la data o saltar directament a l'Estudi.</li>
          <li>Pots demanar a la IA que proposi un calendari complet (1, 2 o 4 setmanes) amb <strong>Proposar calendari</strong>. T'explicarà la lògica estratègica de la distribució i totes les peces s'afegiran com a <em>Proposta</em> perquè tu les aprovis o descartis una per una.</li>
        </ul>
      </div>

      <div class="manual-block">
        <h3>▲ Analítica i Detecció de Guanyadors</h3>
        <p>Passades 48-72 hores de publicar a Instagram, registra els resultats reals per una d'aquestes 3 vies:</p>
        <ol class="manual-list">
          <li><strong>Captura de pantalla (recomanat i més ràpid):</strong> Fes captura d'<em>Instagram Insights</em> al mòbil, puja-la al requadre puntejat i prem <strong>Extreure mètriques amb Gemini Vision</strong>. La IA omplirà el formulari només amb les xifres que vegi clarament (mai n'inventarà). Revisa-ho, vincula-ho a la peça al desplegable i prem <strong>Desar mètriques reals</strong>.</li>
          <li><strong>Formulari manual:</strong> Escriu les xifres directament (sobretot <em>Abast</em>, <em>Comparticions</em> i <em>Nous seguidors</em>).</li>
          <li><strong>Importar CSV:</strong> Si tens un fitxer CSV d'estadístiques, prem <strong>Importar CSV d'Insights</strong>.</li>
        </ol>
        <p>Els gràfics i el rànquing de <strong>Guanyadors</strong> detectaran automàticament quins formats i temes aconsegueixen més comparticions i nous seguidors.</p>
      </div>

      <div class="manual-block">
        <h3>◈ Cervell Estratègic (Aprenentatge continu)</h3>
        <ul>
          <li>Quan tinguis diverses publicacions registrades a Analítica (idealment a partir de 4-6 publicacions), entra aquí i prem <strong>Analitzar mètriques i extreure aprenentatges</strong>.</li>
          <li>Gemini analitzarà les teves dades reals i et dirà: <em>Què funciona millor</em>, <em>Què cal ajustar</em> i <em>Formats a potenciar</em>.</li>
          <li>També et proposarà regles concretes per a la <strong>Memòria Estratègica</strong>. Si aproves una regla (o n'afegeixes una manualment) i la deixes <strong>✓ Activa</strong>, l'app la tindrà en compte automàticament cada vegada que generi noves idees, guions o calendaris.</li>
          <li>Pots activar o desactivar qualsevol regla en un clic en qualsevol moment.</li>
        </ul>
      </div>
    </section>

    <!-- 4. GUIA CANVA BULK CREATE -->
    <section class="card card-highlight" id="man-canva">
      <h2>4. Com fer servir Canva "Creació en bloc" (Bulk Create)</h2>
      <p>Per no haver de copiar i enganxar diapositiva per diapositiva a Canva, l'Estudi de Creació genera un fitxer CSV llest per importar:</p>
      <ol class="manual-list">
        <li><strong>Desa les teves plantilles (un sol cop):</strong> Ves a <strong>Configuració → secció 3</strong> i enganxa l'enllaç de la teva plantilla de Canva per a Carrusel, Reel, Post i Story.</li>
        <li>A l'<strong>Estudi de Creació</strong>, genera el Kit Canva de la teva peça i prem <strong>Descarregar CSV per a Canva Bulk Create</strong>.</li>
        <li>Prem <strong>Obrir plantilla de Canva ↗</strong> (fa una còpia de la teva plantilla si vols mantenir l'original neta).</li>
        <li>Dins de Canva, ves al menú lateral esquerre → <strong>Apps</strong> → cerca <strong>Creació en bloc</strong> (o <em>Bulk Create</em>).</li>
        <li>Prem <strong>Carrega dades (CSV)</strong> i tria el fitxer <code>canva-bulk-...csv</code> que acabes de descarregar.</li>
        <li>Fes clic dret a cada caixa de text de la plantilla → <strong>Connecta dades</strong> i vincula-la amb el camp corresponent (<code>Titol</code>, <code>Subtitol</code>, <code>Cos</code>, <code>CTA</code>, <code>Peu_Marca</code>).</li>
        <li>Prem <strong>Continua → Genera dissenys</strong>: Canva crearà totes les diapositives automàticament! Només caldrà posar-hi la foto o icona suggerida a <code>Element_Visual</code> i descarregar-les.</li>
      </ol>
    </section>

    <!-- 5. RUTINA SETMANAL -->
    <section class="card card-teal" id="man-rutina">
      <h2>5. Rutina setmanal recomanada (menys d'1 hora a la setmana)</h2>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Moment</th>
              <th>Temps</th>
              <th>Què fer a l'app</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><strong>Dilluns</strong></td>
              <td>15 min</td>
              <td>Obre el <strong>Radar de Tendències</strong> (1 clic) i el <strong>Laboratori d'Idees</strong>. Aprova les 2 o 3 idees de la setmana i assigna'ls dia al <strong>Calendari</strong>.</td>
            </tr>
            <tr>
              <td><strong>Dimarts / Dimecres</strong></td>
              <td>25 min</td>
              <td>A l'<strong>Estudi de Creació</strong>, genera els guions i kits Canva de les peces aprovades, descarrega els CSV per a Canva i deixa-les en <em>Aprovada per publicar</em>.</td>
            </tr>
            <tr>
              <td><strong>Dies de publicació</strong></td>
              <td>5 min</td>
              <td>Prem <strong>Copiar tot per publicar</strong>, penja-ho a Instagram i confirma l'estat <em>Publicada</em>.</td>
            </tr>
            <tr>
              <td><strong>Divendres / Diumenge</strong></td>
              <td>10 min</td>
              <td>Fes captures d'<em>Instagram Insights</em> dels posts de la setmana i puja-les a <strong>Analítica</strong> (Gemini Vision).</td>
            </tr>
            <tr>
              <td><strong>Cada 2-4 setmanes</strong></td>
              <td>10 min</td>
              <td>Entra al <strong>Cervell Estratègic</strong>, prem <em>Analitzar mètriques</em> i activa els nous aprenentatges a la Memòria Estratègica.</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <!-- 6. MÒBIL I SINCRONITZACIÓ -->
    <section class="card" id="man-mobil">
      <h2>6. Instal·lació al mòbil i sincronització entre dispositius</h2>
      <div class="grid-2">
        <div class="callout" style="margin:0;">
          <strong>Android (Chrome)</strong>
          <ol style="margin:0.4rem 0 0;padding-left:1.2rem;">
            <li>Obre l'enllaç de l'app a Chrome.</li>
            <li>Toca el menú dels <strong>3 punts (⋮)</strong> a dalt a la dreta.</li>
            <li>Toca <strong>Instal·la l'aplicació</strong> (o <em>Afegeix a la pantalla d'inici</em>).</li>
          </ol>
        </div>
        <div class="callout" style="margin:0;">
          <strong>iPhone / iPad (Safari)</strong>
          <ol style="margin:0.4rem 0 0;padding-left:1.2rem;">
            <li>Obre l'enllaç de l'app a Safari.</li>
            <li>Toca el botó <strong>Compartir</strong> (quadrat amb fletxa amunt).</li>
            <li>Baixa i toca <strong>Afegeix a la pantalla d'inici</strong>.</li>
          </ol>
        </div>
      </div>
      <p style="margin-top:0.85rem;"><strong>Com sincronitzar mòbil i ordinador:</strong> Les claus de <strong>Configuració</strong> es guarden de forma privada a cada navegador (mai al núvol públic). Per això, quan instal·lis l'app al mòbil, només has d'introduir-hi la teva <strong>Gemini API Key</strong> i la mateixa <strong>URL d'Apps Script (/exec)</strong> una sola vegada. Després, tot el contingut se sincronitza automàticament amb el teu Google Sheet (i pots forçar una recàrrega en qualsevol moment amb el botó <strong>↻</strong>).</p>
    </section>

    <!-- 7. DUBTES FREQÜENTS + NORMES -->
    <section class="card" id="man-faq">
      <h2>7. Resolució de problemes freqüents</h2>
      <div class="manual-block">
        <strong>• Gemini diu que s'ha superat el límit (error 429 / Quota exceeded):</strong>
        <p class="small muted">La capa gratuïta de Google AI Studio té un límit de peticions per minut. Espera 60 segons i torna-ho a provar, o tria un altre model de la llista a <em>Configuració</em>.</p>
      </div>
      <div class="manual-block">
        <strong>• He fet un canvi a l'ordinador i encara no el veig al mòbil:</strong>
        <p class="small muted">Prem el botó <strong>↻</strong> (a dalt al mòbil o a la barra lateral a l'ordinador) per descarregar l'última versió del Google Sheet.</p>
      </div>
      <div class="manual-block">
        <strong>• Com faig una còpia de seguretat extra?</strong>
        <p class="small muted">A banda que tot ja queda desat al teu Google Drive (Google Sheets), a <em>Configuració → secció 4</em> pots clicar <strong>Exportar còpia JSON</strong> en qualsevol moment.</p>
      </div>
      <div class="manual-block">
        <strong>• Si hi ha una actualització de l'app i no la veig encara:</strong>
        <p class="small muted">A l'ordinador prem <code>Ctrl + Shift + R</code>; al mòbil tanca l'app del tot i torna-la a obrir.</p>
      </div>

      <h3 style="margin-top:1.25rem;">Recordatori de les 6 normes ètiques permanents</h3>
      <div class="rules-grid">
        ${ETHICAL_RULES.map((r) => `
          <div class="rule-item">
            <strong>${r.id}. ${escapeHtml(r.title)}</strong>
            <div class="small muted">${escapeHtml(r.description)}</div>
          </div>
        `).join('')}
      </div>
    </section>
  `;

  container.querySelector('#manual-print-btn')?.addEventListener('click', () => {
    window.print();
  });

  container.querySelectorAll('[data-scroll-to]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = container.querySelector(`#${btn.dataset.scrollTo}`);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  });

  container.querySelectorAll('[data-goto]').forEach((btn) => {
    btn.addEventListener('click', () => {
      store.setRoute(btn.dataset.goto);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  });
}
