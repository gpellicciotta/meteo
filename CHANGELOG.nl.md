# Versiegeschiedenis

Een beknopt overzicht van alle wijzigingen, per versie van dit project.

> Nieuwe items staan bovenaan, in omgekeerd chronologische volgorde.
>
> De bovenste versie is altijd de versie in ontwikkeling, herkenbaar aan het achtervoegsel `-pre`
> (bv. `## v1.1.1-pre`). Zodra een versie bevroren of uitgebracht is, krijgt ze een statuscode:
> - `[{{date}}]` - bevroren op {{date}}
> - `[released: {{date}}]` - uitgebracht op {{date}}
> - `[broken]` - defect, niet gebruiken

---

## v1.5.1-pre
- Docs: De gedeelde MIT-licentietekst is overgenomen en componenten van derden staan nu in [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).

## v1.5.0 [released: 2026-12-09]
- FrontEnd: Het platte blauwe favicon in `assets/favicon.svg` en `favicon.ico` is vervangen door het blauwe dimensionale meteo-pictogram uit support.webapp, zodat elk app-pictogram nu die variant gebruikt, en [sw.js](sw.js) is opnieuw gegenereerd.
- FrontEnd: De voorspellingskaart beslaat nu de hele hoofdkolom in plaats van 640 px, en de uurbalken groeien mee tot de hoogte tussen de intro en de actiebalk, nooit lager dan voorheen en zonder extra schuifbalk.
- FrontEnd: Elke tooltip blijft naast klassieke schuifbalken binnen het zichtbare venster, waar de tooltip Sluiten op schermen van 320 en 390 px onder de schuifbalk schoof, doordat [js/tooltips.js](js/tooltips.js) hem beperkt tot de breedte zonder schuifbalk.
- FrontEnd: De tooltip van de knop Over toont met klassieke schuifbalken geen eigen horizontale schuifbalk meer, doordat lange tooltipnamen afbreken en een tooltip nooit scrolt, en de twee pictogramkolommen van de Weerbeeld-tip in de gids krimpen mee, zodat de namen op smalle schermen afbreken.
- DevEx: [tests/tooltip-browser.mjs](tests/tooltip-browser.mjs) is toegevoegd; die toont klassieke schuifbalken en controleert in het Engels en Nederlands op 320, 390, 768 en 1280 px dat de tooltip van elke knop en van het voorbeeld in de Over-gids nooit een horizontale schuifbalk op de pagina of in de tooltip geeft, nooit overloopt en nooit buiten het venster valt.

