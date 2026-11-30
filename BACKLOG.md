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

Recommended start: **T1** (media table with a Survey123 form and approval). It is the smallest step and
fills the still-empty category videos (K1). If it works well, follow with **T2** (film and literature
routes in ArcGIS Online), which fits **E5** (works per language).

For works suggested by teachers, **T6** (own tables in the teachers' ArcGIS Online accounts, loaded by URL
parameter) is preferred: it needs no central approval, and each teacher is responsible for their own list.

| # | Priority | Idea | Notes |
|---|----------|------|-------|
| T1 | Medium | **Media table in ArcGIS Online + Survey123 form:** a hosted table "Media" (Category, Type video/link, YouTube ID or URL, Start, End, Title, Guiding question, Language, Source, Licence, Status). Teachers suggest entries with a Survey123 form; new entries are "submitted", an editor sets them to "approved", and the app loads only approved entries at runtime, next to (or instead of) `videos.json`. | No own server or login (ArcGIS Online handles access); changes appear without a new deployment. The form can ask explicitly for the rights holder and licence. |
| T2 | Medium | **Film and literature routes in ArcGIS Online:** a point layer "Work stations" (WorkId, Order, Name, Text, Category, Language) and a table "Works" (title, author, year, kind, trailer, languages). The app draws the route from the ordered stations instead of `src/work-routes.js`. | Teachers can place stations on the map in the Map Viewer. Combine with E5 (works per language). |
| T3 | Low | **Teacher-specific versions via `?webmap=`:** a teacher copies the WebMap (and, with T1/T2, its tables) and shares a class link with their own obstacles, media and works. | Already possible for obstacles today; needs a short guide for teachers. |
| T4 | Low | **Content file by link:** `?content=<URL>` loads a JSON file with media and works hosted by the teacher (school server, GitHub). | Simple without ArcGIS Online, but error-prone for non-technical users; the server must allow cross-site loading (CORS). |
| T6 | Medium | **Teachers' own work lists via URL parameter (decentralised, no approval):** each teacher creates a hosted table in **their own** ArcGIS Online account (from a CSV/Excel template provided in the repo), shares it publicly and passes its item ID to the app, e.g. `?werkliste=<itemId>` (new parameter; `werke` is already used), optionally `&werkliste-modus=ersetzen\|ergaenzen` to replace or extend the app's works. Template columns: kind, title, author/director, year, language, region or route (origin and destination country or coordinates, so the work appears on the map), age recommendation, link, trailer (YouTube ID), short description. Teacher workflow: download template → fill in → upload to ArcGIS Online as hosted table → share publicly → append the item ID to the app link and give the link to the class. Guide for teachers in the README. | **Preferred over T1/T2 for works**, because nobody has to approve content: the teacher publishes the list on their own platform and is responsible for it (copyright, data protection); the app only displays it. Requirements for the app: (1) accept only ArcGIS Online item IDs, no arbitrary URLs; (2) show the origin clearly above the works, e.g. "Work list by [owner/organisation] – not part of this app, the publisher is responsible", owner read from the item; (3) safe rendering as in the rules below (plain text, https links only, embed only validated YouTube IDs, otherwise link); (4) understandable message if the table is private, missing or has wrong fields, while the app's own works stay visible. Rights rules for teachers: only facts and links to official pages (publisher, distributor, official trailer channel), no uploaded covers, stills or trailer copies, descriptions in their own words. |
| T5 | Low | **In-app editor with own backend:** teachers log in and edit content directly in the app. | Most convenient, but needs hosting, accounts, data protection (Swiss DSG) and moderation. Only worth it if many schools use the app. |

Rules for all options:
- **Rights:** only videos published by the rights holder and images with a suitable licence; prefer links to sources over uploaded files.
- **Languages:** contributions are often in one language only. Show them in their original language when no translation exists, with a note on the language.
- **Safety:** show submitted texts as plain text (never HTML) and accept only validated YouTube IDs and http(s) links, as the video player and back button already do.
- **No student data:** teachers add materials only; nothing about students is stored.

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
