# Direcció Editorial · @risoterapia.terrassa

Aplicació web progressiva (**PWA**, mòbil i ordinador), **100% gratuïta i sense costos de servidor**, dissenyada com a **Director de Màrqueting Digital** per fer créixer orgànicament el compte d'Instagram **@risoterapia.terrassa**.

- **Idioma:** 100% en català (interfície i tots els continguts generats).
- **Enfocament:** Humor blanc, quotidià i altament compartible per a públic adult i sènior (+55) de Terrassa i voltants, amb benestar estrictament laic i basat en evidència científica.
- **Arquitectura de cost zero:** GitHub Pages (frontend sense compilació) + Gemini API gratuïta (Google AI Studio) + Google Sheets via Google Apps Script (base de dades sincronitzada entre mòbil i ordinador).
- **Manual d'usuari complet:** Disponible integrat dins l'app (apartat *Manual d'ús*) i també a [`MANUAL.md`](./MANUAL.md).

---

## Estructura de Google Sheets (4 pestanyes)

L'aplicació crea automàticament aquestes 4 pestanyes exactes (no cal escriure-les a mà!):

1. **`Idees_i_Continguts`**
   `ID` | `Data prevista` | `Format` | `Títol/Tema` | `Justificació estratègica` | `Estat` | `Guió` | `Copy` | `CTA` | `Kit_Canva` | `Enllaç_Plantilla`
2. **`Metriques`**
   `ID_Contingut` | `Data_Publicació` | `Abast` | `Comparticions` | `Guardats` | `Comentaris` | `Likes` | `Nous_Seguidors` | `Notes`
3. **`Tendencies`**
   `Data` | `Tendència` | `Font_Real` | `Aplicació_Risoterapia`
4. **`Memoria_Estrategica`**
   `Data` | `Aprenentatge` | `Acció_Recomanada` | `Activa`

---

## Pas 1: Crear el Google Sheet i desplegar el Google Apps Script

Això permetrà que totes les teves idees, guions, mètriques i aprenentatges es desin al teu Google Drive i se sincronitzin automàticament entre l'ordinador i el mòbil.

1. Obre [Google Sheets](https://sheets.new) i crea un full de càlcul nou. Posa-li de nom, per exemple: **`Risoterapia Terrassa - IG`**.
2. Al menú superior, fes clic a **Extensions → Apps Script**.
3. S'obrirà una pestanya nova amb un fitxer anomenat `Codi.gs` (o `Code.gs`). **Esborra tot el text que hi hagi** dins l'editor.
4. Obre el fitxer **`gas/Code.gs`** d'aquesta carpeta, copia tot el seu contingut i enganxa'l a l'editor d'Apps Script.
5. Desa el projecte fent clic a la icona del disquet (o **`Ctrl + S`**).
6. Ara desplega'l com a aplicació web:
   - Fes clic al botó blau **Desplega** (a dalt a la dreta) → **Nou desplegament**.
   - A la rodeta de "Selecciona el tipus", tria **Aplicació web**.
   - Descripció: `API Risoterapia Terrassa`.
   - **Executa com a:** `Jo` (el teu correu de Google).
   - **Qui té accés:** `Qualsevol persona` *(no et preocupis: ningú coneix aquest enllaç secret i, si vols, pots afegir un token extra de seguretat)*.
   - Fes clic a **Desplega**.
7. Google et demanarà permís la primera vegada:
   - Fes clic a **Autoritza l'accés** i tria el teu compte de Google.
   - Si surt l'avís *"Google no ha verificat aquesta aplicació"*, és completament normal perquè l'script és teu: fes clic a **Configuració avançada** → **Ves a ... (no segur)** → **Permet**.
8. **Copia l'URL de l'aplicació web** (comença per `https://script.google.com/macros/s/.../exec`). La necessitaràs al Pas 4!

*(Consell opcional de seguretat: a Apps Script pots anar a **Configuració del projecte → Propietats de l'script → Afegeix una propietat**, posar `API_TOKEN` i una contrasenya inventada per tu, i escriure la mateixa contrasenya a Configuració de l'app).*

---

## Pas 2: Obtenir la clau gratuïta de Gemini (Google AI Studio)

1. Entra a [Google AI Studio](https://aistudio.google.com/apikey) amb el teu compte de Google.
2. Fes clic a **Create API Key** (Crea una clau d'API).
3. Copia la clau (normalment comença per **`AQ.Ab...`** o **`AIzaSy...`**).
4. **Important:** No escriguis mai aquesta clau dins de cap fitxer del projecte ni la pengis a GitHub. L'introduiràs únicament dins l'apartat **Configuració** de l'aplicació (es desa de forma privada al navegador de cada dispositiu mitjançant `localStorage`).

---

## Pas 3: Publicar l'aplicació gratuïtament a GitHub Pages (opció més còmoda, sense programar)

Com que aquesta aplicació està construïda en HTML/CSS/JS modern sense necessitat de compilació, pujar-la a GitHub Pages és qüestió de 2 minuts:

1. Crea un compte gratuït a [GitHub](https://github.com) (si encara no en tens).
2. Fes clic a **`+` (a dalt a la dreta) → New repository**.
   - Nom del repositori: `risoterapia-terrassa-ig`
   - Marca **Public** *(necessari per a GitHub Pages gratuït; recorda que aquí NO hi ha cap clau ni dada privada teva!)*.
   - Fes clic a **Create repository**.
3. A la pantalla del repositori buit, fes clic a l'enllaç **"uploading an existing file"** (pujar fitxers existents).
4. Arrossega dins la finestra **tots els fitxers i carpetes** d'aquest projecte (`index.html`, `manifest.json`, `sw.js`, `README.md`, i les carpetes `assets/`, `css/`, `js/` i `gas/`).
5. A baix de tot, fes clic al botó verd **Commit changes**.
6. Activa GitHub Pages:
   - Ves a la pestanya **Settings** (Configuració) del repositori.
   - Al menú lateral esquerre, fes clic a **Pages**.
   - A **Build and deployment → Source**, deixa **Deploy from a branch**.
   - A **Branch**, tria **`main`** i **`/ (root)`**, i fes clic a **Save**.
7. Espera 1-2 minuts i recarrega la pàgina de *Pages*: veuràs l'enllaç públic de la teva aplicació (similar a `https://el-teu-usuari.github.io/risoterapia-terrassa-ig/`).

---

## Pas 4: Configuració inicial dins l'app i instal·lació al mòbil (PWA)

1. Obre l'enllaç de GitHub Pages des de l'ordinador o el mòbil.
2. Ves a **Configuració (⚙)**:
   - Enganxa la teva **Gemini API Key** i fes clic a **Provar connexió amb Gemini**.
   - Enganxa l'**URL de Google Apps Script**, fes clic a **Provar connexió Google Sheets** i després a **Crear/Verificar les 4 pestanyes al Sheet**.
   - *(Opcional)* Enganxa els enllaços de les teves plantilles pròpies de **Canva** per a Carrusel, Reel, Post i Story.
   - Fes clic a **Desar tota la configuració**.
3. **Instal·lar com a app al mòbil:**
   - **Android (Chrome):** Obre l'enllaç → menú dels 3 punts (⋮) → **Instal·la l'aplicació** o **Afegeix a la pantalla d'inici**.
   - **iPhone (Safari):** Obre l'enllaç → botó de compartir (quadrat amb fletxa amunt) → **Afegeix a la pantalla d'inici**.

*(Si la fas servir tant a l'ordinador com al mòbil, només has d'introduir la Gemini API Key i l'URL d'Apps Script una vegada a cada dispositiu; a partir d'aquí totes les dades es mantindran sincronitzades via Google Sheets).*

---

## Com fer servir Canva "Creació en bloc" (Bulk Create)

1. A l'**Estudi de Creació**, genera el guió i el Kit Canva d'una idea aprovada.
2. Fes clic a **Descarregar CSV per a Canva Bulk Create** i després a **Obrir plantilla de Canva ↗**.
3. Dins de Canva, ves al menú esquerre → **Apps** → cerca **Creació en bloc (Bulk Create)**.
4. Fes clic a **Carrega dades (CSV)** i puja el fitxer descarregat.
5. Connecta cada caixa de text de la teva plantilla amb les columnes (`Titol`, `Subtitol`, `Cos`, `CTA`, `Peu_Marca`) i prem **Genera dissenys**.

---

## Normes ètiques permanents incorporades

L'aplicació integra de manera permanent aquestes 6 normes al *System Prompt* de totes les crides a Gemini i al flux de la interfície:

1. **Prioritzar originalitat i capacitat de compartir** (zero tòpics suats).
2. **Zero humor ofensiu ni humiliant** (humor blanc, empàtic i inclusiu).
3. **Zero invencions** (mai inventar xifres, estudis científics ni tendències; Google Search Grounding per a tendències i Gemini Vision només per a xifres visibles).
4. **Aprovació expressa obligatòria (Human-in-the-Loop):** `Proposta` → `Aprovada per produir` → `En producció (Guió/Canva)` → `Pendent d'aprovació final` → `Aprovada per publicar` → `Publicada` (o `Descartada`).
5. **Creixement 100% orgànic** (prohibit comprar seguidors, bots o pràctiques artificials).
6. **Transparència estratègica** (cada idea, calendari o regla explica sempre el *perquè*).

---

## Preparada per escalar en el futur

La capa `js/services/instagramService.js` ja separa la lògica d'Instagram mitjançant un proveïdor modular (`HybridInstagramProvider` + estructura preparada `InstagramGraphProvider`). Si en el futur vols connectar l'API oficial d'Instagram Graph (Meta), només caldrà completar aquest proveïdor sense refer la interfície.
