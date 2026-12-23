# Arhitektuuri ülevaatus B971: kes otsustab mängu olekut

19.12.2026 · [3e35422](https://github.com/lihtsaltrobi/suur_touksivargus/tree/3e35422) · jätkab rida B917

See dokument kaardistab mängu oleku ja näitab, kes seda praegu otsustab: brauser või server. Samuti vaatab see, kus saab petta, kus mängijate vaated lähevad lahku ja kuhu tuleks liikuda. Moodulite piire käsitleb [structure-review.md](structure-review.md), sisendi kontrolli, logisid, teste ja juurutust [practices-review.md](practices-review.md) ning töökorda [contributing.md](contributing.md). Neid siin ei korrata.

## Kuidas kontrollisin

Lugesin `server.mjs`, `server/msg/*.mjs` ja kõik serveri hoidlad (`server/money.mjs`, `identity.mjs`, `leap.mjs`, `state.mjs`, `scores.mjs`, `apartment.mjs`, `mob.mjs`, `seaboss.mjs` jt). Kliendi poolt vaatasin võrgukihti (`public/net.js`), rahakotti (`purse.js`), relvi ja haavu (`weapons-play.js`, `weapons.js`, `wounds.js`, `melee.js`), politseid (`police-play.js`, `chase.js`), sõidukeid (`rides.js`), liiklust (`road-art.js`), salvestust (`name-store.js`, `resume.js`), kõiki 25 minimängu kausta ning `localStorage`'i kasutust. Iga allpool toodud väide põhineb koodil. Mängu ma ei käivitanud. Kontrollimata kohad on märgitud sõnaga **kontrollimata**.

Mahud: kliendis on 847 JS-faili ja umbes 89 000 rida (ilma three.js-ita), serveris 91 faili ja umbes 8 300 rida. Server impordib 103 kliendi moodulit, enamasti `*-rules.js` reeglifaile. See on tähtis eeldus, sest sama reegel saab joosta mõlemal poolel ja serveri otsus ei vaja uut loogikat.

## 1. Lühikokkuvõte

- **Raha on juba serveris, aga teenimine on brauseri sõna.** Sularaha, pank ja laen on serveri andmebaasis identiteedi järgi (B1496, `server/money.mjs`). Brauser saadab aga lihtsalt `{money:{seq,d}}` muudatuse. Server piirab ainult suurust: kuni €2000 korraga ja €5000 tunnis (`server/money.mjs:37`, `:50–58`). Põhjust `why` server ei vaata. Umbes 41 kliendi kohta teenib raha `stats.money+=…` kaudu: taksod, tööd ja kõik minimängude auhinnad. Ostud (relvad, €75 korter, ehituse etapid, toit) on brauseri vabatahtlik lahutus.
- **Tervis, lasud ja surm on täielikult brauseris.** Laskja brauser otsustab tabamuse (`weapons-play.js:100–137`). Ohvri brauser arvutab kahju ja võib seda ignoreerida (`weapons-play.js:282`, `wounds.js:16–20`). Server kontrollib lasul ainult kaugust (`server/msg/hits.mjs:114–115`), mitte relva omamist, laskekiirust ega peatabamust. Muudetud klient saab teist mängijat relva kauguselt 50 sõnumiga sekundis tappa ja ise surematu olla.
- **Tagaotsitavus ja politsei elavad iga mängija brauseris.** Taset `w.wanted` (`main.js:113`) server ei näe. Vahistamise trahv ja konfiskeerimine on kliendi enda tehtud (`police-play.js:235–246`).
- **Varustus ja edenemine on brauseris.** Relvad, padrunid ja vest on mälus ja `sessionStorage`'is (`resume.js`). Missioonid, tööd, statistika ja kogud on `localStorage`'is mängija nime all (umbes 30 võtit). Nime järgi salvestamine tähendab, et samas brauseris sama nimega mängijad jagavad edenemist ja teise seadmesse see kaasa ei tule.
- **Sõidukeid kaitseb ainult revisjon.** Linna ruumi olekus olevaid `ride:<id>` võtmeid saab iga klient muuta või kustutada (`server/msg/world.mjs:76–93`, `server/state.mjs:89–91`). Omaniku kontrolli pole. Auto kahju arvutab juht ise.
- **Hea alus on olemas.** Identiteet (B1368), liikumise hüppevalve (B1369), serveri raha, serveri kellal jooksvad merekoll, jõuk ja poevaras ning serveri hinnaga hoidlad (kodud, talu, börs, Jasper, kindlustus, lauatöö) näitavad juba õiget mustrit: klient saadab soovi, server otsustab reegli järgi ja teatab tulemuse.
- **Vaated lähevad lahku peamiselt liikluses ja politseis.** Liiklus algab jagatud seemnest, aga kohalik ootamine (`held`) ja graafika tase muudavad autode asukohti (`road-art.js:311`, `:313`, `:193–200`). Politsei on iga tagaaetava enda simulatsioon, mida teised näevad peegeldusena (`police-play.js:110–120`).
- **Soovitatav järjekord:** B917 (asukoht, välimus, edenemine ja varustus serverisse identiteedi järgi), siis teenimise piirid põhjuse järgi, Firebase'i konto, lasud ja tervis, politsei ja tagaotsitavus, sõidukid ning lõpuks raha liigutavad minimängud. Iga samm algab varjurežiimis: server arvutab ja logib, aga ei keela veel.

## 2. Praegune seis

Lühendid: **K** klient (brauser), **S** server, **J** jagatud seeme või kell (iga brauser arvutab sama tulemuse). „Petmine” tähendab, mida muudetud klient või käsitsi saadetud sõnum suudab teha.

| Osa | Kes otsustab praegu | Kus hoitakse | Petmisvõimalus | Vaated lähevad lahku? | Kes peaks otsustama |
| --- | --- | --- | --- | --- | --- |
| Identiteet | S annab tokeni (`server/identity.mjs:30–36`) | S: `player_ids` (räsi); K: `localStorage.playerToken` (`net.js:70`, `:140`) | Ei saa võõrast identiteeti avada. Puhas salvestus annab uue identiteedi. Kontosid pole. | Ei | S + Firebase'i konto (samm 6) |
| Nimi | K, iga `pos` sõnumiga (`position.mjs:98`) | K: `localStorage.name` | Nime saab vabalt valida ja vahetada. Rikkuse tabel (`state.mjs:137–147`), jõugu auhinnad (`mob.mjs:10`) ja merekolli tabamused (`seaboss-rules.js:50`) on serveris endiselt nime järgi. | Sama nimega mängijad segunevad nendes tabelites | Nimi on ainult silt, võti on identiteet |
| Sularaha, pank, laen | S (`server/money.mjs`) | S: `money` ja `money_tabs` | Saldot saata ei saa. Seq/ack kaitseb kordamise eest. | Ei | S (jääb) |
| Raha teenimine | K: `stats.money+=n`, millest saab `{money:{d}}` (`purse.js:41–48`, `:25–27`) | S | Iga sõnum annab kuni €2000, kokku kuni €5000 tunnis (`money.mjs:37`, `:112`). `why` jäetakse kõrvale (`msg/money.mjs:37`). Umbes 41 teenimiskohta, näiteks `fares.js:79`, `jobs.js:44`, `plugins/race/index.js:166`. | Ei | S, tegevuse tulemuse järgi (sammud 5 ja 12) |
| Serveri tasud | S: `money.earn`, `adjust`, `transfer` (`money.mjs:157–191`) | S | Hind tuleb serveri reeglist: lauatöö, Jasper, kindlustus, börs, talu, sõbrad, Valge daam, poevaras, snaiper, jõuk | Ei | S (jääb, see on eeskuju) |
| Ostud kliendi hinnaga | K lahutab ise: relvad (`weapons.js:25–34`, `shop-rules.js:250–280`), korter €75 (`rooms.js:18–22`), ehitusetapid (`build.js:61–63`), toit (`foodapp.js:65`), baar | K / S rahakott | Lahutuse võib vahele jätta ja kaup jääb alles. Korteri ostul serveri `buy` raha ei võta (`server/apartment.mjs:28–34`). | Ei | S hinnaga ostusoov (sammud 4 ja 5) |
| Asukoht ja liikumine | K füüsika; S valvab hüppeid (`server/leap.mjs`) | S mälus `p`; K `sessionStorage.resume` (30 min, `resume.js`) | Kiirus on piiratud, aga seletamatu hüpe kinnitatakse 1,5 s pärast (`leap.mjs:52`, `settle`). Teleport töötab seega väikese ootega. | Interpoleerimise piires ei | K füüsika, S usutavus (samm 7) ja salvestus (samm 1) |
| Välimus, lemmikloom | K; S puhastab (`position.mjs:53`, `:84`) | K: `look`, `appearance`, `pets`, `gym` | Ainult kosmeetika | Ei | K valib, S salvestab (samm 1) |
| Edenemine: missioonid, tööd, kogud | K | K: 13 `name-store.js` võtit (`tood`, `kutse`, `salavedu`, `kogud` jne) ja umbes 17 muud nimepõhist võtit | `localStorage`'it saab vabalt muuta. Teises seadmes edenemist pole. | Ei (keegi teine ei näe) | S salvestab identiteedi järgi (samm 3), hiljem otsustab |
| Maine `rep` | K arvutab (`stats.js:19`, `:27`) | K: `tulemused` | Server kontrollib ainult vahemikku (`stats-rules.js:85`, `position.mjs:83`) ja teised näevad silti | Ei | S tegude järgi (pärast sammu 9) |
| Tänavamaine (taara) | S (`server/rep.mjs`) | S: `street_rep` | Ainult Pudeli-Enni üleandmised | Ei | S (jääb) |
| Relvad, padrunid, granaadid, vest | K (`weapons.js:17`, `pickup-rules.js:55–64`) | K mälus ja `resume`'is | Relva ja padruneid võib endale anda. Server ei kontrolli lasu `w` omamist (`state.mjs:48`). | Ei | S (samm 4) |
| Pakid (pickups) | S otsustab, kes võtab (`state.mjs:113–123`); K lisab eseme ise (`pickups.js:85`) | S mälus | Pakki ei saa topelt võtta. Sisu lisab klient ise. | Ei | S lisab sisu varustusse (samm 4) |
| Tervis | K (`main.js:98`, `wounds.js:20`) | K; `pos.health` 0–100 (`position.mjs:55`) | Kahju võib ignoreerida ja tervise 100 peal hoida | Teised näevad ohvri enda numbrit | S mängijatevahelise kahju osas (samm 8) |
| Surm ja taassünd | K (`wounds.js:21–36`, `:81–88`) | K; `pos.dead` 30 s | Surma võib vahele jätta | Ei | S (samm 8) |
| Lasud ja tabamused | Laskja K otsustab tabamuse (`weapons-play.js:63–137`), ohvri K kahju (`:282`, `weapons.js:59–64`) | – | Server kontrollib relva ulatust + 25 m ja hüppejärgset rahu (`hits.mjs:113–115`). Laskekiirust, relva omamist, padruneid ja `head:true` ei kontrollita. | Laskja ja ohver võivad tabamust eri moodi näha | S kontrollib ja arvutab kahju (sammud 7 ja 8) |
| Rusikad | S otsustab tabamuse (`fists.js` `judge`, `hits.mjs:58–103`); ohvri K lahutab tervise (`melee.js:130–142`) | S: `c.meter`, `p.struck`, `p.ko` | Löögi otsus on aus, aga ohver võib kahju ignoreerida | Ei | S ka kahju (samm 8) |
| Granaadid ja plahvatused | K viskab; S kontrollib viset ja kaitsmeaega (`state.mjs:59–78`); iga K arvutab endale kahju (`weapons-play.js:215–240`) | – | Kahju võib ignoreerida | Väike | S kahju (samm 8) |
| Tagaotsitavus | K (`police-play.js:221–227`, `chase.js:35–37`) | K mälus ja `resume`'is | Tähti saab nullida. Server ei näe neid. | Teised ei näe kellegi tähti | S (samm 9) |
| Politsei üksused | K, iga tagaaetav ise (`police-play.js:262–353`) | K; peegel teistele 5 korda sekundis (`:110–120`) | Politsei saab välja lülitada | Jah: teised näevad ainult peeglit, ohvitseri tabamus käib omanikule tagasi (`weapons-play.js:187`) | K simuleerib edasi, S otsustab tulemuse (samm 10) |
| Vahistamine ja trahv | K: trahv `min(30, raha)`, konfiskeerimine (`police-play.js:235–246`) | K / S rahakott | Vahistamise võib vahele jätta | Ei | S (samm 10) |
| Röövimine | S liigutab raha, kui mõlemad rahakotid on serveris (`hits.mjs:17–25`, `money.mjs:145–153`) | S | Teise kliendi vastuse summa usaldatakse ainult vanal teel (`hits.mjs:29–31`) | Ei | S (jääb) |
| Sõidukid: asukoht ja omanik | K kirjutab `ride:<id>` (`rides.js:396`); S kontrollib kuju ja revisjoni | S mälus (`rooms`), kaob taaskäivitusel | Võõrast autot saab liigutada, muuta või kustutada (`null`, `world.mjs:18–21`). `owner` on kliendi väide. | Revisjon hoiab ühe versiooni | S määrab omaniku ja kirjutusõiguse (samm 11) |
| Sõidukite kahju | Juhi K (`rides.js:317–337`); rehvi lasu järel juht ise (`weapons-play.js:288–291`) | `pos` ja `ride:` | Juht võib kahju ignoreerida | Väike | Juht oma sõidu ajal, S võõra kahju puhul (samm 11) |
| Isiklik auto | Ei leidnud: garaaži ega isiklikku omandit pole | – | – | – | Otsustada siis, kui funktsioon tuleb |
| Liiklus ja jalakäijad | J seeme (`road-art.js:208`, `:252`) + K kohalik ootamine | K | Mõju ainult enda pildile | **Jah**: `held` kasvab kohalikult (`road-art.js:311`, `:313`, `:349`) ja arv sõltub graafika tasemest (`:193–200`) | J kosmeetika (ei muuda). Mängu mõjutav tulemus läheb sündmusena (crash, varastatud auto). |
| – B1921 järel | Mängijate lähedal juhib iga autot ühe mängija leht (`public/shared-cars.js`), server ainult vahendab (`server/msg/cars.mjs`) | – | Lähim mängija võib autot nihutada selle enda marsruudil; kohta, raha ega ruumi olekut see ei muuda | Autod **ei**, jalakäijad jah. Autode arv lähedal ei sõltu enam graafika tasemest | – |
| Bussid, trammid, praamid | J sõiduplaan (`transit.js:77–82`), ei oota liiklust | – | Ei | Ei. Rongide (`trains-rules.js`) kella kasutust **ei kontrollinud** | J (jääb) |
| Liiklusõnnetused, varastatud autod | K kirjutab `crash:`/`ride:traffic:` ruumi olekusse (`accident.js:94`, `rides.js:240`) | S mälus | Iga klient võib kirjutada | Ei, kui kirjutamine õnnestub | S kontrollib (samm 11) |
| Kohalikud NPC-d (jõugud, kolonn, Kapajev, turistid) | K, `Math.random` või kohalik (`gangs.js:4`, `local-npcs.js:1–3`) | – | Tasud käivad kliendi teenimisena (`gangs.js:61`, `kapajev.js:75`) | Jah, igaühel oma | K kosmeetika, tasu S (samm 5) |
| – B1922 järel | Abivajajad, kahtlased tüübid, Põlva–Võru kaklus, korteež ja Kapajev: J kell ja kaardiruut ütlevad, kes kus seisab; S hoiab ainult erandeid (`public/shared-people-rules.js`, `server/msg/people.mjs`): kes kellega tegeleb, kuhu viidi, kes tabas | S mälus, kuni 400 märget, aeguvad | Lähedal olija saab tegelase kinni panna (kuni ta kohal on) või pikali lüüa. Tasu on endiselt kliendi teenimine piiridega (`earn-rules.js`) | Ei, kui lehtedel on samad tänavad ja majad | J + S erandid (jääb) |
| Serveri NPC-d | S kell: merekoll (`server.mjs:269`), maskis jõuk (`:260`), poevaras (`:336–341`); Valge daam J kella järgi, S otsustab püüdmise | S mälus | Tabamus otsustatakse kliendi asukohast ja kiiruspiirangust (`seaboss-rules.js:38–51`) | Ei | S (jääb) |
| Minigamede ruumi olek | K kirjutab `change` (`world.mjs:76–93`) | S mälus | Kuju kontrollitakse ainult `city`, `arena`, `horse` ja `poker` ruumis, muu on `true` (`state.mjs:100`). Pokkeris on laud ühine ja väljamakse võetakse sealt (`plugins/poker/index.js:268–269`). | Ei | S reeglid rahaga mängudele (samm 12) |
| Minigamede auhinnad | K (`plugins/*/index.js`, näiteks `arena:57`, `duel:82`) | S rahakott | Auhinna võib ise anda, piiriks on ainult teenimise piirang | Ei | S (samm 12) |
| Edetabelid (`scores`) | K saadab tulemuse, S kontrollib vahemikku (`scores-rules.js:3`, `:20`; `msg/scores.mjs:11–13`) | S: `scores` | Iga tulemus min ja max vahel läheb läbi | Ei | S mõõdab, kus võimalik (samm 12) |
| Matemaatikavõistlus ja Prangli | S (`server/math.mjs:47–69`) | S | Ei | Ei | S (jääb) |
| Korter | S hoiab paigutust; raha võtab K (`rooms.js:22`) | S: `apartments`; K `apartment:` võti | Korteri saab tasuta | Ei | S hinnaga (samm 5) |
| Kodud, talu, Jasper, kindlustus, börs, lauatöö, sõbrad, lugu | S | S SQLite | Hind ja tasu tulevad serveri reeglist (`estate.mjs:41–43`, `invest.mjs:46–115`, `desk.mjs:80–94`) | Ei | S (jääb) |
| Valimised, ehitised, üritused, grafiti, fotod | S, identiteedi järgi (B1368) | S SQLite | Ehituse etapi raha lahutab klient (`build.js:61–63`) | Ei | S, ka ehituse hind (samm 5) |
| Kingitused | S hinnaga, kui saatja rahakott on serveris (`msg/social.mjs:61–62`) | S | Ilma serveri rahakotita on hind 0 ja klient peaks selle ise lahutama (`gifts.js:38`) | Ei | S alati |
| Kogud (Raeapteegi riiul) | K | K: `kogud` | Vaba | Ei | S (samm 3) |
| Rikkuse edetabel | S rahakoti järgi (`contests.mjs:11–12`) | S mälus, nime järgi | Sama nimega mängija kirjutab teise rea üle | Ei | S identiteedi järgi (samm 3) |
| Langenute raamat | K ütleb „kukkusin” (`contests.mjs:21–24`) | S mälus | Võõrast nime ei saa, enda oma võib lisada | Ei | S surma järgi (samm 8) |
| Kell, päev, aastaaeg | J (`clock.js:6`, `cityEpoch`) | – | Ei | Ei | J (jääb) |

## 3. Sihtarhitektuur ühel lehel

**Põhimõte:** server otsustab kõike, mis puudutab teisi mängijaid või peab säilima. Brauser otsustab seda, mis mõjutab ainult tema enda pilti, või seda, mis teeb halba ainult talle endale. Igal reeglil on üks `*-rules.js` fail, mida jooksutavad nii klient (kohe näitamiseks) kui ka server (otsustamiseks).

**Server omab:**
- identiteeti ja kontot: tokenit ja Firebase'i UID-d, nimi on ainult silt;
- raha: saldot ja iga muutuse põhjust; teenimine tuleb serveri otsustatud tulemusest;
- varustust: relvi, padruneid, granaate, droone, vesti ja toidukorve; poe hinnad tulevad `shop-rules.js` failist;
- edenemist: missioone, töid, kogusid, statistikat ja mainet; esmalt salvestab, hiljem otsustab;
- tervist, surma ja taassündi mängijatevahelises võitluses;
- lasu ja löögi otsust ning kahju;
- tagaotsitavust, vahistamist ja trahve;
- sõidukite omanikku ja kirjutusõigust ruumi olekus;
- jagatud NPC-sid, mis jagavad auhindu (merekoll, jõuk, poevaras);
- rahaga minigamede tulemusi ja edetabelite mõõtmist;
- olemasolevaid hoidlaid: kodud, talu, börs, valimised jne.

**Klient omab:**
- joonistamist, heli, kasutajaliidest, kaamerat ja seadeid;
- oma liikumise füüsikat (server kontrollib usutavust);
- teiste mängijate silumist ja interpolatsiooni;
- kosmeetilisi NPC-sid jagatud seemnest: liiklus, jalakäijad ja kohalikud tegelased;
- politsei simulatsiooni tagaaetava enda brauseris (tulemuse otsustab server);
- enda keskkonnakahju: kukkumist, liiklusõnnetust ja vett. See teeb halba ainult endale, nii et server võtab väiksema tervise.

**Sõnumivoog:**

```
brauser                                  server
  pos {x,y,z,ride,…,t}         ──▶ hüppevalve (leap.mjs) → kinnitatud p
  soov {seq, buy|shoot|strike|          reegel *-rules.js + serveri p + serveri varustus
        job|arrest|…}          ──▶ → tulemus andmebaasi (üks tehing)
  ◀── {ack:seq, state…}                   ainult saatjale ja tema teistele vahekaartidele
  ◀── {event…}                            kõigile ruumis olijatele
```

- Klient näitab tulemust kohe (optimistlik), nagu `purse.js` praegu teeb: kinnitatud väärtus + ootel muudatused. Serveri vastus asendab selle.
- Iga soov kannab vahekaardi `seq` numbrit. Server salvestab viimase täidetud numbri (`money_tabs` muster, `money.mjs:76–88`), nii et taasühendamisel uuesti saadetud soov loeb ainult üks kord.
- Lasud: klient saadab `{shoot:{w,dir,from,t,hit?}}`. Server kontrollib relva omamist, padruneid, laskekiirust, kaugust ja suunda sihtmärgi serveris oleva asukoha suhtes (`t` järgi tagasi keritud, kuni 250 ms). Seejärel arvutab server kahju (`hitDamage`) ja saadab ohvrile `{hurt}`.

**Liikumise usutavus:** `leap.mjs` jääb aluseks. Muutused on järgmised:
- seletamatut hüpet ei kinnitata enam iseenesest 1,5 s pärast; server saadab kliendile `{pos:{held}}` ja klient hüppab tagasi;
- iga keeldumine logitakse identiteedi kaupa;
- kiirust võrreldakse kirjega `topSpeed(ride)` ainult sõidukite puhul, mida server teab olevat mängija käes (samm 11).

**Jagatud seemne kosmeetika:** liiklus, jalakäijad, ilm ja kell jäävad `J` peale. Mängu mõjutav tagajärg ei sõltu kohalikust asendist, vaid läheb serverisse sündmusena: avarii, varastatud auto, maha löödud jalakäija. Lahknemine on lubatud ainult kosmeetikas.

**Salvestusmudel:**
- Konto tekib nii: klient logib Firebase Authiga sisse ja saadab ID-tokeni. Server kontrollib allkirja Google'i JWKS-i, `aud`, `iss` ja `exp` järgi ning seob `firebase:<uid>` olemasoleva identiteediga, nagu `server/messages.mjs:4` juba ette näeb.
- Sisselogimata mäng jääb alles: identiteet on tokeni järgi nagu praegu.
- Mängija olek on samas SQLite-failis kui graffiti ja valimised, nii et öine varukoopia võtab selle kaasa.

```sql
accounts(provider TEXT, subject TEXT, who TEXT, linked INTEGER, PRIMARY KEY(provider,subject))
players(who TEXT PRIMARY KEY, name TEXT, room TEXT, x REAL, y REAL, z REAL, a REAL,
        appearance TEXT, health INTEGER, saved INTEGER, v INTEGER)
gear(who TEXT PRIMARY KEY, owned TEXT, rounds TEXT, ammo INTEGER, grenades INTEGER,
     drone INTEGER, bombs INTEGER, armour INTEGER, rev INTEGER)
progress(who TEXT, key TEXT, value TEXT, rev INTEGER, at INTEGER, PRIMARY KEY(who,key))
earnings(who TEXT, why TEXT, d INTEGER, at INTEGER)   -- varjurežiimi logi, 14 päeva
-- money ja money_tabs jäävad nagu on (B1496)
```

`progress` tabelis on lubatud ainult nimetatud võtmed: praegused `name-store.js` võtmed, `pets`, `gym`, `tulemused` ja `kogud`. Igal võtmel on suuruse piir (8 kB) ja oma kontrollfunktsioon reeglifailis.

**Versioonid uuenduste ja taasühenduste vahel:**
- Andmebaas: igal hoidlal on `PRAGMA user_version` ja järjestikused migratsioonid. Praegu on ainult üks käsitsi kirjutatud `ALTER` (`server/events.mjs:17`).
- Protokoll: kliendi `who` sõnum saadab väljaehituse revisjoni. Server vastab `{bye:'update'}` (sama tee mis B1374), kui protokolli number on vanem, kui server toetab. `updates.js` laeb lehe uuesti.
- Olek: serveri `players` kirje asendab `sessionStorage.resume`'i kui tõe allikas. `resume` jääb ainult sama vahekaardi kiireks taastamiseks ja server parandab seda (`v` ja `saved` võrdlus).
- Taasühendus: kinnitamata soovid saadetakse uuesti sama `seq` numbriga, nagu rahakott juba teeb (`purse.js:87`).

## 4. Üleminek

Iga samm on üks tahvlirida ja eraldi juurutatav. Mäng peab jääma töökorda iga sammu järel. Kus kirjas „varjurežiim”, seal server kõigepealt ainult arvutab ja logib erinevuse (`log.mjs`, üks rida minutis liigi kohta). Keelamine lülitatakse sisse eraldi keskkonnamuutujaga (`AUTH_<OSA>=enforce`), kui logi näitab, et ausad mängijad ei saa keeldu.

**1. B917a: mängija koht ja välimus serveris**
- **Muutus:** uus `server/players.mjs` (`players` tabel). Kinnitatud `p` salvestatakse sulgemisel, 30 s järel ja SIGTERM-il (`server.mjs:471`). `who` vastus saadab `{resume:{…}}`. Klient kasutab seda, kui `sessionStorage.resume` puudub või on vanem. Ainult linna koordinaadid; vigane koht asendatakse `start-rules.js` algkohaga.
- **Failid:** server/players.mjs, server/msg/social.mjs, server.mjs, public/resume.js, public/join.js.
- **Kontroll:** sõlmetest. Serveri taaskäivituse järel on mängija samas kohas ja sama välimusega. Kaks sama nimega, aga eri tokeniga mängijat saavad kumbki oma koha.
- **Risk:** madal. Halb koht seina sees: kontrollida kõrgust `floor()` järgi.
- **Sõltuvused:** puuduvad.

**2. Andmebaasi ja protokolli versioon**
- **Muutus:** ühine `migrate(db,[…])` `user_version`'iga kõigile hoidlatele. `who` saadab `v` ja `build`. Server ütleb vanale kliendile `bye:'update'`.
- **Failid:** server/migrate.mjs (uus), server/*.mjs hoidlad, server/msg/social.mjs, public/net.js, public/updates.js.
- **Kontroll:** vana `user_version`'iga faili avamine migreerib ühe korra. Vana protokolliga test-klient saab `bye`.
- **Risk:** madal.
- **Sõltuvused:** puuduvad. Peab olema valmis enne sammu 3.

**3. B917b: edenemine ja tabelid identiteedi järgi**
- **Muutus:** `progress` tabel. `name-store.js` `load` ja `save` kirjutavad serverisse (`{progress:{seq,key,value}}`) ja hoiavad `localStorage`'is ainult vahemälu. Esimesel ühendusel viiakse vanad nimepõhised väärtused üks kord üle (nagu `legacyOf`, `money.mjs:27–33`), ainult lubatud võtmed ja suuruse piiriga.
- Samas sammus viiakse identiteedile ka rikkuse tabel (`state.mjs:137`), jõugu auhinnad (`mob.mjs:10`) ja merekolli tabamuste arvestus (`seaboss-rules.js:50`). Need on praegu nime järgi.
- **Failid:** server/progress.mjs (uus), public/name-store.js, stats.js, pets.js, pantry.js, hair.js, shops.js, server/state.mjs, server/mob.mjs, public/seaboss-rules.js.
- **Kontroll:** sama tokeniga teine brauser saab sama edenemise. Kaks sama nimega mängijat jõugulahingus saavad kumbki oma osa.
- **Risk:** keskmine, sest puudutab 13 tegevust. Lahendus: lipp `PROGRESS_SERVER`, mille väljas olekul jääb vana tee.
- **Sõltuvused:** 2.

**4. B917c: varustus serveris**
- **Muutus:** `gear` tabel. Poeost on soov `{buy:{item}}`: server võtab hinna failist `shop-rules.js`, raha `money.adjust`'iga ja lisab eseme. Paki sisu lisab server (`state.mjs:113`, `pickup-rules.js:55`). Vahistamise konfiskeerimine toimub serveris. Klient peegeldab serveri varustust.
- **Esimene etapp on varjurežiim:** server arvestab varustust ja logib, kui lasu `w` relva tema arvates pole või padrunid on otsas.
- **Failid:** server/gear.mjs (uus), server/msg/world.mjs, public/weapons.js, shop-rules.js, pickups.js, resume.js.
- **Kontroll:** relv ja padrunid on alles pärast brauseri sulgemist. Ilma rahata ost saab vastuse `short`.
- **Risk:** keskmine, sest relvade tunnetus peab jääma kohe reageerivaks (optimistlik näitamine).
- **Sõltuvused:** 1.

**5. Teenimise põhjused ja serveri hinnad**
- **Muutus:** server salvestab iga `change` muudatuse `why` väärtuse (praegu jäetakse kõrvale, `msg/money.mjs:37`) ja logib `earnings` tabelisse. Kõik 41 kliendi teenimiskohta saavad oma põhjuse. Pärast logi vaatamist tuleb reeglifaili põhjuse kaupa ülempiir, näiteks takso sõidu pikkuse järgi ja võidusõidu auhind kuni €50.
- Kliendi hinnaga ostud muutuvad serveri hinnaga soovideks: korter €75 `apartment.buy` sees, ehitusetapid `build.mjs` sees, toit ja kingitus ilma serveri rahakotita.
- **Failid:** public/purse.js ja teenimiskohad, server/money.mjs, server/msg/money.mjs, server/apartment.mjs, server/build.mjs, public/earn-rules.js (uus).
- **Kontroll:** sõlmetest. Tundmatu põhjusega muudatus logitakse. Piiri ületav takso tasu saab `earn`. Korteri ost ilma rahata saab vastuse `short`.
- **Risk:** madal (algab logist).
- **Sõltuvused:** puuduvad. Võib minna paralleelselt sammudega 1–4.

**6. Firebase'i konto**
- **Muutus:** valikuline sisselogimine. Server kontrollib ID-tokenit (JWKS-i vahemälu, `aud` = projekti ID) ja seob `accounts` tabelis `firebase:<sub>` identiteediga. Uus seade saab sama identiteedi. Sisselogimata mäng jääb samaks.
- **Failid:** server/auth.mjs (uus), server/identity.mjs, server/msg/social.mjs, public/net.js, public/join.js.
- **Kontroll:** test kohaliku võtmega allkirjastatud tokeniga. Vale `aud` või aegunud token lükatakse tagasi. Teine seade näeb sama raha ja edenemist.
- **Risk:** keskmine. Konteiner ehitatakse `--network=none` lipuga (practices-review 4.3), aga käitusajal on JWKS-i pärimiseks võrku vaja. See tuleb toodangus läbi proovida.
- **Sõltuvused:** 1 ja 3 (et oleks, mida kaasa võtta).

**7. Lasu ja hüppe varjukontroll**
- **Muutus:** server kontrollib iga `event.hit` korral laskekiirust (relva `gap` failist `weapons.js`), suunda laskja `a`/`look` ja ohvri serveri asukoha vahel, relva omamist ja padruneid (sammust 4) ning `head` võimalikkust. Esialgu ainult logitakse.
- Samas sammus logitakse `leap.mjs` `settle` kinnitused (`:52`) identiteedi kaupa.
- **Failid:** server/msg/hits.mjs, public/weapons.js, server/leap.mjs, server/log.mjs.
- **Kontroll:** kahe brauseriga `tests/check.mjs` tavaline laskmine annab alla 1 % märkeid. Käsitsi saadetud 20 lasku sekundis annab märke.
- **Risk:** madal.
- **Sõltuvused:** 4 relvade osas.

**8. Tervis ja surm serveris**
- **Muutus:** server peab igale mängijale tervist. Lasu (`hitDamage`), löögi (`strikeDamage`) ja plahvatuse kahju arvutab server ja saadab ohvrile `{hurt:{n,by}}`. Klient näitab seda, aga ei otsusta.
- `pos.health` võetakse vastu ainult siis, kui see on väiksem, sest keskkonnakahju jääb kliendile. Suurenemine on lubatud ainult serverile teadaolevast allikast: haigla taassünd, paki ravim (samm 4) või õhuabi (`world.mjs:34`).
- Surma otsustab server. Langenute raamat täidetakse surma järgi, mitte `fallen` sõnumi järgi.
- Sammu 7 kontroll lülitatakse siin keelavaks: lipp `AUTH_SHOTS=enforce`.
- **Failid:** server/msg/hits.mjs, server/msg/position.mjs, server/msg/contests.mjs, public/wounds.js, melee.js, weapons-play.js.
- **Kontroll:** muudetud klient, mis `hurt`'i ignoreerib, kukub teise ekraanil ikkagi maha ja taassünnib haiglas. Tavaline lask annab sama kahju nagu praegu.
- **Risk:** kõrge, sest viivitus muudab mängutunnet. Lahendus: kaks režiimi lipuga ja esmalt kahe kliendiga katse.
- **Sõltuvused:** 7.

**9. Tagaotsitavus serveris**
- **Muutus:** klient teatab kuriteo soovina (`{crime:{kind,seen}}`). Server tõstab taseme reegli `chase.js` `escalate` järgi ja hoiab seda. Lasud, löögid, röövid ja autovargused, mida server niikuinii näeb, tõstavad taset ilma kliendi teateta. Tähed lähevad `players` snapshot'i, nii et teised näevad neid.
- **Esimene etapp on varjurežiim:** klient saadab oma `wanted` ja server logib erinevuse.
- **Failid:** server/msg/police.mjs (uus), public/police-play.js, chase.js, server/msg/position.mjs, public/sync.js.
- **Kontroll:** lask linnas tõstab serveri taset ka siis, kui klient teatab nulli.
- **Risk:** keskmine. Tunnistajate nähtavus (`witnessed`, `police-play.js:223`) jääb kliendi väiteks, sest serveril pole seinte geomeetriat.
- **Sõltuvused:** 8.

**10. Vahistamine, trahv ja politsei tasud serveris**
- **Muutus:** `arrest()` (`police-play.js:235`) saadab soovi. Server kontrollib, et tase on üle nulli, võtab trahvi rahakotist (`clamp`), konfiskeerib serveri varustuse ja annab jaoskonna hüppe. Politseiniku maha võtmise tasu (`police-play.js:156`) läheb serveri `earn` kaudu põhjusega.
- Politsei simulatsioon jääb tagaaetava brauserisse.
- **Failid:** server/msg/police.mjs, public/police-play.js, weapons.js.
- **Kontroll:** vahistatud mängijal on serveris 0 padrunit ja €30 vähem. Tase on 0.
- **Risk:** keskmine.
- **Sõltuvused:** 4 ja 9.

**11. Sõidukite omanik ja kirjutusõigus**
- **Muutus:** server paneb `ride:<id>.owner` ise sellele, kes istub (`p.ride` ja `G.rideId`). Teist `ride:` võtit saab muuta ainult siis, kui autol pole juhti või kui kirjutaja on juht. `null` on lubatud ainult serveri voogudes: Kapajev, Jasper, inkasso. Võõras kahju (rehv, plahvatus) on sündmus, mille server lisab.
- **Esimene etapp on varjurežiim:** logitakse võõrad kirjutused.
- **Failid:** server/msg/world.mjs, server/state.mjs, public/rides.js, blows.js, weapons-play.js, accident.js.
- **Kontroll:** kahe kliendiga: teine ei saa juhiga autot ära viia. Parkimine, parandamine ja praamitekk töötavad edasi.
- **Risk:** keskmine, sest `ride:` võtmeid kirjutavad paljud failid.
- **Sõltuvused:** puuduvad.

**12. Raha liigutavad minimängud ja edetabelid**
- **Muutus:** esimesena pokker. Serveris on žetoonide register: sisseost `adjust`'iga ja väljamakse serveri hoitud virnast, mitte ruumi olekust (`plugins/poker/index.js:268`). Seejärel saavad duel, arena, race, ctf ja blocks serveri reegli ruumi oleku jaoks (`state.mjs:100` asemel) ja auhinna serveri `earn`'iga.
- Võidusõidu ringiaeg mõõdetakse serveris hüppevalve kinnitatud kontrollpunktidest. Edetabel märgib „brauseri sõna” tulemused eraldi.
- **Failid:** public/plugins/*/rules.js ja index.js, server/msg/world.mjs, server/state.mjs, server/scores.mjs.
- **Kontroll:** kahe kliendiga pokkerilaud. Võlts virn ruumi olekus ei muuda väljamakset.
- **Risk:** keskmine, iga mäng eraldi.
- **Sõltuvused:** 5.

## 5. Mida ei muuda

- **Joonistamine, heli, kasutajaliides, kaamera ja seaded** jäävad brauserisse ja `localStorage`'isse. Need ei puuduta kedagi teist.
- **Oma liikumise füüsika** jääb brauserisse, sest 48 mängija füüsika serveris tähendaks sisendviivitust igas sammus. Server kontrollib ainult usutavust (`leap.mjs`, samm 7).
- **Liiklus, jalakäijad ja kohalikud NPC-d** jäävad jagatud seemne kosmeetikaks. Nende täpne sünkroonimine tähendaks tuhandete objektide saatmist. Mängu mõjutav tagajärg (avarii, varastatud auto, maha löödud jalakäija) läheb juba praegu sündmusena ja jääb nii.
- **Tegelased, kes jäid pärast B1922 iga brauseri omaks:**
  - agitaatorid ja pensionimüüjad (`canvass.js`): koht ja partei tulevad kellast, aga märkamine ja järelkõnd on kohalik, sest „libe nagu angerjas” loeb iga mängija enda möödumisi;
  - hääletaja (`hitch.js`): ilmub ühele autojuhile ja istub tema autos; kaasreisijad näevad teda juba `pos.hitch` kaudu;
  - takso klient (`fares.js`): ainult selle mängija töö osa, kellel on taksorežiim sees;
  - kingikuller, tellitud toidu kuller ja Inkasso-Ilmar (`gifts.js`, `foodapp.js`, `inkasso.js`): tulevad ühe kindla mängija juurde tema kingi, tellimuse või võla pärast;
  - teised toidukullerid (`couriers.js`): valitakse kaamera ümber ja graafika taseme järgi nagu tänavaliiklus, ülesannet neil pole;
  - Jasper, Enn, Vana Villem, Kadri, salakaubavedajad, Võsu bänd, Kaarel ja Andrus: seisavad kindlas kohas või kella järgi, nii et koht on kõigil sama, aga jutt ja kukkumine on kohalikud; tehingu otsustab server või mängija enda edenemine, seega ei võta keegi neid teise eest ära;
  - telemeeskond, turistid, soomlased, vilistlased, pudelitudengid, tantsijad, poejärjekorrad, peatuste ja rongide rahvas, rajasportlased, suvitajad: taust, enamasti kella või seemne järgi; ülesannet neil pole ja kukkumine on kohalik;
  - laagrite valvurid (`camps.js`): reageerivad igaühele eraldi nagu politsei, nii et õige lahendus on politsei peegeldus, mitte see mehhanism;
  - tänava jalakäijad (`road-art.js`): neid on palju ja ootamine kasvab kohalikult; täpne sünkroonimine vajaks B1921 moodi juhtijat.
  Kukkumise saab neile hiljem odavalt jagada: `hitBy()` ja `lay()` vajavad ainult kindlat võtit.
- **Bussid, trammid, praamid ja kell** on juba ühised sõiduplaani ja `cityEpoch`'i kaudu.
- **Politsei simulatsioon** jääb tagaaetava brauserisse (omaniku simulatsioon ja peeglid teistele). Server otsustab ainult taseme, vahistamise ja tasud.
- **Enda keskkonnakahju** (kukkumine, avarii liiklusega, vesi) jääb kliendile, sest selle ignoreerimine ei kahjusta kedagi teist. Server võtab väiksema tervise (samm 8).
- **Teiste mängijate silumine ja interpolatsioon** (B916) jääb brauserisse.
- **Isiklikud rekordid, mis raha ei anna** (tunnel, tehvandi, laulupidu) võivad jääda brauseri sõnaks. Edetabel peab seda siis näitama.
