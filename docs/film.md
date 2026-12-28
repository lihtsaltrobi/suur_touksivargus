# Film „Viimane laeng“ (B1999)

Umbes 28 minutit pikk film 7 peatükis, mille iga pilt tuleb töötavast mängust. Kaamera ja salvestaja on treileri omad (`dev/trailer.mjs`, `docs/trailer.md`),
film lisab neile inimesed, kes räägivad, kõnnivad ja vaatavad üksteisele otsa. Stsenaarium, hääled ja videod ei ole repos:
need on kaustas, mille annab `--out`. 24 pilti sekundis, 1920 × 1080, kvaliteet „Kõrge“.

## Üks peatükk on kaks faili

`dev/film/ptk/<nr>.js` on puhas tabel, mida loevad nii Node kui ka leht:

- `lines`: kes ütleb ja mida. `read`: kuidas hääl seda loeb, kui subtiiter on teine; `mood: 'low' | 'loud'`; `seed`: teised katsed;
  `take`: kindel katse, kui kõrv valib teisiti kui kõnetuvastus.
- `shots` järjekorras: `name`, `secs`, `say: [[repliik, sekund kaadris, {phone, over, far, pan, g}]]`, `amb` (tuul, linn, laht, laterna
  sumin; kõrvuti kaadrites jätkub sama heli õmbluseta), `sfx: [[heli, sekund, {g, pan, …}]]`, `words` (kiri pildis), `black`, `fadein`, `hard`
  (heli lõigatakse, mitte ei tuhmu), `stop` (mitu sekundit enne kaadri lõppu taust vaikib), `light` (gamma lõikusel; peatüki oma kehtib kõigile).
- `music`: lugu failist `score.js`, algus ja lõpp kaadri nime järgi. `mix`: muusika ja linna valjus kõne suhtes detsibellides.
- `lips: true`: suud liiguvad selle järgi, mida päriselt kuulda on (`stage.js` `talk`). `voice.py` otsib igale tähele helis koha ja märgib
  50 korda sekundis, kui lahti ja kui lai või ümar suu on; pausis ning m, b ja p ajal on see kinni. Ilma selleta on suud kinni.
- Tujud: mängu omad (`stern`, `fear`, `hurt`, `happy`) ja filmi vaiksemad `smile`, `worry`, `sad`, `shock`.

`dev/film/ptk/<nr>-kaadrid.js` on lavastus: iga kaadri nimega `{cam(t), act(t), player, empty, alone, …}`. Kõik abilised on failis
`stage.js`: `person` (koht, kelle poole seisab, keda vaatab, poos, tuju, telefon), `walk`, `ride`, `scooter` (number, lamp, lumi), `tram`,
`ice`, `flurry`, `light` ja `beam`, `frame` ja `hand` (kaamera kellegi kõrval, käes hoitud). Inimeste välimus on failis `cast.js`.

Repliik, mis kestab üle lõike, jätkub järgmises kaadris: kõneleja liigutab käsi edasi, ka kui ta tuleb pilti alles siis.

## Tegemine

```
F=/kuhugi/mujale/film
node dev/film/film.mjs lines 01 --out $F                    # repliikide nimekiri, ajad ja mis läheb üle kaadri
dev/film/voices 01 $F                                       # hääled (graafikakaart; oma brauser enne kinni)
DEBUG=1 PORT=8870 node server.mjs
node --import ./dev/film/webgl.mjs dev/trailer.mjs serve --film --url http://127.0.0.1:8870 --season winter --out $F
node dev/trailer.mjs still soo,meri1 --ptk 01 --at 0.1,0.9  # pildid enne filmimist
node dev/trailer.mjs film all --ptk 01 [--draft]            # kaadrid; --draft: poole väiksemalt, ilma liikumisuduta
node dev/trailer.mjs sound --ptk 01                         # kõne, helid ja muusika, umbes pool minutit
node dev/film/film.mjs cut 01 --out $F [--draft]            # parim ilma tekstita + .srt, subtiitritega, vestlusesse alla 50 MB
node dev/film/film.mjs sheet 01 --out $F [--every 2]        # kaadrid.jpg või iga.jpg
node dev/trailer.mjs close
```

**Üks nägu kõigil peatükkidel.** Joonistaja on alati WebGL: `webgl.mjs` valib selle enne kaamerat ja `shots.js` keeldub muust. Mäng ise valib
arvutis WebGPU, aga selles brauseris jookseks see tarkvaras (minuteid pildi kohta) ja 1. peatükk on filmitud WebGL-iga. Aastaaeg tuleb
käsurealt (`--season`) ja mängu kalender seda ei muuda; kellaaeg ja ilm on peatüki tabelis ja seisavad paigal. Päris kuupäevast sõltub ainult
jõuluturg Raekoja platsil (20. november kuni 7. jaanuar).

