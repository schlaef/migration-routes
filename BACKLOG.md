# Backlog: Fixes & Enhancements

Open points for the app and its WebMap
[`5688732d6f59462c842d450b5c9bb584`](https://www.arcgis.com/home/item.html?id=5688732d6f59462c842d450b5c9bb584)
("Migrationsrouten") with the obstacle layer `Routenschwierigkeiten`
(`MigrationRoutes/FeatureServer/0`, 99 polygons). Last checked: 2026-11-09.
Completed items are removed; see the git history for what was done.

Numbers are stable IDs for reference (e.g. "see #D2"); they do not imply priority.
Priority: **High** = analysis output is misleading or broken, **Medium** = noticeably
degrades the experience, **Low** = polish.

---

## A. Obstacle data (WebMap / ArcGIS Online)

These are fixed by editing the hosted feature layer, not the code. Possible data sources for new
categories are listed in [section F](#f-data-sources-for-new-obstacle-categories).

| # | Priority | Issue | Proposed fix |
|---|----------|-------|--------------|
| D2 | High | `Description` is empty for all 99 obstacles, so no danger in the list can be expanded. | Write a short, sourced description per obstacle (what the danger is and who is affected). |
| D3 | High | Only `Gebirge`, `Desert` and `Meer` exist. No border, detention, exploitation, health or terrain obstacles, so those categories, their images and reflection prompts never appear. | **Border:** pushback zones per border can be generated with `scripts/build_pushback_zones.py` (BVMN data) and appended. Still missing: border fences (Evros/Meriç, Hungary–Serbia), Libyan detention centres, smuggling hubs (Agadez), border rivers (Evros, Drina, Una). See section F. |
| D4 | Medium | The 66 `Gebirge` polygons are a worldwide copy of World Mountain Ranges (Antarctica, Australia, Siberia, …), unrelated to routes into Europe. | Delete polygons outside the study area (roughly Sahel → Middle East → Europe); keep e.g. Alps, Pyrenees, Carpathians, Caucasus, Taurus, Zagros, Hindu Kush, Balkan ranges. |
| D5 | Medium | 8 `Desert` polygons, including the most route-relevant ones, have no `Name`; they appear as "Obstacle". | Fill in `Name` for all polygons (e.g. "Sahara – Niger transit corridor"). |
| D6 | Low | Only 2 `Meer` (sea) polygons. | Split into the distinct crossings (Central Mediterranean, Aegean, Strait of Gibraltar/Alborán, Atlantic route to the Canaries, English Channel) with individual weights and descriptions. |
| D7 | Low | `ObstacleType` mixes languages (`Gebirge`, `Meer` vs. `Desert`). | Use one vocabulary consistently (or a coded-value domain), e.g. `Meer`, `Wüste`, `Gebirge`, `Grenze`, `Haft`, `Ausbeutung`. |
| D9 | High | The raw `pushbacks` point layer (BVMN export) is in the WebMap, saved as visible, and public. The app shows it on the map from the start (revealing obstacles) and its pop-ups show full testimonies, nationalities and ages. It is not used by the analysis. | Remove it from the WebMap and set the item to private; use the zones from `scripts/build_pushback_zones.py` instead. |
| D8 | Low | Layer `Migrationsrouten` (`FeatureServer/1`) is in the WebMap but has 0 features. | Remove it from the WebMap, or use it (e.g. as a teacher solution layer). |

## B. Code

| # | Priority | Issue | Proposed fix |
|---|----------|-------|--------------|
| C2 | Low | `src/config.js` sets `titleField: "Title"`, but the layer's field is `Name`. It works only through a fallback. | Change the default to `titleField: "Name"`. |
| C4 | Low | Production build emits a chunk > 2 MB (mostly ArcGIS SDK). | Code-split via dynamic `import()` or configure chunking. |

## C. Content and review

| # | Priority | Issue | Proposed fix |
|---|----------|-------|--------------|
| K1 | Medium | `src/assets/media/videos.json` is empty, so the categories show no videos yet. | Select documentary clips per category (e.g. smugglers' prices for the sea crossing), published by the rights holder (SRF, ARTE, DW, …), with start/end time and guiding question. |
| K2 | Medium | Station texts and coordinates of the film and literature routes were written from memory and kept general. | Have a teacher check them against *Io Capitano* and *Nel mare ci sono i coccodrilli*; also check the French titles. |
| K3 | Medium | Italian and French translations have not been proofread by native speakers. | Review by the language teachers. |
| K4 | Low | The trailer of *Nel mare ci sono i coccodrilli* was uploaded by a trailer channel (MovieDigger), not the rights holder; it may disappear. | Replace with an official upload if available (`src/work-routes.js`). |
| K5 | Low | Only the sea category has an image (linked from Wikimedia Commons). | Find freely licensed images (e.g. Wikimedia Commons) for desert, mountain, border, detention, exploitation, health and terrain and add them as links with licence notice in `src/assets/media/manifest.json`. |
| K6 | Low | Some existing German texts use "ß" (e.g. "anschließend"), unusual for Swiss schools. | Replace with "ss" in `src/locales/de/translation.json`. |

## D. Enhancements

| # | Priority | Idea |
|---|----------|------|
| E1 | Low | Compare several sketched routes side by side (countries crossed, categories, obstacles). |
| E2 | Low | Teacher "scenario" mode: fixed start and destination via URL parameters, with a set task. |
| E3 | Low | Data-quality check at startup (all weights equal, empty descriptions, missing names) with a notice in the app, for teachers who bring their own WebMap. |
| E4 | Low | Category notes pointing to matching scenes in the works, e.g. "This danger is also shown in *Io Capitano* (station Sahara)" with a link to the "Film & literature" tab, without embedding the video twice. |
| E5 | Medium | **Works per language in the "Film & literature" tab:** a mapping from each supported locale (`de`, `fr`, `it`, `en`) to the works shown in the tab. When students switch to Italian, Italian films and literature appear (e.g. *Io Capitano*, *Nel mare ci sono i coccodrilli*); in French, French works; in German, German-language works. Supports foreign-language classes working with works in the target language. Implementation idea: a `languages` list per work in `src/work-routes.js` (or a separate locale → work IDs mapping), filtered by the active language, with a fallback when a language has no works yet (show all works, or the English selection). Optionally `?werke=<id>,<id>` lets teachers choose the works explicitly. The works per language should be chosen by the language teachers; each needs stations, coordinates, texts in all four languages and optionally a trailer. |

## E. The mobile phone as a resource

Input from a lecturer: prejudices such as "they're rich, they all have a phone" ignore that the phone
is the most important tool on the journey. People share warnings about dangers, controls and routes,
call home to ask for money, and use it for geolocation. The phone fits the app's core idea: it is
how people on the move make the invisible obstacles partly visible, but not reliably and not everywhere.

P1 ("the phone here" per category) is done. Recommended next: **P4** (little effort, addresses the
prejudice directly). **P2** is the
strongest didactically but needs credible, place-based content (possibly a project with a lecturer
or a class). Avoid game mechanics such as battery or credit points: the app was deliberately made
less gamified, and scoring survival would trivialise the topic.

| # | Priority | Idea | Notes |
|---|----------|------|-------|
| P2 | Medium | **Help stage "Messages on the phone":** a fictional chat feed with place-based messages from other migrants ("The river at the border has been too high since yesterday, wait!", "Police checks at the petrol station before the village", "The driver in Agadez now wants twice as much"). Not all messages are true: some are outdated, some come from smugglers. After the analysis, students see which messages matched real obstacles. | Best as a separate WebMap layer (text, location, reliability: true / outdated / false, sender) so content can be maintained without code changes. |
| P3 | Low | **"Here you have to call home" moments** in the report, e.g. "📱 Here you have to call home and ask for money" (smugglers, ransom) or "📱 Here it pays to know someone who has taken this route", plus a count of how often the phone was decisive on the route. | Needs a field such as `PhoneRole` in the obstacle layer, or a rule per category. |
| P4 | Medium | **Before/after question about the prejudice:** before drawing, "Many say: 'They all have a phone, so they can't be poor.' What do you think?"; after the analysis, the same question next to the first answer, plus "What would you have needed the phone for on your route?" | Answers stay in the browser only (no grading). Good starting point for a class discussion. |
| P5 | Low | **Phone question for the works:** "What role do phones and contacts play in the story? How would the journey have gone with or without a phone?" (*Nel mare ci sono i coccodrilli* is set in the 2000s: then vs. now). | A teacher should judge how prominent phones are in the film and the book. |

Sources for texts: UNHCR report "Connecting Refugees" (2016), Alarm Phone (alarmphone.org), InfoMigrants
(infomigrants.net). Take figures only after checking the original source.

## F. Data sources for new obstacle categories

Candidate sources for D3. Check each licence and how exact the locations are before publishing; most
point datasets need to be turned into polygons (e.g. buffers) for the obstacle layer.

| Category | Source | What it offers | Notes |
|----------|--------|----------------|-------|
| Deaths on all routes (sea, desert, border) | [IOM Missing Migrants Project](https://missingmigrants.iom.int/data), also on [HDX](https://data.humdata.org/dataset/iom-missing-migrants-project-data) | Incidents of deaths and disappearances with coordinates, CSV, updated weekly | Coordinates are often estimates. Good for weighting existing obstacles or locating dangerous stretches. |
| Border (pushbacks) | [Border Violence Monitoring Network](https://borderviolence.eu/our-data) | Open database of pushback testimonies (Balkans, Greece, …) | Locations of testimonies; check whether data can be exported and under which terms. |
| Border (fences, walls) | [Princeton: international border walls dataset](https://dss.princeton.edu/catalog/resource7658), [EPRS briefing on EU border fences (2022)](https://www.europarl.europa.eu/RegData/etudes/BRIE/2022/733692/EPRS_BRI%282022%29733692_EN.pdf), OpenStreetMap (`barrier=fence` along borders) | Geolocated border walls; list of 19 EU/Schengen border fences | No ready-made European dataset found; the EPRS list can serve as a checklist for digitising. |
| Detention | [Global Detention Project](https://www.globaldetentionproject.org/detention-centres/map-view), [Migreurop "Map of camps"](https://www.migreurop.org/article2747.html?lang=en), [GDP: immigration detention in Libya](https://www.globaldetentionproject.org/immigration-detention-in-libya) | Detention centres in Europe, North Africa and beyond (map and list) | Export not confirmed; Migreurop maps are mostly 2016 or older. |
| Exploitation / violence | [UCDP Georeferenced Event Dataset](https://ucdp.uu.se/downloads/ged/ged261.pdf) (free download), ACLED (registration and licence terms) | Geolocated conflict events, e.g. Libya, Sahel | UCDP asks for citation; licence not confirmed. Good for areas controlled by armed groups. |
| Terrain (rivers), health / cold | HydroSHEDS (HydroRIVERS), Natural Earth, ArcGIS Living Atlas (rivers, temperature, land cover) | Border rivers (Evros, Drina, Una), winter temperatures | For the "terrain" and "health" categories, e.g. cold on the Balkan route. |
| Mixed humanitarian data | [Humanitarian Data Exchange (HDX)](https://data.humdata.org/) | Camps, border crossings, IOM data per country | Search per country (Libya, Niger, Greece, Bosnia, …). |

## G. Teachers adding their own materials

Today videos, works and texts live in code files (`videos.json`, `work-routes.js`, locale files), so only
people who can edit the repository can add material. Goal: teachers can contribute without code changes.

**Decided for film and literature: T6** (teachers' own lists, see "T6 specification" below the table).
T1/T2 remain ideas for category media and are not planned, since they need someone to approve entries.

| # | Priority | Idea | Notes |
|---|----------|------|-------|
| T1 | Medium | **Media table in ArcGIS Online + Survey123 form:** a hosted table "Media" (Category, Type video/link, YouTube ID or URL, Start, End, Title, Guiding question, Language, Source, Licence, Status). Teachers suggest entries with a Survey123 form; new entries are "submitted", an editor sets them to "approved", and the app loads only approved entries at runtime, next to (or instead of) `videos.json`. | No own server or login (ArcGIS Online handles access); changes appear without a new deployment. The form can ask explicitly for the rights holder and licence. |
| T2 | Medium | **Film and literature routes in ArcGIS Online:** a point layer "Work stations" (WorkId, Order, Name, Text, Category, Language) and a table "Works" (title, author, year, kind, trailer, languages). The app draws the route from the ordered stations instead of `src/work-routes.js`. | Teachers can place stations on the map in the Map Viewer. Combine with E5 (works per language). |
| T3 | Low | **Teacher-specific versions via `?webmap=`:** a teacher copies the WebMap (and, with T1/T2, its tables) and shares a class link with their own obstacles, media and works. | Already possible for obstacles today; needs a short guide for teachers. |
| T4 | Low | **Content file by link:** `?content=<URL>` loads a JSON file with media and works hosted by the teacher (school server, GitHub). | Simple without ArcGIS Online, but error-prone for non-technical users; the server must allow cross-site loading (CORS). |
| T6 | **High – decided** | **Teachers' own film and literature lists via URL parameter:** public hosted feature tables in the teachers' own ArcGIS Online accounts, loaded with `?werkliste=<itemId>`. | Full specification in "T6 specification" below. Replaces T1/T2 for works. |
| T5 | Low | **In-app editor with own backend:** teachers log in and edit content directly in the app. | Most convenient, but needs hosting, accounts, data protection (Swiss DSG) and moderation. Only worth it if many schools use the app. |

Rules for all options:
- **Rights:** only videos published by the rights holder and images with a suitable licence; prefer links to sources over uploaded files.
- **Languages:** contributions are often in one language only. Show them in their original language when no translation exists, with a note on the language.
- **Safety:** show submitted texts as plain text (never HTML) and accept only validated YouTube IDs and http(s) links, as the video player and back button already do.
- **No student data:** teachers add materials only; nothing about students is stored.

### T6 specification: teachers' own film and literature lists

**Goal.** Teachers fill the "Film & literature" tab with their own works. Two conditions:
1. **No administration by the app author:** no approval, no central list, no account management.
2. **Only teachers add works:** students cannot change what their class sees.

**Scope.** Only works for the "Film & literature" tab (films, books, comics, documentaries, …).
Category images and videos stay in the repository.

**How the conditions are met.**
- Each teacher creates a hosted feature layer **with tables only** in **their own** ArcGIS Online account,
  from our template, and shares it publicly. The teacher publishes and is responsible for the content
  (copyright, data protection); the app only displays it. Nothing is stored or approved centrally.
- A list only appears for people who open a link containing its item ID. There is no central directory,
  so the teacher controls who sees which list by giving the link to the class. Anyone with an ArcGIS
  account could build their own list and link, but it would only show up for them – it never reaches
  another class. This is the "only teachers" guarantee; there is no way to verify a person's role
  without someone administering it.
- Only the owner (and their organisation's admins) can edit the table; the public share is read-only.
  The template must have editing **disabled**, so a public share never allows anonymous edits.

**Data model** (one item, two tables; names fixed so the app can find them):
- Table **Werke** (one row per work): `WerkId` (text, unique), `Art` (film, buch, comic, doku, andere),
  `Titel`, `AutorRegie`, `Jahr`, `Sprache` (de, fr, it, en, …; used for E5), `Altersempfehlung`,
  `Beschreibung` (max. 500 characters, own words), `Link` (official page: publisher, distributor),
  `TrailerYouTubeId` (only official channels), `Quelle` (e.g. "Verleih X, YouTube").
- Table **Stationen** (one row per station, optional – without stations the work is listed without a
  route on the map): `WerkId`, `Reihenfolge` (1, 2, 3 …), `Name`, `Text`, `Laengengrad`, `Breitengrad`,
  `Kategorie` (one of the app's danger categories: sea, desert, mountain, border, detention,
  exploitation, health, terrain, general).
- Tables instead of a point layer, so teachers can fill everything in a spreadsheet; the app draws
  the route from the ordered coordinates, like `src/work-routes.js` today.

**Template.**
- A public template item (empty feature layer with both tables, editing off) in the app's ArcGIS
  Online account. Teachers create their own layer from it ("New item → Feature layer → use an existing
  feature layer", which copies the schema) – to be confirmed in ArcGIS Online during implementation.
- Alternative for spreadsheet users: an Excel template with both sheets in the repository; whether
  ArcGIS Online publishes both sheets as tables in one item must be tested.
- Documented example list (e.g. *Io Capitano*) so teachers see a filled template.

**URL parameters.**
- `werkliste=<itemId>` (32 hex characters; everything else is ignored). `werke` stays the on/off switch.
- `werkliste-modus=ergaenzen` (default: own works after the app's works) or `ersetzen` (only the list).
- Works with the existing parameters, e.g. `?werkliste=…&lang=it&hilfen=…`.

**App behaviour.**
1. Read the item from ArcGIS Online (`/sharing/rest/content/items/<id>`): must be public and a
   feature service; read the owner and the organisation name.
2. Find the tables **Werke** and **Stationen** by name, query all rows (anonymous, read-only).
3. Validate each row: required fields (`WerkId`, `Art`, `Titel`), coordinates in range, `Reihenfolge`
   numeric, `Kategorie` from the list (otherwise "general"), `Link` only `https`, `TrailerYouTubeId`
   only a valid 11-character ID. Invalid rows are skipped and counted.
4. Show the works in the tab like the built-in ones (route on the map, stations, trailer as
   youtube-nocookie embed), all texts as plain text, in the language the teacher wrote them in.
5. Show the origin above the list: "Werkliste von [owner] ([organisation]) – nicht Teil dieser App,
   verantwortlich ist die Herausgeberin/der Herausgeber", with a link to the item page.
6. Errors (item private, deleted, wrong tables or fields, network): an understandable notice in the
   tab, e.g. "Die Werkliste konnte nicht geladen werden: …"; the app's own works stay visible.
7. Limits: at most e.g. 50 works and 30 stations per work, to keep the app fast.

**Rules for teachers** (in the guide and in the template description):
- Only facts and links to official pages; no uploaded covers, film stills or trailer copies; no links
  to unauthorised copies.
- Descriptions in their own words; no personal data about students.
- Responsibility for the content lies with the teacher who publishes the list.

**Deliverables.** Template item (+ Excel template), loader module with tests (validation, YouTube IDs,
https links, missing tables), UI integration in the works tab with origin notice and error notice,
teacher guide (German, short; in README and as a page in the app's guide), README update for the new
URL parameters.

**Open points.** Name of the template item and its owner account; whether to also allow a list of
several item IDs (e.g. a department list plus a personal list); whether `Sprache` should filter the
list by app language (E5).

## H. Licences and legal requirements

Based on the guide «Rechtliche Grundlagen» (lernangebote.my.canva.site) and Muuss-Merholz, *Freie
Unterrichtsmaterialien* (Beltz 2018, CC BY-SA 4.0): use freely licensed material, give licence notices
following the TULLU rule where the material is shown, mark embedded content as not freely licensed.
Done: content licence CC BY-SA 4.0 and code licence Apache 2.0 (`LICENSE-CONTENT.md`, `LICENSE`), window
«Licences & sources» with all sources and the privacy notice, note under embedded videos, images only linked
with mandatory licence notice.

| # | Priority | Issue | Proposed fix |
|---|----------|-------|--------------|
| R1 | High | **Imprint missing.** The window «Licences & sources» has a prepared section that stays hidden until text is provided. | Decide who is responsible (name/institution, contact) and put the text into `imprint` in `src/config.js`. |
| R2 | High | **Desert obstacles come from «World Desert»** (ArcGIS Online user `anna.kp_macmillan`), an item without credits or licence; rights unclear. | Replace the 31 `Desert` polygons with Natural Earth deserts (public domain); a script can extract them. Then update `DATA_SOURCES` in `src/legal.js`. |
| R3 | Medium | **Credits in ArcGIS Online:** the item `MigrationRoutes` has no credits although it contains data from World Mountain Ranges (Roger Palmer, Esri; educational use only), World Desert and BVMN; the credits of `iom_routes_2026` contain a typo («(DTM)”, downloaded …)»). | Fill in «Credits (Attribution)» and the licence section on both item pages. |
| R4 | Medium | **Trailer of *Nel mare ci sono i coccodrilli*** was uploaded by a trailer channel (MovieDigger), not by the rights holder. The guide says not to embed material that obviously infringes copyright. Kept for now by decision (2026-11-27). | Replace with an official upload, or remove it if none can be found (see K4). |
| R5 | Low | **Removed press photos remain in the Git history** and were published on GitHub Pages earlier. | If a rights holder objects, rewrite the history (removes the files from all commits; needs a force push). |
| R6 | Low | **Gemeinsamer Tarif 7 (ProLitteris)** covers the use of protected works in class, presumably not a publicly accessible website. | Do not rely on GT 7 for the app; check with the school or ProLitteris if needed. |
| R7 | Low | Linked images and the border crossing layer send the viewer's IP address to third-party servers when the app loads. | Mentioned in the privacy notice; optionally load images only after a click, like videos. |
