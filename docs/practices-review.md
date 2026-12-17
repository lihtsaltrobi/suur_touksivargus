# Hea tava ülevaatus B973

17.12.2026 · [0c3b456](https://github.com/lihtsaltrobi/suur_touksivargus/tree/0c3b456)

Kõige kiirem parandus on üks 80-baidine sõnum, mis praegu kogu serveri maha võtab. See kordub iga taaskäivituse järel, nii et praegu saab mängu hoida lõputult maas. Teine kiire parandus on vendoritud ws 8.22.2: sellel on kõrge raskusega DoS-turvaviga, mis on parandatud versioonis 8.23. Pärast neid tasub lisada serverile vealogi ja paketi kaupa try/catch. Mängijanime ei autendita, aga valimine, ehitised, üritused ja Prangli maja on nime külge seotud, nii et ühe ühendusega saab hääletada mitu korda. Kliendi asukohta ei kontrollita, seega ei loe serveri kaugusekontrollid praktiliselt midagi. HTTP-teekonnad, staatiline serveerimine, üleslaadimine ja innerHTML-i kasutus pidasid kontrollile hästi vastu. Teste on palju, kuid serveri sõnumeid testitakse vaenuliku sisendiga vähe. Avalikku andmebaasi ei varundata ja testid ei jookse enne deploy'd.

## Kuidas kontrollisin

Lugesin läbi server.mjs, server/msg/*.mjs, server/*.mjs, nende kasutatavad public/*-rules.js failid, kliendi innerHTML-i kohad, .github/workflows/deploy.yml ja deploy/ kausta. Kõik tõestused tegin kohalikus OFFLINE-serveris (`GRAFFITI_DB=:memory:`, `HOST=127.0.0.1`, `PORT=0`). Avalikku serverit ei puudutanud. Proovid:

- Fuzz: 2268 sõnumit, iga sõnumivälja ja selle alamvõtme kohta 14 vaenulikku väärtust: null, NaN-taolised sõned, 300-märgine sõne, tühjad ja pesastatud massiivid, `{length:1e9}`, `{"toString":1}`. Server kukkus kolmes eri kohas. Iga kokkukukkumise järel käivitasin selle uuesti.
- HTTP: katkestatud üleslaadimine, 200 kB POST, `..` ja `%2e%2e` teed, `/.git/config`, tundmatud tile'id. Server jäi püsti ja vastused olid õiged: 413 ja 404.
- Valimine: ühel ühendusel kolm nime järjest, iga nimega üks hääl.
- `npm audit` ajutises kaustas, kus package.json nimetab samad versioonid nagu vendoritud failid (ws 8.22.2, three 0.182.0).
- Testide osa: jooksutasin `node --test` kogu komplekti, mõõtsin failide kestused ja jooksutasin apartment.test.mjs koormuse all. tests/check.mjs jäi käivitamata.

## 1. Sisendi kontroll ja turvalisus

Kõik sõnumid tulevad ühest dispetšerist (server.mjs:183–198). Kehtivad kaks piirangut: suurim lubatud sõnum on 16 kB (`maxPayload`, server.mjs:85) ja krediidiraha 100 sõnumit, mis taastub kiirusega 50 sõnumit sekundis (server.mjs:185–187). Lisaks on igal väljal oma tempopiirang, mis asub objektis `c` (server.mjs:178). Enamik välju kontrollib tüüpe, näiteks `Number.isFinite`, `typeof`, `bounded()` (state.mjs:26), `playerName()` (state.mjs:34) ja `messageText()`. Augud on üksikutes kohtades, mitte süsteemsed.

**1.1 P1. Üks sõnum peatab kogu serveri.** Fuzz leidis kolm kohta, kus kliendi saadetud objekti kasutatakse otse objekti võtmena. Kui objektil on `{"toString":1}`, viskab JavaScript TypeErrori. Dispetšeril pole try/catch'i ja protsessil pole `uncaughtException`-käsitlejat, seega Node lõpetab töö koodiga 1.
- Tõend: `public/boat-rules.js:11` (`Object.hasOwn(boats,v)`, mida kutsub server/msg/position.mjs:55), `server/msg/position.mjs:41` (`wheelSpots[ride]`, kus ride on toores), `server/msg/hits.mjs:43` (`Object.hasOwn(moves,m.strike.k)`).
- Kordamiseks piisab saatmisest `{"pos":{"room":"city","x":0,"y":0,"z":0,"a":0,"look":0,"boat":{"toString":1}}}`. Kohalik server lõpetas töö 41–57 ms jooksul ja kõik kolm varianti käitusid ühtmoodi.
- Mõju: Origin-kontroll (server.mjs:87) ei takista brauseriväliseid kliente. Iga taaskäivitus kustutab mälus hoitava oleku (vt 5.3). Skript saab mängu seega lõputult maas hoida.
- Parandus: (a) server.mjs:196 ümber `try{…}catch(e){log(f,e);s.close(1011)}`. Viga lõpetab ainult selle ühenduse. (b) Lisada `JSON.parse` reviver, mis viskab välja võtmed `toString`, `valueOf`, `__proto__` ja `constructor`. Teise võimalusena tuleb iga võtmena kasutatav väärtus enne kontrollida `typeof v==='string'`. (c) Lisada `process.on('uncaughtException')`, mis kirjutab vea logisse ja lõpetab protsessi.
- Valmis, kui uus test saadab iga 25 välja ja nende alamvõtmete kohta hulga vaenulikke väärtusi (vähemalt sama hulga, mis /tmp fuzzis: null, massiivid, `{"toString":1}`, 1e308, pikad sõned) ning server vastab pärast iga sõnumit `ping`-ile. Test peab jooksma alla 10 sekundi.

**1.2 P2. Mängijanime ei autendita, aga nime külge on seotud hääled, maatükid, üritused ja Prangli maja.** Nimi tuleb igast snapshot'ist uuesti (position.mjs:69). Valimiste tabelites on võti väiketähtedes nimi (election.mjs:53). Seda kasutavad ka ehitised (build.mjs:19–24 `canStep` nime järgi), ürituse tühistamine (events.mjs:57), fotode meeldimised (photos.mjs:53), matemaatikavõistluse parim tulemus (math.mjs:55–56) ja Prangli sissepääs (position.mjs:27, `holds(playerName(name))`).

*Parandatud (B1368):* need on nüüd seotud serveri antud identiteediga (server/identity.mjs). Brauser saab ühe salajase märgi, mida hoitakse localStorage'is kõigi nimede jaoks, ja server hoiab ainult selle räsi. Ühendus jääb esimese identiteedi juurde ja nimevahetus ei muuda midagi. Vanad nimepõhised read võtab üle esimene identiteet, kes selle nimega tegutseb. Telefoni-id-d ei kasutatud, sest see on igal nimel eraldi. Tühjendatud salvestus või teine brauser annab ilma kontodeta ikka uue identiteedi.
- Tõend: kohalik proov. Üks ühendus hääletas nimedega Mari, Mari2 ja Mari3. Kõik kolm häält läbisid veata, alles neljas katse nimega Mari sai vastuseks „Already voted”. Võõra nimega saab ka teise mängija ürituse tühistada, tema maja ehitada või siseneda Prangli majja.
- Parandus: siduda need toimingud telefoni identiteediga `p.pid`. Selle annab välja server ja see tõestatakse salajase tokeniga (messages.mjs:49). Teine võimalus on lukustada nimi esimese tokeni külge. Hääl, liikmesus, maatükk, ürituse korraldaja ja Prangli omanik peavad kasutama pid-d, ekraanil võib nimi jääda.
- Valmis, kui ühe ühendusega ei saa nime vahetades teist häält anda. Sama test peab kehtima ürituse tühistamise ja maatüki sammu kohta võõra nimega.

**1.3 P2. Kliendi asukohta ei kontrollita, seega serveri kaugusekontrollid ei kaitse.** `pos` nõuab ainult, et iga koordinaat oleks lõplik ja `|n|<500000` (position.mjs:26). Hüppepiirangut pole. Väli `pos` töödeldakse paketis enne `pickup`, `strike`, `rob` ja `election` välju (server.mjs:160). Seepärast saab üks pakett kliendi esmalt teleportida ja kohe seejärel tegutseda.
- Tõend: `pickupLedger.take` mõõdab kaugust `player.x` järgi (state.mjs:107). Samamoodi teevad `reach()` löögil (hits.mjs:66), `robbable` ja kampaaniabuss (election.mjs:63).
- Mõju: pakette saab võtta ükskõik kust, vastast saab lüüa kaugelt ja kampaania on lihtne. Raha hoitakse mängija vahekaardis (bank-rules.js:81–84 kontrollib ainult täisarvu), nii et rikkuse edetabel on teadlik disain. See on madalam risk, sest tabel kuvab märget `cheat`.
- Parandus: lubada snapshot'ide vahel ainult maksimumkiirusega liikumist, näiteks 120 m/s pluss latentsusvaru. Ruumi vahetus, haiglas taassünd, lennutransport ja buss peavad saama serverilt teadaoleva erandi. Lubatust kaugemale hüpe lükatakse tagasi või kinnitatakse eelmine asukoht.
- Valmis, kui test, mis saadab `{pos:{x:+5000},pickup:{take}}`, saab vastuseks `far` ja tavaline sõit (auto 40 m/s) ei saa tagasilükkamist.

**1.4 P2. Üks klient saab hõivata kõik 48 kohta.** `verifyClient` keelab ühenduse, kui `peers.size>=48` (server.mjs:86). IP-põhist piiri pole ja ühenduste loomise kiirust ei piirata. *B1370: aadressi kohta kuni 16 avatud ja 20 uut ühendust minutis (`server/conn-limit.mjs`, env `MAX_CONN_PER_IP`, `MAX_NEW_CONN_PER_MIN`); X-Forwarded-For loetakse ainult usaldatud proxy'lt.*
- Parandus: lubada ühelt IP-lt (Caddy `X-Forwarded-For`, kui päringu esitaja on proxy) näiteks kuni 4 ühendust ja kuni 10 uut ühendust minutis.
- Valmis, kui test avab samalt aadressilt 5 ühendust ja viies saab 1013 või HTTP 429. Teiselt aadressilt tulev ühendus peab samal ajal läbi minema.

**1.5 P3. Ruumi oleku muudatus saadab kogu oleku kõigile.** Iga õnnestunud `change` saadab `state` objekti, mille suurus võib olla kuni 24 000 märki (state.mjs:73), kõigile 48 ühendusele (world.mjs:67). Muudatus maksab 3 krediiti, seega saab neid saata umbes 17 sekundis. See tähendab kuni umbes 19 MB/s väljaminevat liiklust ühe kliendi kohta. Kui saatmispuhver on täis, `send` lihtsalt jätab sõnumi vahele (server.mjs:149) ja aeglane klient jääb olekust maha. `event` saadetakse samuti kõigile ruumidele (hits.mjs:104), mitte ainult saatja ruumile.
- Parandus: saata ainult muudetud võtmed ja ainult samas ruumis olijatele. Vahele jäetud sõnumi korral tuleb saata täisolek uuesti või sulgeda ühendus koodiga 1013.
- Valmis, kui 100 muudatust 50-baidise muudatusega tekitavad kokku alla 100 kB väljaminevat liiklust kahe vaatleja kohta.

**1.6 P3. Telefoni identiteetide ja korterite tabel kasvab ilma piirita.** Iga `phone.hello` ilma kehtiva tokenita lisab uue rea `phone_ids` tabelisse (messages.mjs:49–56). Ühenduste loomise kiirus pole piiratud, ja kontakte pole, seega kustutatakse read alles 30 päeva pärast. Korterite piir on 20 000 (apartment.mjs:11). Ise loodud võtmetega saab need ära kasutada ja siis ei saa enam keegi korterit osta.
- Parandus: piirata uusi identiteete IP kohta tunnis. Korter lubada luua alles pärast mängusisest tasu ja seda piirata identiteedi kohta.
- Valmis, kui test teeb 100 tühja hello'd ühelt IP-lt ja tabelisse lisandub kõige rohkem piiri jagu ridu.

**1.7 P3. Maa-ameti ja Overpassi päringud käivad läbi serveri.** `/photo` ja `/atlas` laadivad iga tundmatu tile'i ülesvoolust (geo.mjs:190–194). Vahemälus hoitakse 160 kirjet (geo.mjs:142–149) ja samaaegsete päringute piir on 160 (server.mjs:52). Lubatud piirkonnas on üle miljoni erineva fototile'i, seega saab vaenulik klient panna serveri ülesvoolu päringuid tegema. Pikemas plaanis võib Maa-amet serveri IP blokeerida. `/live` on piiratud 5 samaaegse Overpassi päringuga (geo.mjs:163).
- Parandus: piirata IP kohta minutis ülesvoolu päringuid, mida vahemälu ei kata, näiteks 60, ja lubada ainult tile'e mängija läheduses.
- Valmis, kui 200 erinevat `/photo` päringut ühelt IP-lt teevad kõige rohkem 60 ülesvoolu päringut.

**Mis on korras (kontrollitud):**
- Staatiline serveerimine lubab ainult `[\w./-]` ja keelab `..` (server.mjs:75). `/../`, `/%2e%2e/`, `/..%2f`, `/server.mjs` ja `/.git/config` andsid kõik 404.
- `POST /snaps` kontrollib Content-Length päist ja voo suurust, 100 000 baiti (server.mjs:98–100). 200 kB päring sai 413 ja katkestatud üleslaadimine serverit maha ei võtnud. Pilt peab olema JPEG õigete algus- ja lõpubaitidega ning kuni 60 kB (photos.mjs:6–12). Kirjutada saab ainult ühenduse salavõtmega.
- innerHTML: 33 kohta 21 failis. Kasutaja teksti näitavad kohad kasutavad `esc` funktsiooni (bank.js:56 ja 62, stats.js:47, stop-times.js:77) või textContent'i (vestlus, telefon, üritused ja fotod ei kasuta innerHTML-i). Pokkeri jagatud lauda töödeldakse vastavalt panel.js:5 kommentaarile. Grafiti joonistatakse canvas'ele. Lingid lubavad ainult `https?:` (hud.js:517). Pistikprogrammide nimed vastavad mustrile `^[-\w]+$` (plugins.mjs:8).
- Toodangus keelab CSP inline-skriptid (deploy/Caddyfile:6). Node ise CSP päist ei saada, mis on P3 juhuks, kui keegi käitab serverit ilma Caddyta.
- Vestlus: 5 sõnumit 10 sekundi jooksul, märgid puhastatakse ja nimi võetakse serveri `p.name`-st (chat.mjs:21–25). Erasõnumid käivad serveri antud identiteedi kaudu ning teksti ei logita.
- `__proto__` võtmed ei saasta prototüüpi: `bounded()` lükkab need tagasi ja JSON.parse loob need tavaliste omadustena.

## 2. Vigade käsitlus ja logid

**2.1 P2. Server ei logi vigu.** Kogu serveris on 4 logirida: käivitus (server.mjs:216), kaks elevatsiooni hoiatust (elevation.mjs:22, 32) ja pistikprogrammi vahelejätmine (plugins.mjs:12). HTTP käsitleja püüab kinni iga erandi ja vastab 404 ilma logita (server.mjs:83). Seepärast näeb katkine tile, vigane `readFile` või kood, mis viskab erandi, välja nagu puuduv fail. Sõnumikäsitleja vea korral (1.1) jääb journalisse ainult virn, ilma välja nime ja ühenduse id-ta.
- Parandus: üks väike `log(kind,fields)` funktsioon, mis kirjutab JSON-ridu stdout'i: tõrked (500 ja viga), käsitleja vead (väli, mängija id, ilma sisuta), ühenduse avamine ja sulgemine koos koodiga ning tagasilükatud ühendused (täis, vale Origin). Tundmatu tee vastab endiselt 404, aga erand vastab 500 ja jõuab logisse. Sõnumi sisu ja erasõnumite teksti ei logita.
- Valmis, kui test, mis teeb vigase tile-päringu, saab 500 ja stdout'is on üks `{"kind":"http-error"}` rida. 1.1 testi järel peab olema logis `handler-error` koos välja nimega.

**2.2 P2. Ühe konksu viga peatab kliendi mängu jäädavalt.** `runFrame` kutsub kõik kaadrikonksud ilma try'ta (game.js:49). `loop` kutsub `requestAnimationFrame` alles lõpus (main.js:159). Kui üks konks viskab erandi, jääb pilt seisma ja mängija ei saa ühtegi teadet. Globaalset `error`- ega `unhandledrejection`-käsitlejat pole. Kliendis on 60 tühja `catch{}` plokki 29 failis.
- Risk, mida ma ei kontrollinud: ruumi olek ja `event`-sõnumid jõuavad teiste klientideni. Pistikprogrammi ruumi oleku kohta tagastab `validState` alati true (state.mjs:89). Kui mõni konks loeb sealt ootamatu tüübi, võib ühe kliendi saadetud olek külmutada kõik selles ruumis olijad.
- Parandus: kutsuda `requestAnimationFrame` enne `runFrame`'i. Iga konks käivitada try/catch'iga, mis lülitab vea korral ainult selle konksu välja ja näitab mängijale lühikest teadet. Vea teatega saata ka serverile (`{clientError}`, ainult pistikprogrammi nimi ja rida, piiratud sagedusega).
- Valmis, kui `?test` režiimis viskab konks järjest erandeid ning kaadriloendur kasvab ikka ja HUD näitab teadet.

**2.3 P3. Taasühendus.** Pärast katkestust proovib klient uuesti ühendada fikseeritud 1200 ms järel, juhuslikku hajutust kasutamata (net.js:34). Pärast serveri taaskäivitust ühendavad kõik 48 mängijat sama hetkega. *B1370: ebaõnnestunud katsed ootavad 1,2 s kahekordistudes kuni 30 s, 30 % hajutusega.* Sõnumi töötlemise viga (`JSON.parse` net.js:39) katkestab ainult selle sõnumi.
- Parandus: viivitus 1–2 s, millele lisandub juhuslik osa, ja edasised katsed eksponentsiaalselt kuni 15 s.

## 3. Testid

**3.1 P2. apartment.test.mjs jääb koormuse all rippuma.** Üksi kestab test 1,0 s. Kui samal ajal töötas 8 CPU-d koormavat tsüklit, jäi kuuest katsest kaks rippuma, kuni katkestasin need 60 s järel.
- Põhjus: rida :92 ootab vastust kujul `for(;;){…await once(socket,'message')…}`. Server saadab iga 66 ms järel `players` sõnumi (server.mjs:207–214). Vendoritud ws edastab koos saabunud sõnumid järjest ja sünkroonselt (server/ws/lib/websocket.js:683). Kui `players` ja korteri vastus saabuvad koos, püüab `once()` kinni ainult esimese ja vastus läheb kaotsi. 20 sekundi pärast testi aeg saab otsa. Server peatatakse ainult õnnestunud teekonnal (:94, :107, :111) ja `t.after`-is pole `server.kill` käsku (:84 kustutab ainult ajutise kausta). Seepärast hoiavad elus olev alamprotsess ja socket faili lahti.
- Kõrvaltõend: masinas töötab 29 orvuks jäänud `node server.mjs` protsessi kustutatud worktree'dest. Viiel neist on keskkonnamuutuja `APARTMENT_DB=/tmp/touks-flat-*`. Neid ma ei tapnud, sest need ei ole minu käivitatud.
- Parandus: kohe pärast spawn'i `t.after(()=>{socket?.terminate();server.kill('SIGKILL')})`. Kõik sõnumid koguda ühe kuulajaga massiivi ja oodata tingimust tähtajaga, nagu teevad `settle` ja `wait` failis ws-dispatch.test.mjs:22–29. Port lugeda stdout'ist alles siis, kui `/localhost:(\d+)/` leiab vaste, mitte esimesest tükist (:87).
- Valmis, kui 10 järjestikust käivitust 8 koormava tsükliga kõrval lõpevad kõik alla 5 s. `pgrep -f APARTMENT_DB` peab pärast seda andma tühja tulemuse.

**3.2 P3. Sama riskantne muster mujal.** Seitse testifaili käivitavad server.mjs-i (kõik `PORT=0`). Kõik loevad pordi esimesest stdout'i tükist. away.test.mjs:42–50 kasutab 200–1100 ms ootusi, kui `AWAY_MS=900`, ja sõltub seetõttu koormusest. server.test.mjs:94–96 ootab fikseeritud 600 ms. rob.test.mjs ja ws-dispatch.test.mjs on hea eeskuju.
- Parandus: üks `tests/serve.mjs` abifunktsioon (käivitab serveri, loeb pordi, tapab `t.after`-is, kogub sõnumeid, pakub `wait(check,ms)` ja `settle` funktsioone), mida kõik seitse kasutavad.
- Valmis, kui `grep -l "spawn(process.execPath,\['server.mjs'" tests/*.test.mjs` leiab ainult abifunktsiooni ja testides pole enam ühtegi fikseeritud ootust.

**3.3 P3. Katvus.**
- Kogu komplekt: 827 testi, kõik läbisid, 10,5 s paralleelselt. Kõik 163 faili ükshaaval: 42,8 s.
- Aeglaseimad failid: server.test.mjs 5,3 s, away 3,8 s, transit-plan 1,6 s, fists 1,3 s.
- Päris socket'i kaudu testitakse 11 välja 25-st: ping, pos, chat, phone, toggleChill, change, dm, event, strike, rob, apartment.
- Ainult reeglimoodulite kaudu või üldse mitte testitakse 14 välja: air, pickup, wealth, fallen, candle, math, gather, seaboss, election, build, like, pop, spray, contact.
- HTTP-st testitakse ainult `/healthz`, `/`, `/plugins` ja `/tile` (server.test.mjs:15–32). Testimata on `POST /snaps`, `/snaps/N.jpg`, `/transit`, `/country`, `/stations`, ülejäänud tile-tüübid, 405, `..` teed ja 503 piir.
- Vaenulikku sisendit saadetakse ainult kolmel juhul: `x:'far'`, liiga suur pakett (1009) ja sõnumite tulv (1008). Seepärast jäi 1.1 märkamata.
- Parandus: fuzz-test (vt 1.1) ja üks HTTP-teekondade test.
- Valmis, kui iga `fieldOrder` välja ja iga HTTP-teekonna kohta on vähemalt üks päris serveri vastu jooksev test ja kogu komplekt kestab paralleelselt ikka alla 15 s.

**3.4 P3. Kvaliteet.** 10 regulaaravaldisega väidet 5 failis loevad lähtekoodi teksti, mitte käitumist (näiteks name-store.test.mjs:34–41, hook-order.test.mjs:16). Need purunevad ümbernimetamisel. 8 failis on 16 setTimeout-ootust. Andmebaasid on igal pool `:memory:` või ajutine kaust, seega jagatud faile pole.

**3.5 P3. tests/check.mjs.** Fail on 458 rida pikk. Playwright avab kaks Chromiumi lehte ja kasutab 8 fikseeritud `waitForTimeout` ootust. `QUICK=1` lõpetab varem (:67). Koristus on korras (:458). Faili ei käivitata ühegi workflow'ga ja selle kestust pole dokumenteeritud. README.md:283 kirjeldab ainult käivitamist.
- Parandus: kirjutada README-sse tüüpiline kestus ning jooksutada CI-s `QUICK=1` varianti, vt 5.1.

## 4. Sõltuvused

**4.1 P1. Vendoritud ws 8.22.2 on haavatav.** `npm audit` (package.json nimetas ws 8.22.2 ja three 0.182.0) leidis ühe kõrge raskusega vea: GHSA-37g9-w4hg-h9qr, „Memory exhaustion DoS via unbounded automatic pong responses”, CVSS 7.5, mõjutab versioone `>=8.0.0 <8.23.0`. Parandus on versioonis 8.23.0, viimane versioon on 8.23.3. Server kasutab vaikimisi automaatset pong-vastust.
- Tõend: server/ws/package.json:3, README.md:285.
- Parandus: asendada server/ws versiooniga 8.23.3, kopeerides `lib/`, `wrapper.mjs` ja `LICENSE` npm-i paketist ning uuendades README rida.
- Valmis, kui `npm audit` sama package.json-iga annab 0 haavatavust ning ws-dispatch.test.mjs ja server.test.mjs läbivad.

**4.2 P3. three r182.** Viimane versioon on 0.187.0. Auditis haavatavusi ei ilmnenud ja tegemist on brauseriteegiga, mis ei käsitle võõrast sisendit, seega uuendamine pole kiire.

**4.3 P2. Uuendamise kord puudub.** package.json-is pole `dependencies` ega `engines` välja. Seepärast ei näe `npm audit` ega Dependabot vendoritud teeke. Kohalikud testid jooksevad Node v26.15-ga, toodang aga `node:22-alpine` peal (deploy/Dockerfile:1). README.md:7 nõuab vähemalt versiooni 22.13. Host ehitab pildi `--network=none` lipuga (release.sh:26) ja Dockerfile ei tõmba baaspilti uuesti. Seega jääb Node'i turvaparandustest maha kohalik vahemälus olev `node:22-alpine`.
- Parandus: (a) lisada package.json-i `"engines":{"node":">=22.13 <23"}` ja jooksutada CI-s testid Node 22-ga. (b) Kinnitada Dockerfile'i baaspilt digest'iga ja uuendada seda kord kuus (`docker pull`, uus digest, deploy). (c) Lisada `tools/vendor-audit.mjs`, mis loeb vendoritud versioonid ja käivitab `npm audit` ajutises kaustas. Seda jooksutada kord nädalas CI ajastatud töös.
- Valmis, kui CI ajastatud töö raporteerib vendoritud teekide haavatavused ja Dockerfile'is on `node:22-alpine@sha256:…`, mille vanus ei ületa 35 päeva.

## 5. Juurutus

**5.1 P2. Deploy toimub ilma testideta.** Workflow (.github/workflows/deploy.yml) ainult registreerib juurutuse ja kontrollib pärast seda `/healthz`, `/` ja `/plugins` (:43–47). Teste ei jooksutata, ka mitte `npm test`. deploy/README.md:11 ütleb „Tests run locally”. Host juurutab iga main'i commit'i 70–75 sekundi jooksul (touks.timer).
- Parandus: lisada workflow `test.yml` (push ja PR), mis käivitab `node --test tests/*.test.mjs` Node 22-ga. Host peaks juurutama ainult commit'i, mille kontroll on roheline. release.sh võiks lisaks juurutuskirjele kontrollida ka `check-runs` olekut. Hiljem lisada CI-sse `QUICK=1 node tests/check.mjs`.
- Valmis, kui commit, mille test kukub, ei jõua live'i ja `/healthz` jääb eelmise SHA peale.

**5.2 P2. Püsiandmeid ei varundata.** Docker'i köites `touks_graffiti` (deploy/README.md:7) on graffiti, fotod, matemaatika tulemused ja Prangli omanik, üritused, ehitised, valimised, telefonisõnumid ja identiteedid ning korterid (APARTMENT_DB). Varundamist pole kusagil kirjeldatud ja köide asub ühel Swarmi sõlmel.
- Parandus: luua öine `sqlite3 … ".backup"` või `VACUUM INTO` töö mõlema faili kohta hosti teisele kettale või välisesse kohta, hoida 14 päeva versioone ja dokumenteerida taastamine deploy/README.md-s. Telefoni tabelites on `secure_delete=ON`. Varukoopiad tuleb seega hoida krüpteeritult ja kustutada 30 päeva järel, nagu sõnumidki.
- Valmis, kui hostis on viimase 24 tunni varukoopia ja proovitaastamine ajutisse konteinerisse annab sama `SELECT count(*)` tulemuse iga tabeli kohta.

**5.3 P3. Taaskäivitus kaotab mälus hoitava oleku ja kestab kauem, kui peaks.** Uuendus on `start-first`. Node töötab konteineris PID 1-na ja SIGTERM-i käsitlejat pole (server.mjs). Docker ootab seetõttu stop grace period'i (vaikimisi 10 s) ja saadab siis SIGKILL-i.
- Kaovad: ruumide olek (sõidukid, kastid, kopter, pokkerilaud, server.mjs:148), pakettide ja politseivarustuse register (:130), käimasolevad röövid (:133), rikkuse edetabel (:146), langenute raamat ja küünlad (:147), meriröövli jooks (:118, seaboss.mjs:8 ühineb uuesti täis HP-ga), pooleli olevad matemaatikavoorud (math.mjs:18), fotode salavõtmed ja vestluse limiidid.
- Säilivad: kõik SQLite'i tabelid.
- Parandus: SIGTERM-i korral saata kõigile `{restart:true}`, sulgeda socket'id koodiga 1012 ja `db.close()`, seejärel `process.exit(0)`. Klient kuvab „Server uueneb” ja ühendab hajutusega uuesti (2.3).
- Valmis, kui `docker stop` kestab alla 2 s ja klient näitab teadet.

**5.4 Mis on korras.** Workflow'l on ainult `contents: read` ja `deployments: write` õigused ning tal pole SSH-võtit. Host loeb GitHubi ainult lugemisõigusega ja ehitab pildi git archive'ist. Konteiner töötab kirjutuskaitstud juurfailisüsteemiga ja kõik capabilities on eemaldatud. Saladusi rakenduses pole: telefoni tokenid ja korteri võtmed salvestatakse ainult räsina ja `REVISION` kontrollitakse mustriga (server.mjs:80). Tagasipööramine on dokumenteeritud (deploy/README.md:17).

## Ettepanekud backlogi

| # | Pealkiri | Prioriteet | Kirjeldus | Failid |
| --- | --- | --- | --- | --- |
| 1 | Vigane sõnum ei peata serverit | P1 | try/catch dispetšeris, võtmeväärtuste tüübikontroll, uncaughtException logi; fuzz-test 25 väljale | server.mjs, server/msg/position.mjs, server/msg/hits.mjs, public/boat-rules.js, tests/ws-fuzz.test.mjs |
| 2 | ws 8.23.3 (GHSA-37g9-w4hg-h9qr) | P1 | Vahetada vendoritud ws 8.22.2 välja, uuendada README ja jooksutada socket'i testid | server/ws/, README.md |
| 3 | Serveri vealogi JSON-ridadena | P2 | HTTP 500 ja vealogi, käsitleja vead välja nimega, ühenduste avamine ja sulgemine, sisu ei logita | server.mjs |
| 4 | Testid CI-s enne juurutust | P2 | test.yml Node 22-ga; host juurutab ainult rohelise commit'i | .github/workflows/, deploy/release.sh, deploy/README.md |
| 5 | Andmebaaside öine varukoopia ja taastamise proov | P2 | VACUUM INTO graffiti ja apartments, 14 päeva, krüpteeritud; taastamisjuhis | deploy/, deploy/README.md |
| 6 | Hääl, maatükk ja üritus telefoni-id külge, mitte nime | P2 | Nimevahetusega ei saa mitu korda hääletada ega võõrast üritust tühistada | server/election.mjs, server/build.mjs, server/events.mjs, server/math.mjs, server/photos.mjs, server/msg/*.mjs |
| 7 | Snapshot'i hüppe piirang serveris | P2 | Maksimumkiirus snapshot'ide vahel, teadaolevad erandid; teleport + võtmine annab „far” | server/msg/position.mjs, public/away-rules.js |
| 8 | Ühenduste piirang IP kohta | P2 | 4 ühendust ja 10 uut minutis IP kohta, X-Forwarded-For Caddy tagant | server.mjs |
| 9 | apartment.test.mjs ei ripu koormuse all | P2 | Kõigi sõnumite kogumine, tähtajaga ootamine, t.after kill; ühine tests/serve.mjs | tests/apartment.test.mjs, tests/serve.mjs, 6 serveritesti |
| 10 | Kaadritsükkel elab üle konksu vea | P2 | rAF enne runFrame'i, vigane konks lülitatakse välja, teade mängijale | public/game.js, public/main.js |
| 11 | Node'i versioon ja baaspildi uuendamise kord | P2 | engines, Dockerfile digest'iga, igakuine pull, iganädalane vendoritud teekide audit | package.json, deploy/Dockerfile, tools/vendor-audit.mjs |
| 12 | Sujuv seiskamine ja hajutatud taasühendus | P3 | SIGTERM, sulgemiskood 1012, teade, taasühendus hajutusega kuni 15 s | server.mjs, public/net.js |
| 13 | Ruumi muudatus saadab vahe ainult samasse ruumi | P3 | Liiklus väheneb, `event` jõuab ainult samasse ruumi, vahele jäänud sõnumi korral täisolek | server/msg/world.mjs, server/msg/hits.mjs, public/net.js |
| 14 | Foto- ja atlasetile'ide ülesvoolu piirang IP kohta | P3 | Kuni 60 vahemälust mööduvat päringut minutis IP kohta | server.mjs, server/geo.mjs |
| 15 | Telefoni-id ja korterite loomise piirang | P3 | Uued identiteedid ja korterid piiratud IP ja identiteedi kohta | server/messages.mjs, server/apartment.mjs, server/msg/social.mjs |
| 16 | HTTP-teekondade ja 14 sõnumivälja socket'i testid | P3 | Iga fieldOrder välja ja teekonna kohta üks päris serveri vastu jooksev test | tests/ |
| 17 | Lähtekoodi regulaaravaldiste testid käitumistestideks | P3 | 10 väidet 5 failis loevad koodi teksti; asendada käitumise kontrollidega | tests/name-store.test.mjs, tests/hook-order.test.mjs |
