# Mängutsükli ülevaatus B1052: kaadri aeg, interpolatsioon ja üleminekud

19.12.2026 · [9a7679a](https://github.com/lihtsaltrobi/suur_touksivargus/tree/9a7679a)

Mängutsükkel on heas seisus. Kaadri aeg on piiratud 1–75 ms vahele. Kõnd jookseb fikseeritud 120 Hz sammuga ja kaadri ning sammu vahelt joonistatakse interpoleeritud asend. Sõidukid jagavad pika kaadri kuni 1/120 s sammudeks. Kaamera vedru on täpne iga kaadri pikkuse juures. Üle 40 faili kasutab juba kuju `1-Math.exp(-k*dt)`. Ülevaatus leidis 15 failis 16 kohta, kus tulemus sõltus kaadrisagedusest: neli kaadripõhist lerp'i ilma `dt`-ta, kolm kaadripõhist pööret, kaks kokkupõrke pidurdust `speed*=.7` iga kaadri kohta ja seitse `min(1,dt*k)` silumist suure k-ga. Rattavedru näiteks hüppas 30 Hz juures ühe kaadriga kohale ja oli 144 Hz juures viiendiku võrra aeglasem kui 60 Hz juures. Kõik need on selles reas parandatud. 60 Hz juures käituvad nad nagu enne.

Võrgus oli kaks viga, mis on samuti parandatud. Asukohasõnumi aja märkis 60 ms taimer, mitte kaadri aeg. Seetõttu kõikus 10 m/s liikuva 30 Hz saatja kiirus teiste ekraanil 5,6 ja 11,1 m/s vahel. Teine viga oli teleportatsiooni lävi 60 m/s, mis jäi alla kiireima auto (72 m/s) kiiruse, nii et paar hilinenud paketti pani kiire auto hüppama. Suurim avatud teema on interpolatsiooni viivitus. 100 ms on lühem kui ahel saatja taimer (60 ms) + serveri saatetsükkel (66 ms) + kaks võrgulõiku. Internetis on teiste mängijate kuju seetõttu enamasti ekstrapoleeritud, mitte interpoleeritud (järelrida R1). Üleminekud on ajapõhised ja korras. Erand on löögipeatus, mis jätab kaadrid joonistamata, kuigi aeg jookseb edasi (R4).

## Kuidas kontrollisin

Lugesin läbi tsükli (public/main.js, public/game.js), kõnni ja sõidukite sammu (foot-clock.js, motion.js), kaamera (view.js, camera-follow-rules.js, camera-blend.js), võrgu (net.js, interp.js, sync.js, police-play.js, server.mjs saatetsükli ja server/msg/position.mjs) ning aegluubi, löögipeatuse ja laadimisekraani (slowmo.js, hitfx.js, loading.js). Kaadrisagedusest sõltuvaid kohti otsisin regexiga kogu kaustadest public/ ja public/plugins/ järgmiste mustrite järgi: `x*=0.9`, `lerp(…,0.1)`, `+=(b-a)*c` ilma dt-ta, `Math.min(1,dt*k)`, `Math.random()<p`, kaadriloendurid ja `rotation+=c`. Iga leiu vaatasin kontekstis üle. Juhuslikkus on kõikjal taimeriga piiratud (care.js:83, hitch.js:102, police-play.js:377, tourists.js:71) või kujul `1-exp(-r*dt)` (ambience.js:66), nii et sealt vigu ei leidnud. Mõõtmiseks käivitasin iga parandatud reegli 30, 60 ja 144 Hz juures sama aja jooksul (tests/game-loop.test.mjs). Brauserit ja serverit ei käivitanud.

Allikad:
- Glenn Fiedler, „Fix Your Timestep!“ (gafferongames.com, 2004). Fikseeritud samm koos akumulaatoriga, oleku interpoleerimine renderdamisel ja „spiral of death“ kaitse kaadri aja ülempiiriga.
- Glenn Fiedler, „Snapshot Interpolation“ ja „Networked Physics“ (gafferongames.com, 2014–2015). Puhver peab katma värina ja paar kaotatud paketti; ekstrapolatsioon on viimane abinõu.
- Valve, „Source Multiplayer Networking“ (developer.valvesoftware.com). `cl_interp` 100 ms 20 Hz uuenduste juures tähendab kaht snapshot'i puhvris. Üldiselt peab viivitus olema vähemalt kaks uuendusvahemikku.
- Robert Nystrom, „Game Programming Patterns“, peatükid *Game Loop* (muutuv samm vs fikseeritud samm, „play catch up“) ja *Update Method* (iga objekt saab `update(dt)`).
- Freya Holmér, „Lerp smoothing is broken“ (2023). `a=lerp(a,b,c)` kaadri kohta ja `lerp(a,b,dt*k)` sõltuvad kaadrisagedusest. Õige kuju on `a=lerp(a,b,1-exp(-k*dt))`.

Ei korda: kliendi ja serveri oleku jaotus on kirjas docs/architecture-review.md (B971) ning ridades B1620–B1633. Siin on ainult see, kuidas klient aega samm-sammult edasi viib ja teisi joonistab.

## 1. Mängutsükkel

**1.1 Korras. Muutuva sammuga tsükkel, mille füüsika on fikseeritud sammuga.** `loop` (main.js:221–235) kutsub kõigepealt `requestAnimationFrame` (B1372). Seejärel arvutab `dt=clamp((now-last)/1000, .001, .075)*G.slow` ja kutsub `runFrame(dt)`. Kõik `onFrame` konksud saavad sama `dt`. HUD jookseb `G.elapsed` järgi umbes 11 korda sekundis (main.js:227). Kohad, kus fikseeritud samm on oluline, kasutavad seda juba:
- kõnd: `footClock` (foot-clock.js:28–33) kogub aega 120 Hz tiksudeks ja jätab murdosa järgmisse kaadrisse. `pose()` joonistab viimase tiksu eelse ja järgse asendi vahepealse asendi. See on täpselt Fiedleri „free the physics“ pluss oleku interpolatsioon (B1341, B1342).
- sõidukid: `controls()` ja `car()` jagavad kaadri kuni 1/120 s sammudeks (motion.js:89, 118, 257). See on Fiedleri „semi-fixed timestep“ (B1113). Test tests/frame-rate.test.mjs kontrollib 30, 60 ja 240 Hz.
- ragdoll: 60 Hz sammud vanuse järgi, kuni 78 sammu (physics.js:215).

Nystromi järgi on see õige valik mängule, kus enamik objekte on kosmeetiline ja ainult mängija liikumine peab olema täpne. Täielikku fikseeritud sammuga ümberkirjutust ei soovita: see muudaks ligi 300 konksu, aga ei parandaks midagi, mida eespool loetletud kohad juba ei kata.

**1.2 Korras. Pikk kaadri vahe ja taustal olev vaheleht.** Ülempiir 75 ms tähendab, et alla 13 kaadri sekundis jookseb mäng aeglasemalt, kuid ei lähe „spiral of death“ olukorda (Fiedler). Taustal seiskub `requestAnimationFrame`, `G.elapsed` jääb seisma ja esimene kaader pärast naasmist on 75 ms pikk. Serveri kella järgi jooksvad asjad (liiklus, bussid, trammid, kellaaeg) hüppavad tagasi tulles õigesse kohta. Nende ajakava sõltub ainult kellast, nii et see on õige käitumine. 60 ms asukohataimer (net.js:187) jookseb taustal edasi, kuid brauser aeglustab selle umbes ühe korrani sekundis. Server märgib sellise mängija eemalolijaks (server.mjs:572).

**1.3 P2. Mängus on kaks kella ja aegluubi ajal liiklus ei aeglustu.** `G.slow` korrutab ainult kaadri `dt`-d (main.js:224). `town.update` saab aga `net.now()/1000` (main.js:183), mille järgi jooksevad tänavaautod, jalakäijad, bussid ja trammid (city.js:594 ja road-art.js). Aegluubis aeglustuvad mängija, varjud ja killud, aga liiklus sõidab täiskiirusel edasi. See on vastuolus README ja slowmo.js:1–3 lubadusega „the traffic, the people … slow together“. Parandus vajab vaatekella nihet ja hilisemat järelejõudmist, nii et see on järelrida R3.

**1.4 P3. Löögipeatus jätab kaadrid joonistamata, kuigi simulatsioon jookseb edasi.** `G.stop=performance.now()+60` (hitfx.js:79, hitfx-rules.js:20) jätab joonistamise vahele (main.js:230), aga `runFrame` töötab edasi. 60 ms pärast hüppab pilt 60 ms jagu edasi. Mängija näeb seda kui tahtlikku tõrget, mitte kui külmutatud hetke. Tavaliselt peatab hit-stop korraks aja. Siin saaks kasutada aegluubi mehhanismi: 60 ms jooksul `G.slow≈0,05`. See on järelrida R4.

**1.5 P3. Kaamera raputus on iga kaadri jaoks uus juhuarv.** view.js:234 liidab igas kaadris kaamerale `(Math.random()-.5)*jolt`. Sumbumine on dt järgi õige (view.js:235), aga 144 Hz juures väriseb pilt tihedamalt ja sumisevamalt kui 30 Hz juures. Parandus oleks sujuv müra aja järgi, näiteks paar siinust või väärtusmüra umbes 25 Hz juures `G.elapsed`-ist. See on järelrida R5.

## 2. Kaadrisagedusest sõltumatus

Uus fail public/frame-rules.js annab neli täpset abifunktsiooni: `toward(rate,dt)=1-exp(-rate*dt)`, `rateOf(f)` (kaadripõhise lerp'i f, mis annab 60 Hz juures sama tulemuse), `linearRate(k)` (vana `min(1,dt*k)` vaste 60 Hz juures) ja `keepFor(keep,dt)=keep^(60*dt)`. Iga parandus säilitab 60 Hz käitumise täpselt (vt tests/game-loop.test.mjs).

| # | Koht (parandatud) | Mis oli valesti | Raskus |
|---|---|---|---|
| 2.1 | public/wheel-travel-rules.js:20 | Rattavedru `min(1,dt*30)` hüppas 30 Hz juures ühe kaadriga kohale ja oli 144 Hz juures viiendiku võrra aeglasem kui 60 Hz juures | P2 |
| 2.2 | public/pets.js:179–191 | Teiste lemmikloomad liikusid `+=dx*.25` igas kaadris ilma dt-ta. 144 Hz juures järgisid nad omanikku 2,4 korda kiiremini | P2 |
| 2.3 | public/plugins/ctf/index.js:132, 136 | Kantav lipp `lerp(…,.45)` ja seisva lipu pööre `+=.02` igas kaadris. 144 Hz juures pöörles lipp 2,4 korda kiiremini | P2 |
| 2.4 | public/plugins/skate/index.js:69 | Teiste rulad `lerp(q,.45)` igas kaadris | P2 |
| 2.5 | public/transit-play.js:22, public/plugins/race/index.js:157 | Kokkupõrge bussi, trammi või rivaaliga tegi `speed*=.7` iga kontaktis oldud kaadri kohta. 1/6 s kontakti jättis 30 Hz juures 17 %, 144 Hz juures 0,02 % kiirusest | P2 |
| 2.6 | public/sync.js:128 | Ilma ajatemplita kuju varulahendus `lerp(…,.45)` igas kaadris (kasutusel ainult `remote.on=false` või vana kliendi korral) | P3 |
| 2.7 | public/acts.js:240, public/vosu.js:128 | Kaadripõhine pööre `rotation+=.2`. Nüüd on see 12 rad/s ajast | P3 |
| 2.8 | public/ground-contact-rules.js:24, public/jostle.js:74, public/thief.js:128, public/grab.js:77, public/plugins/home/index.js:462, public/plugins/blocks/index.js:122 | `min(1,dt*k)`, k=8–20. 30 ja 144 Hz ajakonstandid erinesid 13 % (k=8) kuni 53 % (k=20) | P3 |

**2.9 P3, järelrida R6. Väiksema k-ga `min(1,dt*k)`.** Need kohad on camps.js:180 (2,2), cycle-pose.js:25 ja 27 (6 ja 5), daam.js:106 (3), farm-animals.js:143 (4), footing-rules.js:14 (3), road-art.js:346 (5), temper-rules.js:71 (3), flight.js:184 (1) ja maestro.js:116 (1). 30 ja 144 Hz erinevus on k=6 juures umbes 9 %, k=5 juures 7 % ja k≤4 juures alla 5 %. Mängija seda ei märka. Need võib `toward(linearRate(k),dt)` peale viia siis, kui failiga niikuinii tööd tehakse.

**2.10 Korras.** Kaamera vedru (camera-follow-rules.js:4) on täpne lahend. Suum, õlg ja raputuse sumbumine (view.js:171, 198, 235), sõidukite rool (motion.js:272), politsei peegeldused (police-play.js:104), droonid (drone.js:15–18, 143–167), sihtimine (aim.js:24–35), lean, sway ja brace reeglid kasutavad kõik `exp(-k*dt)` või alamsammu.

## 3. Teiste mängijate ja autode interpolatsioon

Ahel töötab nii. Saatja `setInterval(60)` saadab `{...p,t}` (net.js:25, 187). Server hoiab iga mängija viimast olekut ja saadab kõigi mängijate oleku iga 66 ms järel (server.mjs:567–576). Vastuvõtja paneb paketid ajatempli järgi `track()`-i (sync.js:44–49) ja joonistab ajas `net.clock()-100 ms` (interp.js:15). Kui uut paketti pole, ekstrapoleerib kuni 250 ms ja silub parandused `tau=0,1 s` järgi. Linna liiklus ei vaja võrgu interpolatsiooni, sest selle asukoht arvutatakse serveri kella järgi deterministlikult (traffic.js `sampler`, B1338). See on hea valik.

**3.1 P2, parandatud. Ajatempel oli saatmise hetk, mitte kaadri aeg.** Taimer saatis viimase kaadri asukoha, kuid märkis selle ajaks taimeri käivitumise hetke. 30 Hz saatja asukoht oli seega 0–33 ms vanem kui tempel. 10 m/s liikuva saatja nähtav kiirus kõikus 30 Hz juures 5,6–11,1 m/s, 60 Hz juures 8,3–11,1 m/s ja 144 Hz juures 9,3–10,4 m/s (test). Fiedler soovitab templiks simulatsiooni aega. Nüüd paneb main.js:226 pärast `runFrame`-i `net.stamp=net.clock()` ja taimer saadab selle (net.js:25, 187). Otsekõne `net.update()` (istumine, hüpe kohta) templiks jääb `net.clock()`, nii et see pole kunagi vanem kui taimeri eelmine sõnum. Nüüd on nähtav kiirus 30, 60 ja 144 Hz juures 0,01 m/s täpsusega õige. Taustal olev vaheleht saadab sama templiga paketti uuesti ja vastuvõtja jätab selle kõrvale.

**3.2 P2, parandatud. Teleportatsiooni lävi oli kiireimatest sõidukitest madalam.** `fast=60` m/s (interp.js) tähendas, et Sport (72 m/s, motion.js:25) või reaktiivlennuk (68 m/s, plane-rules.js:7) taaskäivitasid 0,3 s pakettide vahe järel jälje ja hüppasid paigast. Nüüd on lävi 100 m/s. Tõeline teleport (50 m 60 ms jooksul) hüppab endiselt.

**3.3 P1, järelrida R1. 100 ms viivitus on ahela jaoks liiga lühike.** Ajatempel on saatja sünkroniseeritud kell, seega peab joonistamise ajaks T=now−100 olema kohal pakett, mis saadeti pärast T-d. See eeldab, et L(saatja→server) + ootamine serveris (0–66 ms) + L(server→vastuvõtja) + saatmisvahe (60 ms) ≤ 100 ms. See kehtib ainult siis, kui mõlemad võrgulõigud ja ootamine kokku jäävad alla 40 ms. Tavalises internetis (20–40 ms kumbki suund) jääb T enamasti viimasest paketist hilisemaks ja interp.js:22–27 ekstrapoleerib. See ei ole siis enam interpolatsioon, vaid dead reckoning: peatudes ja pöörates sõidab kuju üle ja tõmmatakse tagasi. Valve kasutab vähemalt kaht uuendusvahemikku pluss võrguviivitust. Fiedleri järgi peab puhver mahutama värina ja ühe-kaks kaotatud paketti. Politsei peegeldused kasutavad juba 150 ms (police-play.js:66). Lisaks lööb 60 ms saatmine ja 66 ms edasisaatmine taktist välja. Server hoiab ainult viimast paketti, nii et umbes iga 11. pakett kirjutatakse üle enne edasisaatmist ja tekib 120 ms auk.

**3.4 P3, osa R1-st. Kellanihe hüppab.** `synced` (net.js:87) võtab viimase kuue pingi kiireima tulemuse ja muutub hüppeliselt, kui tuleb kiirem ping. Kõigi jälgede T nihkub selle võrra (mõni ms) ja `tau` silub selle ära. Parem oleks nihet muuta aeglaselt, näiteks kuni 1 ms 100 ms kohta.

**3.5 P3, järelrida R2. Kaaslased ei kasuta interpolatsiooni.** Teiste lemmikloomad (pets.js:183–191), kantav CTF lipp (ctf:132) ja rula (skate:69) järgivad viimast toorest paketti. Omaniku kuju joonistatakse aga 100 ms tagapool (sync.js:49). Loom, lipp või laud on omanikust 100 ms pluss võrguviivituse jagu ees: 7 m/s juures umbes meetri.

**3.6 Korras.** `track.step` järgib kõigepealt puhvri ennustatud liikumist ja sulgeb ülejäänud vahe eksponentsiaalselt (interp.js:49–60). Nurk keeratakse lühemat teed pidi, duplikaadid ja vanad paketid jäetakse kõrvale ning teleport hüppab. Kõik see on testitud (tests/interp.test.mjs).

## 4. Üleminekud

**4.1 Korras. Kaamera režiimivahetus** (camera-blend.js:13–37) libiseb ajapõhise smoothstep'iga 0,5 s jooksul ja istudes või väljudes 0,8 s jooksul. Üle 15 m hüppe (uks, ärkamine, film) korral ei libise. 75 ms kaadri juures liigub 72 m/s auto 5,4 m, seega jääb lävi alati kaugele.

**4.2 Korras. Kaamera järgimine** on täpne vedru (camera-follow-rules.js:4). Seina juures tõmmatakse kaamera kohe sisse ja lastakse `exp`-iga välja (camera-follow-rules.js:13).

**4.3 Korras. Laadimine ja hüpped.** Kaugel hüppel katab laadimisekraan pildi, kuni plaadid on valmis (loading.js:42–56), ja `G.stop` hoiab joonistamise kinni. Teiste ekraanil hüppab sinu kuju teleportatsiooni lävest kaugemale kohe (3.2).

**4.4 P3. Löögipeatus**, vt 1.4.

## 5. Selles reas parandatud

- public/frame-rules.js (uus): `toward`, `rateOf`, `linearRate`, `keepFor`.
- 2.1–2.8: 16 kohta 15 failis, 60 Hz juures sama tulemusega.
- 3.1: main.js:226, net.js:25 ja 187.
- 3.2: interp.js:15 `fast=100`.
- Testid: tests/game-loop.test.mjs, 7 testi. Iga reegel jookseb 30, 60 ja 144 Hz juures sama aja (1/6 s) ning tulemused erinevad alla 1e-9. 60 Hz tulemus võrdub vana kaadripõhise valemiga ja test näitab, et vana valem andis eri sagedustel eri tulemuse. Kiiruse test kontrollib 10 m/s saatjat 30, 60 ja 144 Hz juures.

## 6. Järelread

- **R1. Teiste mängijate puhver kohandub võrgu viitega (P1).** Igale `track`-ile lisatakse vastuvõtul mõõtmine `net.clock()-t` (saabumise viivitus). `behind` võetakse viimase umbes 40 paketi 95. protsentiilist pluss üks saatevahemik, piiridega 100–300 ms, ja seda muudetakse aeglaselt (kuni 10 % sekundis), et T ei hüppaks. Kellanihe `synced` muutub aeglaselt (3.4). Saatja ja serveri takt seotakse omavahel: näiteks saadab klient iga 66 ms järel või edastab server `pos`-i kohe. `window.test.interp` peab näitama ekstrapoleeritud kaadrite osa ja `behind` väärtust. Valmis, kui `net.lag={ms:50,jitter:30}` (B916 test-konks) juures on ekstrapoleeritud kaadreid alla 5 % ja seisma jääv kuju ei sõida üle 0,3 m.
  **Tehtud B1634-s.** Iga mängija jälg mõõdab uue paketi vanust saabumisel (viimased 40), viivitus on 95. protsentiil pluss üks 66 ms takt, 100–300 ms, muutub kuni 0,1 ms millisekundis ja joonistatav aeg ei lähe kunagi tagasi (interp.js `buffer`, `draw`). Kellanihe liigub kiireima pingi poole kuni 1 ms 100 ms kohta (clock-sync.js). Takti jaoks jääb saatja 60 ms peale, sest siis toob iga serveri takt uue paketi; server hoiab ülekirjutatud paketi alles ja saadab selle järgmises teates kaasa (`p.was`, interp.js `missed`), nii et 120 ms auke enam pole. `window.test.interp` näitab `delay`, `extrapolatedShare`, `frames`, `players` ja `offset`. Simulatsioon (tests/interp-buffer.test.mjs, 50±30 ms mõlemas suunas): ekstrapoleeritud kaadreid 97 % asemel 1–2 %, keskmine viga 7–8 cm asemel alla 1 cm, peatuse ülesõit kuni 1,5 m asemel kuni 0,13 m.
- **R2. Lemmikloom, CTF lipp ja rula järgivad omaniku interpoleeritud asendit (P3).** sync.js ekspordib juba `tracks`. Kaaslane joonistatakse `tracks.get(id).shown` järgi või oma `track()`-iga, mis kasutab sama `q.t`-d, mitte toore `q.x/v.x` järgi. Valmis, kui 7 m/s jooksva omaniku ja tema looma vahe ei sõltu võrguviivitusest.
- **R3. Aegluubis aeglustuvad ka liiklus, jalakäijad ja ühistransport (P2).** main.js:183 annab `town.update`-ile vaatekella `net.now()/1000-lag`. Aegluubi ajal kasvab `lag` `(1-G.slow)*dt` võrra ja pärast seda makstakse see umbes ühe sekundi jooksul tagasi (kuni 1,5× kiirusega). Kokkupõrked liiklusega peavad kasutama sama vaatekella. Valmis, kui aegluubi tipus liigub tänavaauto ekraanil `G.slow` kiirusega ja 2 s pärast on ta jälle ajakava järgi.
- **R4. Löögipeatus peatab aja, mitte joonistamise (P3).** hitfx.js:79 seab `G.stop` asemel 60 ms jooksul `G.slow≈0,05` (slowmo.js mehhanism, ainult oma ekraanil, ei lähe võrku). main.js:230 `G.stop` jääb laadimisekraanile. Valmis, kui pärast lööki ei hüppa pilt 60 ms jagu edasi.
- **R5. Kaamera raputus on ajas sujuv müra (P3).** view.js:234 juhuarvu asemel arvutatakse nihe `G.elapsed`-i funktsioonina (paar siinust või väärtusmüra umbes 25 Hz juures), amplituud jääb samaks. Valmis, kui 30 ja 144 Hz raputuse spekter on sama (puhas reegel, test).
- **R6. Ülejäänud `min(1,dt*k)` silumised frame-rules.js peale (P3).** Kohad on loetletud punktis 2.9. Kasu on väike, nii et need võib teha koos teiste muudatustega samades failides.