## v1.4.0 [released: 2026-12-08]
- FrontEnd: De knop Opslaan in Instellingen staat nu aan de rechterkant van de actiebalk.
- DevEx: De reviewserver levert webbestanden met vaste MIME-types, zodat Windows-registers die `.js` aan `text/plain` koppelen modulescripts niet meer breken.
- DevEx: De vaste wachttijd van 100 ms in de browsercontrole van de gidsbadges is vervangen door wachten op een stabiele opmaak, zodat die controle op 320 px niet meer willekeurig faalt.
- FrontEnd: De focus gaat naar de voorspellingsregio zodra de voorspelling van een door de gebruiker gekozen plaats getoond wordt, via de lijst, een enkel zoekresultaat of de knop voor de huidige locatie, zodat een schermlezer de nieuwe voorspelling meteen voorleest; bij het opstarten, achtergrondverversing, taal- of eenheidswissel en een offline getoonde opgeslagen voorspelling blijft de focus staan.
- FrontEnd: De voorspelling is nu een regio die met Tab focus krijgt, zodat een schermlezer de naam voorleest, met plaats, temperatuur en weertype als dat getoond wordt, en de beschrijving, de samenvatting van de voorspelling; beide volgen taal, eenheden en instellingen.
- FrontEnd: Het Over-scherm is herbouwd op de gedeelde helppagina: zoeken, onderwerpchips en FAQ-items bevatten nu de voorspellingsgids, de iconen, de gegevensbronnen, de steunlinks en de release notes, terwijl het genummerde voorbeeld, de hovertips en alle vertalingen blijven; de Over-kaarten en hun stijlen zijn verdwenen.
- FrontEnd: De eigen changelog-weergave `js/changelog.js` en de `.changelog-*`-stijlen van het Over-scherm zijn vervangen door het gedeelde release-notes-onderdeel: versies klappen in met de nieuwste open, tonen een statuslabel en datum en houden de gebiedsnamen als badge, terwijl links in items nu als gewone tekst verschijnen.
- FrontEnd: De donkere kaarttokens zijn van het oude Tailwind-slate naar de donkere bright-vlakken verplaatst: kaarten zijn `#132c37`, subtiele kaarten `#05222e` en kaart- en subtiele randen `#294350`, zowel in het donkere thema als in de systeemkopie.
- FrontEnd: De `theme-color`-meta, de manifest-`theme_color` en de manifest-`background_color` sluiten nu aan op de bright look: de accentkleuren zijn `#006796`, `#b88000` en `#db2157`, donker gebruikt het `#132c37` van de bovenbalk en de opstartachtergrond is `#f4f7f9`.
- FrontEnd: Het app-pictogram is vervangen door de gedeelde zeshoekige pictogramset uit support.webapp v0.6.0: het platte blauwe pictogram voor het tabblad, `favicon.ico` en `assets/favicon.svg`, en het dimensionale blauwe pictogram voor het apple-touch-pictogram en de manifestpictogrammen `any` en `maskable`, met behoud van alle bestandspaden en zonder de overbodige PNG-pictogramlink in de head.
- Tooling: `scripts/generate-pwa-icons.py` is vervallen, omdat support.webapp elke pictogramvariant genereert, en [sw.js](sw.js) is opnieuw gegenereerd zodat geïnstalleerde clients de nieuwe pictogrammen ophalen.
- FrontEnd: `js/i18n.js` is vervangen door de gedeelde i18n-module, met behoud van de `data-i18n`-markup, beide tekstcatalogi, de bewaarde sleutel `meteo_lang` en de taalwijzigingsgebeurtenis; taaldetectie en het laden van catalogi staan nu in [js/language.js](js/language.js).
- FrontEnd: De CSS- en title-tooltips van de pictogramknoppen zijn vervangen door de gedeelde tooltip, zodat schermlezers de tooltips van instellingen, installeren en taal als beschrijving voorlezen en de andere knoppen hun naam tonen.
- FrontEnd: De meegeleverde Lexend-lettertypebestanden staan nu in de cache van de service worker, zodat het lettertype offline werkt.
- FrontEnd: Het meegeleverde ontwerpsysteem staat nu op v0.6.0, met het lettertype Lexend, de focusgloed en vernieuwde componenten- en bannerafstanden.
- FrontEnd: Het zoekveld en de keuzelijsten en selectievakjes van de instellingen gebruiken nu de gedeelde veld- en selectievakjecomponenten, met dezelfde labels, id's en bewaarde waarden.
- FrontEnd: De installatieknop gebruikt nu de gedeelde installatiemodule, die de knop verbergt in de geïnstalleerde app en na een geweigerde melding.
- FrontEnd: `js/theme.js` en het inline startscript zijn vervangen door de gedeelde modules theme-boot en theme-switch; Instellingen biedt Systeem, Licht en Donker nu als gesegmenteerde keuze die direct wordt toegepast en bewaard, en het systeemthema volgt het besturingssysteem via CSS. Het bewaarde thema is verhuisd van `meteo_preferences` naar `meteo.theme` en wordt eenmalig overgezet, `?theme=` en `?theme-color=` overschrijven nog steeds voor een bezoek, en `data-accent` en de accentinstelling zijn ongewijzigd.
- FrontEnd: De algemene `label`-regel is verwijderd uit [css/style.css](css/style.css); die lekte marge en vet lettergewicht naar de gedeelde labels van de gesegmenteerde keuze, de velden en de selectievakjes.
- FrontEnd: De eigen knoppen, sluitknoppen en knoppen van de infobalk zijn vervangen door de gedeelde knop- en pictogramknopcomponenten, waardoor de pictogrammen van de infobalk hun gevulde accentcirkels verliezen; hun stijlen en ongebruikte tokens zijn verwijderd.
- FrontEnd: Elke overschrijving van een bright-contracttoken is verwijderd uit [css/tokens.css](css/tokens.css), zodat het vernieuwde bright-palet geldt: cerulean blauwe, framboosrode en amberkleurige vlakken, een zwartgroene donkere ondergrond en de AA-labels van de look, waardoor geel donkere in plaats van witte labels krijgt; de visuele stijlgids vermeldt geen paletoverschrijving en nog maar twee AA-uitzonderingen.