**Võttepaigad** on failis `sets.js`: `saloon` (vana trammi salong, mis sõidab päris rööbastel läbi päris linna; seda joonistab mängu enda
`bus-cabin.js`), `outside` (lumi akende taga), `tunnel`, `shelter` (ootekoda plakati ja kellaga), `memory` (täpid seinal), `bigHand`, `lock`,
`blanket`. Igal neist on oma raam (`frameOf`): kohad antakse meetrites paremale, üles ja taha.

**Hääled.** `voice.py` räägib iga repliigi neli korda Chatterboxi eesti mudeliga ja mängu enda sünteeshäältega (ühegi muu inimese häält ei
jäljendata), viskab ära liiga pikad ja tummad katsed ning laseb eesti kõnetuvastusel (`FILM_HEARER`, vaikimisi TalTechNLP whisper) ülejäänud
üles kirjutada. Alles jääb katse, mille sõnad on repliigile kõige lähemal ja mis ei veni. Vaikus repliigi sees tõmmatakse kokku. Ühesõnalised
repliigid („Miks?“, „Tauri?“) ei õnnestu: kirjuta neile kaaslane. `voices` hoiab sel ajal kõiki brauserite pilusid, alla kolme minuti korraga.

**Hääle vahetamine.** Uus hääl on `voice.py` tabelis `VOICES`. Kustuta selle tegelase failid `voices/takes/<repliik>.json`, käivita `voices` ja siis
`film.mjs lines`: see näitab, kas mõni repliik enam kaadrisse ei mahu (pikenda `secs`). Uuesti tuleb filmida ainult kaadrid, kus rääkija suu on näha
või pikkus muutus, sest suu liigub hääle järgi; telefonihääl ei nõua midagi. Seejärel `sound` ja `cut`. Ühe repliigi uus katse: `seed:2` repliigi reale;
teine olemasolev katse: `take:1`.

Uue tegelase tegemiseks nihutatakse häälenäidist **enne**, kui mudel seda kuuleb (`VOICES`): siis muutuvad nii kõrgus kui ka kurk ja kõne jääb puhtaks.
`voice.py - <kaust> apart` mõõdab, kui erinevad kõnelejad on: Rasmus ja Tauri 118 ja 88 Hz, sarnasus 0,51 (sama inimene 0,86; esimeses versioonis
99 ja 89 Hz, 0,65). `voice.py <lines.json> <kaust> mix <sound.wav>` kontrollib, kas iga repliik on ka valmis helist aru saada (1. peatükk: 0,986).

**Heli.** Kõik tehakse lehes ostsillaatoritest ja mürast (`sound.js`, `score.js`); võõrast muusikat ei ole. Kõne, maailm ja muusika
arvutatakse eraldi, viiakse mõõdetud valjuseni ja viimased kaks tõmbuvad iga repliigi all tagasi. Valmis film on −16 LUFS.
Joosepi viis (`joosep`) on filmi põhimeloodia; üks selle noot on alati veerandtooni madal.

**Aeg.** Mõõdetud 1. peatükil (RTX 3070, 1920 × 1080, 24 pilti, 6 alampilti, 50 kaadrit): üks filmiminut võtab 6 minutit (liikuvate suudega sama palju), sellest umbes 9 s iga
kaadri ettevalmistus. Üks minut on kaadritena 59 MB ja parimas lõikes 48 MB.

## Mida tasub teada

- **Kõrgused.** Pane serverile `ELEVATION_DB=<fail väljaspool repot>`: `GRAFFITI_DB=:memory:` korral küsitakse maapinna kõrgused iga kord uuesti.
- **Linnahall** on päris hoone (B2001): Tauri seisab kai ülemisel astmel, koht tuleb `linnahall-rules.js`-i `world()`-ist. Jää on meie kate mere peal.
- **Must algus.** Kui käsk ütleb „waited in vain at 0.00“, on kaadri algus must: ruut ei saanud valmis. Tavaliselt aitab, kui kaader ei alga täpselt
  300-meetrise ruudu piiril. „without … houses“ tähendab ainult seda, et välisteenus (majade kõrgused) ei vastanud; pilt on korras.

- **Tuled.** Mängu ei tohi filmi ajal päris valgusteid lisada ega ära võtta: siis kaovad maad ja majad järgmistest kaadritest. `stage.js` hoiab
  nelja lampi ja kahte kiirt kogu aeg stseenis ning muudab ainult nende kohta ja tugevust. Rohkem ühes kaadris ei saa.
- **Talv.** Mängus laht ei jäätu; `ice` laotab jää mere kohale. Poosid, mida mängul ei ole (lume pühkimine, kükitamine, külmetamine),
  on `stage.js` tabelis `own`.
- **Pargitud autod** jäävad `empty` peale vaatamata tänavale. Kaamera koht tuleb pildilt järele vaadata.
- **Kindad.** Tegelase keha on üks võrk (`weld.js`), seepärast värvib `dressUp` käed selle sees, mitte ei pane midagi peale.