## v1.3.0 [released: 2026-11-15]
- FrontEnd: Donkerblauw gebruikt nu toegankelijke lichtblauwe vlakken met donkere labels, zonder contrastuitzonderingen.
- DevEx: Lint en format gebruiken nu de vastgezette support-python van de actieve interpreter in plaats van een globale launcher.
- DevEx: `devops.py lint` en `format` controleren nu ook [docs/index.md](docs/index.md) en de [visuele stijlgids](docs/specs/visual-style-guide.md).
- DevEx: [devops.py](scripts/devops.py) draait alleen nog op de vastgezette support-python, via de `.venv` van het project of de hoofd-checkout, en stopt anders.
- DevEx: [devops.py](scripts/devops.py) herbouwd op DevopsCli van support-python v3.2.0, met `test --slow`, `format`, `release` en een projectlokale `.venv`.
- FrontEnd: Ongebruikte quiz-restanten verwijderd: 16 iconen, 12 stijlklassen en 9 tokens, zonder visuele wijziging.
- FrontEnd: De drie schermen staan in de app-shell van support.webapp: vaste boven- en actiebalk, een smalle gecentreerde kolom en geen kaart op brede schermen.
- FrontEnd: Een link naar de inhoud, zichtbare focusringen voor het toetsenbord en minder beweging uit het gedeelde ontwerpsysteem toegevoegd.
- FrontEnd: Het lichtgele accent donkerder gemaakt tot `#b88000`, de AA-kleur van de bright-look, met witte labels.
- DevEx: support.webapp 0.1.0 met de bright-look meegeleverd, vastgezet in [design.json](design.json) en gecontroleerd door `devops.py check`.
- FrontEnd: Het root-attribuut `data-theme-color` hernoemd naar `data-accent`, het variantattribuut van de bright-look, zonder visuele wijziging.
- DevEx: Een [visuele stijlgids](docs/specs/visual-style-guide.md) toegevoegd met elke kleuroverschrijving en AA-uitzondering, waaronder witte labels op geel.
- FrontEnd: De gedeelde offlinebanner, toegankelijke updatemelding en publieke bright-stijlingang overgenomen.

## v1.2.0 [released: 2026-11-02]
- DevEx: Geünificeerd [devops.py](scripts/devops.py) CLI-script toegevoegd voor tests, linting, review-server, service worker en implementatie.
- DevEx: Review-server-operaties samengevoegd in [devops.py](scripts/devops.py) en verouderd run-review-server.py verwijderd.

## v1.1.0 [released: 2026-10-29]
- FrontEnd: Een windinstelling, standaard uit, toont de windsamenvatting en op hoge schermen de windsnelheid en -richting per uur.
- FrontEnd: Een weerbeeldinstelling, standaard uit, toont het weericoon bij de samenvatting en op hoge schermen per uur.
- FrontEnd: Eenheden voor °F, inch, mph en m/s, vooraf ingevuld volgens het land van je huidige locatie, anders metrisch.
- FrontEnd: Een gids in Over nummert elk onderdeel van een voorbeeldvoorspelling, met weericonen, muistooltips en F1 als sneltoets.
- FrontEnd: De legende en bronvermelding onder de voorspelling zijn weg; de Over-pagina behandelt ze nu.
- FrontEnd: De gele accentknoppen hebben nu witte tekst, in dezelfde gele tinten.

## v1.0.0 [released: 2026-10-28]
- FrontEnd: De regenstaven, hoeveelheden en natte weersamenvatting volgen nu de gekozen accentkleur.
- FrontEnd: De zoekbalk verdwijnt zodra een voorspelling verschijnt; een zoekknop onderaan toont ze opnieuw.
- FrontEnd: De titel en beschrijving van het startscherm staan nu gecentreerd, in plaats van 24 pixels naar links.
- FrontEnd: Elke zin van de weersamenvatting staat op een eigen regel, in een kleiner lettertype.
- FrontEnd: De huidige locatie toont gemeente, provincie en land via OpenStreetMap, met de coördinaten als het opzoeken mislukt.
- FrontEnd: De laatst bewaarde voorspelling verschijnt vanaf het huidige uur bij een offline start, een offline hervatting of een mislukte vernieuwing.
- FrontEnd: Het huidige uur van de voorspelling heet nu vetgedrukt "Nu", en de samenvatting zegt "nu" als het al regent.
- FrontEnd: Een weersvoorspelling ouder dan 15 minuten wordt op de achtergrond vernieuwd wanneer de app weer zichtbaar wordt.
- FrontEnd: Op telefoons staan de tijdslabels van de voorspelling om de twee uur, met behoud van alle uurstaven en toegankelijke beschrijvingen.
- FrontEnd: Plaatszoekopdrachten en weersverzoeken, inclusief antwoordgegevens, beperkt tot 10 seconden, met de bestaande netwerkfout bij een time-out.
- FrontEnd: Een themagekleurd weericoon met dag/nachtvarianten en vertaalde toegankelijke namen toegevoegd aan het begin van de weersamenvatting.
- FrontEnd: Hoogste windsnelheid en windstoten vanaf 50 km/u toegevoegd aan de weersamenvatting in het Nederlands en Engels.
- FrontEnd: De locatieknop staat naast het zoekveld en de plaats en updatetijd staan onder de weerkaart.

## v0.1.0 [released: 2026-10-28]
- FrontEnd: Het gekopieerde verkeersbordicoon vervangen door een Meteo-icoon met regenwolk en een eigen manifestnaam.
- FrontEnd: Zoeken op plaats en huidige locatie toegevoegd, met een 12-uursvoorspelling van regen per uur en temperatuur via Open-Meteo.
- FrontEnd: Meteo gestart vanuit de Verkeersregels Quiz-basis, met start-, Over- en Instellingenscherm in het Engels en Nederlands.
