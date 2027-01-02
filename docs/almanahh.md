# Almanahh: mida mängus teha saab ja kus see koodis on

Selle faili kirjutab `node tools/almanac.mjs` mängu enda tabelitest. Ära muuda seda käsitsi.

**Kuidas kasutada.** Otsi märksõna (näiteks „praam“ või „takso“). Iga rida ütleb, kus asi on, kuidas alustada ja millistest failidest see koosneb. Sulgudes on mängu koordinaadid x, z meetrites: x kasvab itta, z lõunasse, 0, 0 on kontor Toompuiesteel Tallinnas. Failid on kaustas `public/`, kui kausta pole öeldud; juhendid on kaustas `docs/`. „README B1234“ tähendab: otsi failist README.md seda numbrit. Kui on vaja rohkem, loe ainult nimetatud faile. Muudatuse tegemise reeglid on failis [contributing.md](contributing.md), AI töökord failis [ai-workflow.md](ai-workflow.md).

**Kohale jõudmine.** Ava kaart (M), vali koht ja pane siht. Kaugele viivad takso (telefon, O), rong, kaugbuss ja praam; K kerib sõidu ajal kohale. Mängus on sama nimekiri telefonis: Proovi › Mida proovida. Tasulised tööd on seal: Töö › Tööotsad.

**Klahvid eri seadmetes.** Allpool on arvuti klahvid. E teeb seda, mida kollane vihje pakub: puldil X / □, puuteekraanil kollane nupp. Muud, mis seadmeti erinevad:

| Klahv | Kus | Pult (Xbox / PlayStation) | Puuteekraan |
| --- | --- | --- | --- |
| T | sõitjana | LB / L1 | ⋯ |
| K | sõitjana | Y / △ | Kiirkeri |
| L | roolis | LB-ratas / L1-ratas | ⋯ |
| K | jalgsi | X / □ | kollane nupp |
| U | roolis | X / □ | kollane nupp |
| Shift | hobusel | LS / L3 | pulk lõpuni ette |
| Space | hobusel | A / ✕ | Hüppa |
| W | lennukis | RT / R2 | pulk ette |
| Space | lennukis | pulk taha / pulk taha | Üles |
| S | lennukis | LT / L2 | pulk taha |
| Space | kopteris | RT / R2 | Üles |
| Shift | kopteris | LT / L2 | Alla |
| Space | jetpackiga | RT / R2 | Üles |
| Shift | jetpackiga | LT / L2 | Alla |
| Space | jalgsi | A / ✕ | Hüppa |
| 6 | jalgsi | LB-ratas / L1-ratas | Droon |
| F | jalgsi | Y / △ | Amps |
| Shift | allveelaevas | LT / L2 | Alla |
| Space | allveelaevas | RT / R2 | Üles |
| B | allveelaevas | Y / △ | Periskoop |
| 7 | jalgsi | LB-ratas / L1-ratas | ⋯ |
| Q | suuskadel | LB / L1 | Haare |
| F | suuskadel | RB / R1 | Haare |
| Q | Rulahoovis | LB / L1 | Q |
| F | Rulahoovis | Y / △ | F |
| T | jalgsi | X / □ | kollane nupp |
| 0 | jalgsi | ▲ / ▲ | relvanupp |
| hit | jalgsi | RT / R2 | suur nupp |
| Z | jalgsi | ▶ / ▶ | Löö, hoia all |
| 1 | jalgsi | LB-ratas / L1-ratas | relvanupp |

## Põhimissioonid

Alusta kaardilt (M, Missioonid) või alguskohast. Juhised annab mäng ise. Loe: missions.md, series.md, waste-story.md; mootor: mission.js mission-rules.js.

- **Öövahetus** (9 min, 1–6 mängijat, €120, hiljem €60). Vaheta tõuksidel akud numbri järgi. Rasmus ütleb, et see on lihtne. Kus: Soo tänav, Tallinn (9, -914). Kood: missions/oovahetus.js.
- **Kakskümmend tuhat** (5 min, 1–6 mängijat, €120, hiljem €60). Terve linn otsib tõuksi 0471. Peida see enne, kui naabrid jõuavad. Kus: Rasmuse hoov Koplis, Tallinn (-1790, -1521). Enne tehtud: Öövahetus. Kood: missions/kakskymmend.js.
- **Pool linna** (7 min, 1–6 mängijat, €150, hiljem €75). Vii 0471 Koplist vanalinna. Jälitajad vabandavad ette. Kus: Kopli, kaubiku juures, Tallinn (-1734, -1554). Enne tehtud: Kakskümmend tuhat. Kood: missions/poollinna.js.
- **Lumememm** (6 min, 1–6 mängijat, €120, hiljem €60). Tee 0471 lumememmeks. Aastaaeg ei loe, lumi on kohal. Kus: Nunne tänava park, Tallinn (484, 38). Enne tehtud: Pool linna. Kood: missions/lumememm.js.
- **Viimane reisija** (8 min, 1–6 mängijat, €180, hiljem €90). Vii 0471 viimase trammi peale. Rasmuse ema juhib. Kus: Balti jaama park, Tallinn (252, -190). Enne tehtud: Lumememm. Kood: missions/viimanereisija.js.

- **Kuldne Tõuks.** Rämpsu-Raivo otsib oma kadunud tõuksi. Lugu ootab.
  Kood: story.js story-book.js ja story-*.js. Loe: story.md.

## Kõrvalmissioonid ja lood

Alusta kaardilt (M, Missioonid) või alguskohast. Juhised annab mäng ise. Loe: missions.md, series.md, waste-story.md; mootor: mission.js mission-rules.js.

- **Raske kast** (6 min, 1–4 mängijat, €75, abilisele €70). Kast number üheksa on raske. Ja see tiksub. Kus: Oma õu, Silde tänav, Tallinn (6120, 1093). Kood: missions/raskekast.js.
- **Kotlet, kartul, hapukapsas** (10 min, 1–4 mängijat, €125, abilisele €70). Vanahärra kutsub lõunale. Ta ei küsi külmkapi kohta. See ongi halb. Kus: Söökla Kolmas Kotlet, Peterburi tee, Tallinn (7427, 492). Kood: missions/kotlet.js.
- **Leida juubel** (8 min, 1–4 mängijat, €100, abilisele €70). Leida saab seitsekümmend. Sina vastutad prügi eest, nii pääsed igale poole. Kus: Leida suvila, Kloostrimetsa, Tallinn (7092, -3601). Kood: missions/juubel.js.
- **Virve ja Kviitung** (9 min, 1–4 mängijat, €110, abilisele €70). Virve tahab kaduda. Kaks inimest tahavad, et ta ei kaoks. Kus: Oma õu, Silde tänav, Tallinn (6116, 1094). Kood: missions/kviitung.js.
- **Talgud** (7 min, 1–4 mängijat, €90, abilisele €70). Terve linnaosa koristab metsa. Labidad on kõigil käes. Kus: Talgud, Kloostrimetsa, Tallinn (7178, -3760). Kood: missions/talgud.js.
- **Tagumine laud** (4 min, 1–4 mängijat, €45, abilisele €25). Perekond peab istungit. Tool on katki ja kotlet on kuum. Kus: Söökla Kolmas Kotlet, tagumine laud, Tallinn (7427, 492). Kood: missions/istung1.js.
- **Kastid kaovad** (8 min, 1–4 mängijat, €115, abilisele €70). Proua Asta valged kastid seisavad vales tänavas. Hommikuks ei seisa. Kus: Söökla Kolmas Kotlet, Peterburi tee, Tallinn (7427, 492). Kood: missions/kaovad.js.
- **Topeltpõhi** (8 min, 1–4 mängijat, €115, abilisele €70). Prügiauto põhi on täna natuke kõrgemal kui eile. Kus: Oma õu, Silde tänav, Tallinn (6116, 1094). Kood: missions/pohi.js.
- **Must raamat** (4 min, 1–4 mängijat, €45, abilisele €25). Purk on täis ja kapsas ei mahu enam ära. Perekond näitab sulle raamatut. Kus: Söökla Kolmas Kotlet, tagumine laud, Tallinn (7427, 492). Kood: missions/istung2.js.
- **Kaitse** (7 min, 1–4 mängijat, €105, abilisele €70). Kohvripood vajab kaitset. Pood ise seda veel ei tea. Kus: Kohvrikauplus Ratas Alt, Osmussaare tee, Tallinn (7124, 232). Kood: missions/kaitse.js.
- **Lepe** (9 min, 1–4 mängijat, €130, abilisele €70). Kaks perekonda, üks laud ja kuus kausitäit kartulisalatit. Mis saaks valesti minna? Kus: Söökla Kolmas Kotlet, tagumine laud, Tallinn (7427, 492). Kood: missions/lepe.js.
- **Tühi tool** (5 min, 1–4 mängijat, €50, abilisele €25). Vanahärra tõusis püsti. Nelikümmend aastat ei ole keegi näinud, et ta seda teeks. Kus: Söökla Kolmas Kotlet, tagumine laud, Tallinn (7427, 492). Kood: missions/istung3.js.
- **Keegi räägib** (8 min, 1–4 mängijat, €120, abilisele €70). Kolm inimest, üks purk ja üks öö. Hommikuks on üks tool tühi. Kus: Söökla Kolmas Kotlet, tagumine laud, Tallinn (7427, 492). Kood: missions/reetur.js.
- **Suur hange** (7 min, 1–4 mängijat, €100, abilisele €70). Linn otsib vedajat. Komisjonil on laud, kell ja üks klaas vett. Kus: Oma õu, Silde tänav, Tallinn (6116, 1094). Kood: missions/hange.js.
- **Öövalve** (5 min, 1–4 mängijat, €75, abilisele €60). Keegi käib öösiti õues. Rehvid ei lähe ise tühjaks. Kus: Oma õu, Silde tänav, Tallinn (6116, 1094). Kood: missions/oovalve.js.
- **Ajaleht** (7 min, 1–4 mängijat, €100, abilisele €65). Luige kastid on kahtlaselt valged. Ajakirjanik tahab teada, miks. Kus: Kastihoovi tee, sadam, Tallinn (1280, -1145). Kood: missions/ajaleht.js.
- **Sääse plaan** (7 min, 1–4 mängijat, €100, abilisele €65). Lill, mikrofon ja kotlet. Üks neist ei tohi köhida. Kus: Söökla Kolmas Kotlet, parkla, Tallinn (7415, 499). Kood: missions/plaan.js.
- **Streik** (5 min, 1–4 mängijat, €75, abilisele €60). Prügimehed laulavad värava ees. Kastid laulavad varsti ka. Kus: Oma õu, Silde tänav, Tallinn (6116, 1094). Kood: missions/streik.js.
- **Torm** (4 min, 1–4 mängijat, €60, abilisele €50). Tuul viib kaasa kõik, mis ei ole kinni seotud. Kolk on kinni seotud. Kus: Oma õu, Silde tänav, Tallinn (6116, 1094). Kood: missions/torm.js.
- **Laulupidu** (6 min, 1–4 mängijat, €85, abilisele €60). Sada tuhat inimest laulab. Pärast peab keegi topsid kokku korjama. Kus: Tallinna lauluväljak, Tallinn (4116, -723). Kood: missions/laulupidu.js.
- **Viimane õhtu** (6 min, 1–4 mängijat, €85, abilisele €60). Kõik tulid õue. Igaühel on tass ja midagi meeles. Kus: Oma õu, Silde tänav, Tallinn (6116, 1094). Kood: missions/viimane.js.
- **Hiidlase eksam** (13 min, 1–6 mängijat, €170, hiljem €85). Kolm hiidlast kastis räägivad juttu. Sina ütled, mis on tõsi. Kus: Heltermaa sadam, Hilja kohvilaud, Heltermaa küla, Hiiumaa (-96660, 63575). Kood: missions/eksam.js.
- **Tuli vales kohas** (12 min, 1–6 mängijat, €180, hiljem €90). Kõpu lamp on sinu käes. Rannas on kellelgi teine. Kus: Kõpu tuletorn, Mägipe küla, Hiiumaa (-145376, 57062). Enne tehtud: Hiidlase eksam. Kood: missions/tuli.js.
- **Uppunud kaup** (8 min, 1–6 mängijat, €200, hiljem €100). Laev istub Ristnas kivil ja tema kaup ujub. Mõni kast ujub vales suunas. Kus: Ristna lõunarand, Kalana küla, Hiiumaa (-154216, 55659). Enne tehtud: Tuli vales kohas. Kood: missions/kaup.js.
- **Lambanahas** (10 min, 1–6 mängijat, €220, hiljem €110). Kandi laagris ei loe keegi lambaid. Ühe võrra rohkem ei pane keegi tähele. Kus: Kassari karjamaa, Kassari küla, Hiiumaa (-109752, 72742). Enne tehtud: Uppunud kaup. Kood: missions/lambad.js.
- **Õhtusöök Suuremõisas** (6 min, 1–6 mängijat, €230, hiljem €115). Kaksteist külalist, kaksteist maski. Kaks neist olid koidikul rannas, kui laev kivile läks. Kus: Suuremõisa loss, Suuremõisa küla, Hiiumaa (-102560, 63064). Enne tehtud: Lambanahas. Kood: missions/linad.js.
- **Ristimägi** (3 min, 1–6 mängijat, €150, hiljem €75). Enne koitu on metsas vaikne. Üks meremees ei tulnud sügisel tagasi. Kus: Risti küla, Hiiumaa (-119325, 47166). Enne tehtud: Õhtusöök Suuremõisas. Kood: missions/ristid.js.
- **Saar paneb tuled põlema** (12 min, 1–6 mängijat, €300, hiljem €150). Kõpu lamp on pime, praam on merel ja pardal on kakssada inimest. Kus: Kärdla rand, Kärdla, Hiiumaa (-113690, 47625). Enne tehtud: Ristimägi. Kood: missions/saar.js.

- **Poevaras.** Püüa poevaras kinni ja vii politseisse. Kus: Pelgu Poeke, Tallinn (-1147, -335). Mine Pelgulinna poe juurde. Püüa varas kinni ja vii politseijaoskonda. Tasu: €150.
  Kood: thief.js thief-rules.js. Loe: jobs.md.
- **Valge daam.** Püüa lossihoovis valge daam kinni. Kus: Haapsalu lossihoov, Haapsalu, Läänemaa (-68139, 54880). Mine Haapsalu lossihoovi. Oota, kuni ta madalale laskub, ja püüa kinni. Tasu: €50.
  Kood: daam.js daam-rules.js. Loe: jobs.md.
- **Õhupallid tornist.** Lase Pika Hermanni tipust õhupalle. Kus: Pikk Hermann, Tallinn (148, 373). Mine Pika Hermanni jalamile. Mine trepist üles ja võta relv riiulilt. Tasu: kuni €40 päevas.
  Kood: sniper.js sniper-rules.js. Loe: jobs.md.
- **Jasperi nimekiri.** Too Jasperile autosid, mida ta otsib. Kus: Jasperi töökoda, Tallinn (-2956, 2229). Vii auto Jasperi töökotta. Pargi auto töökotta ja räägi Jasperiga. Vaja: autot tema nimekirjast. Tasu: €220–€1900 auto.
  Kood: jasper.js jasper-rules.js ja jasper-art.js. Loe: jobs.md.
- **Pink, mida pole.** Uuri, kuhu jäi Leili pink. Kus: Leili, Tallinn (1211, 817). Mine Leili juurde. Küsi pingispetsialist Tempelilt. Otsusta, kes kilekoti saab. Tasu: oleneb valikust.
  Kood: kilekott.js kilekott-rules.js. Loe: jobs.md.
- **Kapajevi garaaž.** Võta Kapajeviga auto juppideks. Kus: Tartu, Tartumaa (120345, 114327). Vii auto Tartusse Hiinalinna garaaži. Pargi auto boksi ja aita see lahti võtta. Vaja: autot. Tasu: €8–€70 jupp.
  Kood: kapajev.js kapajev-rules.js ja kapajev-art.js. Loe: jobs.md.
- **Omatehtud siider.** Tee kolleeg Kadrile siidrit. Kus: Industry62, Tallinn (-11, 10). Mine Industry62 majja. Räägi 3. korrusel kolleeg Kadriga. Tasu: esimesel korral €130, edaspidi €45.
  Kood: cider.js cider-rules.js. Loe: jobs.md.
- **Ootamatu kutse.** Käi ära metsalaagris. Kus: Patarei merevaade, Tallinn (403, -1434). Mine Patarei merevaate juurde. Vaata terrassi postkasti. Vaja: kirja telefoni Postis. Tasu: esimesel korral €150, edaspidi €35.
  Kood: kutse.js kutse-rules.js. Loe: jobs.md.
- **Salaturud.** Osta odavalt, sõida teise linna ja müü kallimalt. Kus: Salaturg · Kopli, Tallinn (-3670, -2300). Osta müüja käest kaupa. Sõida teise linna turule. Müü seal, kus on kallim. Vaja: raha kauba ostuks. Tasu: kasum, umbes €200–€350 tunnis.
  Kood: turg.js turg-rules.js ja turg-*.js. Loe: jobs.md.
- **Tamsalu garaaž.** Osta kaup ja vii see rongiga teise linna. Kus: Tamsalu, Lääne-Virumaa (79349, 29535). Sõida Tamsallu garaaži juurde. Vali kaup ja sihtlinn. Vaja: raha kauba ostuks. Tasu: oleneb kaubast.
  Kood: smuggle.js smuggle-rules.js. Loe: jobs.md.
- **Hobusevaras.** Too Vellole naabri hobune. Kus: Vello heinapall, Sookaera-Metsanurga küla, Harjumaa (1676, 17849). Räägi Velloga heinapalli juures. Hiili Heino koplisse ja istu Kuldari selga. Vii Kuldar Vellole. Tasu: esimesel korral €160, edaspidi €30.
  Kood: horse-thief.js horse-thief-rules.js. Loe: jobs.md.
- **Udune foto.** Ülo on kindel, et naabri silos elab tulnukas. Kus: Põllu bussipeatus, Kalevi küla, Raplamaa (3398, 45844). Räägi Üloga bussipeatuses. Leia viljast ring. Vaata, kes silos on. Vii Zurr märkamatult Raplasse. Põgene hallide härrade eest. Too laevale kolm asja. Hoia laeva, kuni tuleb auru. Tasu: esimesel korral €410, edaspidi €100 ja Zurri müts.
  Kood: zurr.js zurr-rules.js zurr-silo.js ja zurr-*.js. Loe: jobs.md.
- **Vargamäe.** Aita Andrest või Pearut piiritülis. Kus: Vetepere küla, Järvamaa (49378, 35549). Sõida Vargamäele ja räägi Andrese või Pearuga. Tee töö ära. Räägi oma peremehega. Tasu: €10 töö, kohtu järel esimesel korral €140, edaspidi €5.
  Kood: vargamae.js vargamae-rules.js ja vargamae-*.js. Loe: jobs.md.
- **Kusti kirves.** Too Vabaõhumuuseumis laenatud kirves koju. Kus: Eesti Vabaõhumuuseum, Tallinn (-5463, 838). Räägi Kolga taluõuel Kustiga ja küsi kirvest Pulga Jaanilt. Küsi kirvest Sassi-Jaani Miinalt. Vii kirves Kolga Kustile. Tasu: esimesel korral €120, edaspidi €40; kogu ring €390, üks kord.
  Kood: vabaohu.js vabaohu-rules.js ja vabaohu-*.js. Loe: open-air-museum.md.
- **Kes varastas ämbri?.** Leia Tallinna loomaaiast talitaja kadunud ämber. Kus: Tallinna loomaaed, Tallinn (-4224, 1441). Räägi loomaaia köögi juures talitaja Taimoga. Leia ämber aedikust ja paku omanikule tema toitu. Vii ämber Taimole. Tasu: €25–€175.
  Kood: zoo.js zoo-rules.js ja zoo-*.js. Loe: zoo.md.
- **Varbola plats.** Kaarel ja Andrus kooli platsi pingil. Kus: Varbola, Varbola küla, Raplamaa (-15652, 43882). Mine Varbola kooli platsile. Räägi pingil istujatega. Tasu: €15–€40.
  Kood: varbola-court.js horse-court.js ja varbola-court-*.js. Loe: jobs.md.
- **Bänd Võsul.** Kutsu Liis korvpalliplatsile. Kus: Võsu suvila, Võsu alevik, Lääne-Virumaa (69074, -16939). Mine Võsule bändi suvila juurde. Kutsu Liis vaheajal mängima. Tasu: €25.
  Kood: vosu.js vosu-rules.js ja vosu-art.js. Loe: jobs.md.

## Tasulised tööd

- **Kuller.** Vii pakk kohale. Mida kiiremini ja tervemana, seda parem tasu. Kus: Industry62, Tallinn (0, 0). Mine kontori juurde ja võta pakk. Vii pakk enne aja lõppu kohale. Klahv: J. Tasu: €45–€110.
  Kood: jobs.js courier-rules.js bags.js. Loe: jobs.md.
- **Taksojuht.** Korja tänavalt sõitjaid ja vii nad kohale. Peata tänaval takso ja istu rooli. Alusta taksotööd. Sõida ringi, kuni keegi viipab. Peata viipaja kõrval. Vii sõitja kohale. Klahv: L taksos. Vaja: taksot liiklusest. Tasu: €6–€27.
  Kood: fares.js taxi.js cab.js. Loe: jobs.md.
- **Aknapesija.** Pese turuhoone vitriinid puhtaks. Kus: Balti Jaama Turg, Tallinn (54, -240). Mine turu sisehoovi töösildi juurde. Alusta tööd sildi juures. Seisa iga vitriini ees, kuni see on puhas. Tasu: €30.
  Kood: work.js ja work-rules.js. Loe: jobs.md.
- **Flaierijagaja.** Jaga flaierid postkastidesse enne aja lõppu. Kus: Kalamaja park, Tallinn (273, -552). Mine Kalamaja parki töösildi juurde. Alusta tööd sildi juures. Käi kõik postkastid läbi. Tasu: €25.
  Kood: work.js ja work-rules.js. Loe: jobs.md.
- **Poeskäik kontorile.** Osta kontorile toitu, kontor maksab kauba kinni. Kus: Industry62, Tallinn (-13, 5). Mine Industry62 majja. Sõida liftiga 3. korrusele ja võta külmkapilt nimekiri. Korja Toidupoest nimekirja kaubad. Maksa kassas. Vii kaubad 3. korrusele külmkapi juurde. Vaja: raha kauba ostuks. Tasu: €20–€35.
  Kood: errand.js errand-rules.js office-errand.js. Loe: jobs.md.
- **Programmeerija.** Lahenda kontoris arvuti taga tööpileteid. Kus: Industry62, Tallinn (1, -3). Mine Industry62 majja. Sõida liftiga 3. korrusele arvuti taha. Võta tööpilet ja lahenda see. Tasu: €5–€32 pilet.
  Kood: desk.js desk-rules.js office-desk.js ja desk-pose.js. Loe: jobs.md.
- **Kalapüük.** Püüa kala merest, jõest või järvest üle Eesti ja täida raamat. Kus: Šnelli tiik, Tallinn (93, 70); Linnahalli kai, Tallinn (1452, -1201); Emajõgi, Tartu, Tartu, Tartumaa (117715, 114740); Peipsi järv, Mustvee, Mustvee, Jõgevamaa (128612, 62405) ja veel 8. Mine paadisilla, kai või kalda servale. Hoia ja lase lahti: õng lendab märgi peale. Vaata korki ja tõmba kohe, kui kala võtab. Suur kala: keri, ja kui ta jookseb, anna järele. Tasu: €1–€8 kala.
  Kood: city-fishing.js fishing.js fish-rules.js fish-book.js. Loe: fishing.md.
- **Linnuvaatlus.** Leia linnud üle Eesti, vaata kiikriga ja täida raamat. Kus: Linnusilma Selts, Tartu, Tartumaa (116831, 114793). Mine Linnusilma Seltsi Tartus ja osta raamat. Küsi vihjet või leia lind ise. Tõsta kiikar ja hoia lindu hetk pildis. Too täis raamat seltsi ja võta auhind. Tasu: €4–€25 uus lind.
  Kood: birds.js birds-rules.js nature-book.js ja birds-art.js. Loe: nature.md.
- **Loomavaatlus.** Leia metsloomad jälje või hääle järgi, vaata kiikriga ja täida raamat. Kus: Käpajälje Putka, Tallinn (-4218, 1469). Mine Käpajälje Putka juurde Tallinna loomaaia väravas ja osta raamat. Küsi vihjet või leia loom jälje ja hääle järgi. Tõsta kiikar ja hoia looma hetk pildis. Too täis raamat putkasse ja võta auhind. Tasu: €4–€25 uus loom.
  Kood: beasts.js beasts-rules.js nature-kiosk.js ja beasts-art.js. Loe: nature.md.
- **Numbrijaht.** Kogu linnas autonumbrid 001 kuni 999 järjekorras. Kus: Numbri-Neeme, Tallinn (-694, -796). Alusta telefoni äpis Numbrijaht. Vaata autode numbreid või küsi vihjet teiselt kogujalt. Kui õige number on ees, tee telefoniga pilt. Auhind tuleb 10., 50., 100. ja edasiste numbrite eest. Tasu: €60–€5000 auhind.
  Kood: plate-hunt.js plates.js ja plate-hunt-rules.js. Loe: jobs.md.
- **Abitöö külas.** Aita kohalikku mõne väikse asjaga. Mine hüüumärgiga postini. Räägi abivajajaga. Tee töö ära. Mine tagasi abivajaja juurde. Tasu: €4–€8.
  Kood: chores.js chores-rules.js chores-folk.js ja chores-art.js. Loe: chores.md.
- **Sõida kaardilugejaga.** Vii närviline Kaardi-Heldur tervelt kohale. Kus: Pirita tee, Tallinn (3825, -1030); Sõpruse pst, Tallinn (-3160, 4519); Akadeemia tee, Tallinn (-3851, 4660); Haanja tee, Rebäse küla, Võrumaa (136633, 188098). Kutsu telefonist Kaardi-Heldur autosse ja sõida stardi juurde. Peatu ja alusta sõitu, siis kuula teda. Vaja: autot. Tasu: €5–€20.
  Kood: codriver.js codriver-rules.js codriver-lines.js ja codriver-art.js. Loe: jobs.md.
- **Põllumees.** Kasvata Lapitalus köögivilju ja müü need turul. Kus: Lapitalu, Kiili alev, Harjumaa (6650, 13990). Sõida Kiili valda Lapitallu. Võta vaba põllulapp. Vaja: aega, kuni saak valmib. Tasu: €2–€12 tk.
  Kood: farm.js farm-rules.js farm-trade.js farm-animals.js ja farm-*.js. Loe: jobs.md.
- **Mõõgaturniir.** Võitle Viru väravate juures rüütli või teise mängijaga. Kus: Viru väravad, Tallinn (934, 204). Mine Viru väravate juurde heeroldi jutule. Vali vastane ja võida ta mõõgaga. Tasu: €15 võit.
  Kood: turniir.js turniir-rules.js ja turniir-*.js. Loe: jobs.md.
- **Kevadtuli.** Too kevadtulele puid ja tantsi ringis. Kus: Stroomi rand, Tallinn (-2814, -470). Mine Stroomi randa lõkkeplatsile. Vii riidast sületäis puid lõkke juurde. Kui lõke põleb, tantsi ringis kaasa. Tasu: €6–€23 lõke.
  Kood: kevadtuli.js kevadtuli-rules.js ja kevadtuli-art.js. Loe: jobs.md.
- **Saarte tööd.** Igal suuremal saarel vajab keegi abi. Kus: Saaremaa: Linnuse tõrvikud, Kuressaare, Saaremaa (-130945, 131921); Saaremaa: Tuulikud tuulde, Angla küla, Saaremaa (-117379, 101003); Muhu: Kiviaia auk, Koguva küla, Saaremaa (-94822, 93574); Hiiumaa: Kõpu tuli, Mägipe küla, Hiiumaa (-145378, 57063) ja veel 2. Sõida praamiga saarele ja räägi abi otsijaga. Tee töö ära. Tasu: €9, pikem sõit kuni €250.
  Kood: island-work.js island-work-rules.js. Loe: jobs.md.
- **Rekkajuht.** Vea haagisega koormaid üle Eesti. Tagurdada tuleb ka. Kus: Muuga Meretagune, Muuga küla, Harjumaa (12459, -6069). Võta Otse ja Edasi Mallelt või telefoni äpist Veod vedu. Tagurda haagise alla. Ühenda voolikud, keri jalad üles, vaata tuled üle. Vii koorem sihtkoha laadimissillale. Tasu: €41–€106 vedu.
  Kood: haul.js haul-rules.js haul-app.js haul-life.js ja haul-*.js. Loe: jobs.md.
- **Lumelükkaja.** Lükka kõnnitee lumest puhtaks. Lumi kaob päriselt, vähemalt siit. Mine lumise kõnnitee juurde ja küsi labidas. Lükka lumi ära, raiu jää ja puista liiv. Vii labidas tagasi. Tasu: kuni €22.
  Kood: lumi.js lumi-rules.js ja lumi-art.js. Loe: jobs.md.
- **Öine lumesahk.** Lükka öösel tänav puhtaks. Suurem osa tasust ootab lõpus. Mine kella 22 ja 3 vahel teemeistri juurde. Lase sahk alla ja lükka tänav mõlemalt poolt puhtaks. Vii traktor teemeistrile tagasi. Tasu: €25–€44.
  Kood: night-plough.js night-plough-rules.js ja night-plough-*.js. Loe: jobs.md.
- **Prügivedaja.** Tühjenda hoovide kastid enne, kui linn ärkab. Kus: Kolm Kotti, Tallinn (6528, 916). Võta Betooni tänaval Ülo Kolgilt ring. Vii kastid auto taha ja tühjenda need. Sõida jäätmejaama kaalule. Tagurda punkri ette ja tühjenda koorem. Tasu: €35–€120.
  Kood: waste.js waste-rules.js waste-lorry.js ja waste-*.js. Loe: jobs.md.
- **Laksuametnik.** Leia võlglane üles ja anna õigel hetkel viisakas laks. Kus: Laksu- ja Molliamet, Tallinn (1239, 1034). Võta Laksu- ja Molliameti letist 4 võlglane. Leia võlglane ja anna õigel hetkel laks. Vii kviitung letti 4. Tasu: €20–€45 kviitung.
  Kood: laks-job.js elaks.js plugins/laksuamet/index.js ja laks-job-rules.js. Loe: jobs.md.
- **Jäätmejaama abiline.** Pane naabri haagis õigetesse konteineritesse. Räägi jäätmejaama valvuriga. Võta haagiselt asi. Viska see õigesse konteinerisse. Tasu: €4–€45.
  Kood: waste-stations.js waste-rules.js. Loe: jobs.md.

## Mängud raha eest

- **Punktilend tiibvariga.** Lenda Patkulilt läbi rõngaste ja maandu märgile. Kus: Patkuli vaateplatvorm, Tallinn (377, -6). Mine Patkuli vaateplatvormile kapi juurde. Vali Punktilend ja maandu märgile. Vaja: €5 tiiva eest. Tasu: kuni €19 lend.
  Kood: glider-course.js glider-course-rules.js. Loe: jobs.md.
- **Teemandirööv.** Üks valgustab, teine korjab teemandid. Kus: Tallinn (490, 240). Alusta ukse juurest klahviga E. Vaja: kaaslast. Tasu: €45.
  Kood: plugins/diamond/index.js. Loe: jobs.md.
- **Ringrada.** Sõida ringrajal võidu. Kus: Tallinn (1342, -705). Alusta ukse juurest klahviga E. Tasu: €10–€50.
  Kood: plugins/race/index.js. Loe: jobs.md.
- **Depot 62.** Meeskonnad depoohoovis. Kus: Tallinn (-305, -169). Alusta ukse juurest klahviga E. Tasu: €20 voor.
  Kood: plugins/arena/index.js. Loe: jobs.md.
- **Kahevõitlus.** Üks ühe vastu. Kus: Tallinn (-3499, -2562). Alusta ukse juurest klahviga E. Vaja: vastast. Tasu: €30.
  Kood: plugins/duel/index.js. Loe: jobs.md.
- **Klotsisõda.** Ehita sild üle vee ja jõua lipuni. Kus: Tallinn (-3, -254). Alusta ukse juurest klahviga E. Tasu: €10–€40.
  Kood: plugins/blocks/index.js. Loe: jobs.md.
- **Lipuvargus.** Too vastase lipp koju. Kus: Tallinn (186, -1476). Alusta ukse juurest klahviga E. Tasu: €10–€40.
  Kood: plugins/ctf/index.js. Loe: jobs.md.
- **Viis miinust.** Korda vastase viset. Kus: Tallinn (138, -565). Alusta ukse juurest klahviga E. Tasu: €5 võit.
  Kood: plugins/horse/index.js. Loe: jobs.md.
- **Tunnelijooks.** Jookse läbi rahvast täis tunneli. Kus: Balti jaama tunnel, Tallinn (242, -194). Alusta ukse juurest klahviga E. Tasu: €5–€10.
  Kood: plugins/tunnel/index.js. Loe: jobs.md.
- **Laulupidu.** Laula või tantsi kaasa. Kus: Tallinn (4113, -724). Alusta ukse juurest klahviga E. Tasu: €14–€30.
  Kood: plugins/laulupidu/index.js. Loe: jobs.md.
- **Kõik koos ja mööda.** Laula saaliga kaasa ja hoia rütmi. Kus: Tallinn (-294, -681). Alusta ukse juurest klahviga E. Tasu: €5–€10 laul.
  Kood: plugins/rahvamaja/index.js. Loe: jobs.md.
- **Värvitehas.** Sorteeri Sillamäel värvipurke. Kus: Sillamäe, Ida-Virumaa (170786, -1773). Alusta ukse juurest klahviga E. Tasu: kuni €30.
  Kood: plugins/varvitehas/index.js. Loe: jobs.md.
- **Lehola linnus.** Kaitse muistset linnust. Kus: Lehola linnus · 1217, Suure-Jaani, Viljandimaa (44183, 99469). Alusta ukse juurest klahviga E. Tasu: €30.
  Kood: plugins/lembitu/index.js. Loe: jobs.md.
- **Jääkeegel.** Lükka kivi pesa keskele. Kus: Tallinn (158, 65). Alusta ukse juurest klahviga E. Tasu: €6–€15.
  Kood: plugins/jaakeegel/index.js. Loe: jobs.md.

## Sõida

- **Võõras auto.** Mine pargitud auto kõrvale ja vajuta E. Seisev auto on kohe sinu. Liikluses: astu seisva auto juhiukse juurde ja vali „Varasta auto“ (E). Juht võib vastu hakata ja pealtnägija helistab politseisse.
  Kood: rides.js ride-name-rules.js carjack.js carjack-rules.js. Loe: README B1996.
- **Tõuks ja ratas.** Leia kõnniteelt tõuks või jalgratas. Vajuta E ja sõida. Maha saab sama nupuga.
  Kood: rides.js cycle.js motion.js. Loe: driving.md.
- **Buss, tramm ja troll.** Oota peatuses. Peatuse silt näitab aegu. Kui uksed on lahti, vajuta E. Sees: T valib peatuse, K kerib sinna.
  Kood: busride.js stop-times.js transit-play.js conductor.js ja busride-rules.js.
- **Võta buss üle.** Mine peatuses seisva bussi esiukse juurde. Hoia E all, kuni juht on väljas. Roolis avab L uksed.
  Kood: bus-take.js bus-take-rules.js buses.js. Loe: driving.md.
- **Rongisõit.** Kus: Balti jaam, Tallinn (148, -202); Tartu, Tartumaa (116662, 115638); Narva, Ida-Virumaa (196938, 557); Viljandi, Viljandimaa (50443, 119554) ja veel 116. Mine perroonile. K kerib järgmise rongini. Uste avanedes vajuta E. Sees: T valib jaama, K kerib kohale.
  Kood: trainride.js rail-wait.js rail.js trains.js ja trainride-*.js.
- **Kaugbuss.** Kus: Tallinna bussijaam, Tallinn (2248, 1223); Tartu bussijaam, Tartu, Tartumaa (118134, 115073); Pärnu bussijaam, Pärnu, Pärnumaa (-12124, 117361); Narva bussijaam, Narva, Ida-Virumaa (196842, 461) ja veel 3. Mine bussijaama perroonile. Uste avanedes vajuta E. Sees: K kerib, kohvimasin on ukse juures.
  Kood: coach.js coach-inside.js coach-rules.js busstation.js busstation-hall.js ja coach-*.js. Loe: README B1039.
- **Takso kohale.** Ava telefonis Takso ja vali, kuhu sõita. Oota autot ja istu peale (E). Sõidu ajal kerib K kohale.
  Kood: taxi.js taxi-phone.js taxi-road.js. Loe: README B1460.
- **Turbo.** Kus: Turbo · Laki, Tallinn (-3123, 2645); Turbo · Kopli, Tallinn (-3261, -1747); Turbo · Kristiine, Tallinn (-2429, 1789). Sõida autoga Turbo boksi. Vajuta U. Vaja: €75 ja auto.
  Kood: turbo-rules.js turbo-art.js rides.js. Loe: README B1273.
- **Uued rehvid.** Kus: Jasperi töökoda, Tallinn (-2956, 2229). Sõida autoga Jasperi töökoja ette. Vajuta U ja vali rehvid. Vaja: auto.
  Kood: tyre-service.js tyre-rules.js jasper-rules.js. Loe: README B2291.
- **ATV.** Kus: Pirita rand, Tallinn (5196, -3490); Stroomi rand, Tallinn (-2849, -468); Pärnu rand, Pärnu, Pärnumaa (-12484, 118692); Nõmme spordikeskus, Tallinn (-4557, 5505) ja veel 1. Leia ATV rannast, metsast või taluõuest. Vajuta E ja hoia kõvasti kinni.
  Kood: quad.js quad-rules.js quad-art.js. Loe: README B1448.
- **Traktor ja põllutöö.** Leia taluõuest traktor ja istu sisse (E). Tagurda haagise või adra ette. Vali „Haagi külge“ (E).
  Kood: farm-machines.js farm-machines-rules.js farm-yard.js ja farm-machines-art.js. Loe: README B1563.
- **Ratsutamine.** Kus: Niitvälja, Lehola küla, Harjumaa (-23544, 16536); Arma ratsatalu, Rutja küla, Lääne-Virumaa (92805, -14314); Kuusekännu ratsatalu, Loobu küla, Lääne-Virumaa (68318, -1888); Tori hobusekasvandus, Tori alevik, Pärnumaa (5764, 106656). Leia saduldatud hobune ratsatalust või karjast. Mine kõrvale ja vajuta E. Shift paneb galopeerima, Space hüppab.
  Kood: riding.js riding-rules.js herds.js herd-rules.js. Loe: README B1800.
- **Külgkorviga Kihnus.** Kus: Kihnu, Lemsi küla, Pärnumaa (-40903, 144550); Kihnu, Lemsi küla, Pärnumaa (-42664, 145618); Kihnu, Lemsi küla, Pärnumaa (-42557, 145564); Kihnu, Rootsiküla, Pärnumaa (-43347, 149649) ja veel 1. Sõida praamiga Kihnu. Otsi külgkorviga mootorratas ja vajuta E.
  Kood: sidecar-rules.js sidecar-art.js cycle.js. Loe: README B2276.
- **Ülemuse auto.** Kus: Kontori parkla, Tallinn (-18, 10). Mine kontori ette parklasse. Vali „Võta ülemuse auto“ (E). Uuesti tööle saab kümne minuti pärast.
  Kood: bosscar.js bosscar-rules.js employ.js ride-name-rules.js.

## Lenda

- **Lennuk ise.** Kus: Tallinna lennujaam, Tallinn (3786, 2266). Istu lennukisse (E). Hoia W, kuni hoog on sees, siis Space tõstab nina. Maandumiseks S ja sirge tee.
  Kood: plane.js plane-rules.js hangar.js airport.js. Loe: README B1395.
- **Kopter.** Kus: Linnahalli kopteriplats, Tallinn (1414, -1022); lennujaam, Tallinn (3790, 2240). Istu kopterisse (E). Space tõuseb, Shift laskub. Maandu aeglaselt, siis E.
  Kood: heli.js heli-rules.js ja heli-*.js.
- **Kiirkajakas K-9.** Kus: Ämari lennubaas, Ämari alevik, Harjumaa (-29560, 20225). Hiili Ämari baasi: auk aias, pimedus või varustusveok. Istu lennukisse (E). Kui sireen hakkab, hoia W.
  Kood: camps.js camps-rules.js plane.js ja camps-art.js. Loe: README B1572.
- **Jetpack.** Kus: Ämari lennubaas, Ämari alevik, Harjumaa (-29565, 20218). Leia Tõusik T-1 Ämari baasist hävitaja kõrvalt. Pane selga (E). Space tõuseb, Shift laskub. Maa peal täitub paak ise.
  Kood: jetpack.js jetpack-rules.js.
- **Paraplaan.** Kus: Patkuli vaateplatvorm, Tallinn (377, -6). Laenuta paraplaan (E). Hüppa üle ääre ja ava vari (Space). Pööra vasakule ja paremale, maandu pehmelt. Vaja: €5.
  Kood: glider.js glider-rules.js ja glider-*.js. Loe: README B1510.
- **Puhkusereis.** Kus: Tallinna lennujaam · piletid, Tallinn (3577, 2410). Osta lennujaama ees pilet (E). Istu lennukisse ja naudi vaadet. Riigipiiril juhtub alati midagi. Vaja: €40–€150.
  Kood: flight.js flight-rules.js flights-rules.js. Loe: README B1581.
- **Droon.** Kus: Relvapood, Tallinn (-943, -1541); Padrunipunker · relvad Balti jaama turul, Tallinn (-16, -276). Osta droon relvapoest. Lase lendu: 6. Alla tuleb sama nupuga. Aku kestab minuti. Vaja: €350.
  Kood: drone.js weapons.js gear-rules.js.
- **Oma kopter.** Kus: Kopteriõu Vurr, Tallinn (3823, 2264). Mine lennujaama platsile Kopteriõue. Istu sisse ja vaata ringi (E). Proovi või osta (F). Oma kopteri kutsub telefon: Sõidukid.
  Kood: heli-yard.js sale-yard.js craft-types.js salon-drive.js ja heli-yard-lines.js. Loe: salon.md.

## Merel ja saartel

- **Praamiga saarele.** Kus: Praamisadam · Virtsu, Virtsu alevik, Pärnumaa (-70271, 96300); Praamisadam · Kuivastu, Kuivastu küla, Saaremaa (-76901, 96461); Praamisadam · Rohuküla, Rohuküla, Läänemaa (-74927, 59343); Praamisadam · Heltermaa, Heltermaa küla, Hiiumaa (-96588, 63571) ja veel 4. Hiiumaale ja Vormsile Rohukülast, Saaremaale Virtsust, Kihnu Munalaiust. Osta sadamas pilet putkast või automaadist (E). Oota oma rida. Kui lastakse, mine või sõida rampi mööda peale. K kerib teisele kaldale. Vaja: €3 jala, €10 autoga.
  Kood: ferry.js ferry-rules.js ferry-harbour.js ferry-queue.js ja ferry-*.js. Loe: ferries.md.
- **Elu praamil.** Kus: Praamisadam · Virtsu, Virtsu alevik, Pärnumaa (-70271, 96300); Praamisadam · Kuivastu, Kuivastu küla, Saaremaa (-76901, 96461); Praamisadam · Rohuküla, Rohuküla, Läänemaa (-74927, 59343); Praamisadam · Heltermaa, Heltermaa küla, Hiiumaa (-96588, 63571) ja veel 4. Sõida praamiga. Käi pardal ringi: reeling, kiiker, pallimeri, kapteni sild. Koputa kaptenisillal ja räägi kapteniga (E).
  Kood: ferry-life.js ferry-life-rules.js ferry-life-art.js. Loe: ferries.md.
- **Jäätee Hiiumaale.** Kus: Jäätee · Rohuküla, Rohuküla, Läänemaa (-74756, 59713); Jäätee · Heltermaa, Heltermaa küla, Hiiumaa (-96519, 63903). Sõida autoga Rohuküla või Heltermaa jäätee väravasse. Kuula valvuri reegleid. Hoia kiirust ja vaata pragusid. Vaja: talv ja avatud jäätee.
  Kood: ice-road.js ice-road-rules.js ice.js ice-rules.js ja ice-road-art.js. Loe: ice-road.md.
- **Paat ja jaht.** Kus: Linnahalli paadisadam, Tallinn (1442, -1160). Mine Linnahalli paadisadamasse. Vali paat (E). Maale saab kai või ranna ääres (E).
  Kood: boats.js boat-rules.js.
- **Aegna.** Kus: Tallinn (1113, -15558). Võta Linnahalli kai äärest paat. Sõida põhja, umbes 14 km. Astu Aegna sadamas maale (E).
  Kood: boats.js boat-rules.js.
- **Kihnu.** Kus: Lemsi küla, Pärnumaa (-40903, 144550). Sõida Munalaiu sadamasse ja osta praamipilet. Saarel sõidab kõige paremini külgkorv.
  Kood: ferry-rules.js sidecar-rules.js island-place.js ja ferry-*.js. Loe: ferries.md.
- **Kuressaare linnus.** Kus: Kuressaare, Saaremaa (-130958, 131942). Sõida praamiga Muhusse ja üle tammi Kuressaarde. Mine väravast sisehoovi.
  Kood: castle-rules.js castle-art.js island-place.js. Loe: README B2276.
- **Hiiumaa tuletornid.** Kus: Kõpu tuletorn, Mägipe küla, Hiiumaa (-145374, 57042); Ristna tuletorn, Kalana küla, Hiiumaa (-153610, 54127); Tahkuna tuletorn, Tahkuna küla, Hiiumaa (-122698, 38037). Sõida Hiiumaale. Mine tuletorni uksest sisse ja trepist üles. Rõdult näeb merd igas suunas.
  Kood: lighthouse.js lighthouse-rules.js ja lighthouse-art.js. Loe: hiiumaa.md.
- **Rist Ristimäele.** Kus: Ristimägi, Risti küla, Hiiumaa (-119270, 47182). Korja metsa alt kaks oksa (E). Vali koht ja pane rist (E). Sinu rist jääb teistele näha.
  Kood: hiiu-work.js hiiu-cross-rules.js. Loe: hiiumaa.md.
- **Saarte turud.** Kus: Kärdla turg, Kärdla, Hiiumaa (-113657, 48790); Kuressaare turg, Kuressaare, Saaremaa (-130595, 131228). Mine päeval turule. Astu leti juurde ja vali kaup (E).
  Kood: island-market.js island-market-rules.js kardla-market-rules.js kardla-work.js. Loe: kardla.md.
- **Saaremaa tuulikud ja tuletorn.** Kus: Angla tuulikud, Angla küla, Saaremaa (-117355, 101083); Koguva küla, Saaremaa (-94850, 93600); Sõrve tuletorn, Sääre küla, Saaremaa (-156933, 168826). Sõida praamiga Kuivastusse. Edasi autoga, päris teid mööda.
  Kood: island-place.js island-art.js. Loe: README B2031.
- **Allveelaev.** Kus: Allveelaevahall, Tallinn (-225, -1567). Osta telefonis Sõidukid alt allveelaev. Lase see vette tuua ja astu peale (E). Shift sukeldub, Space tõuseb, B avab periskoobi. Vaja: oma allveelaev.
  Kood: sub.js sub-rules.js deep.js sub-crew-rules.js ja sub-*.js. Loe: README B2092.
- **Vrakid lahe põhjas.** Kus: Vrakk, Tallinn (-700, -3000); Vrakk, mere ääres, lähim Tallinn (150, -2600); Vrakk, mere ääres, lähim Tallinn (1400, -3600); Vrakk, mere ääres, lähim Tallinn (2300, -6200) ja veel 2. Küsi Meremuheumis Arvo Periskoobilt vrakkide raamatut. Sukeldu vraki juurde. Haarats toob leiu üles. Vaja: allveelaev.
  Kood: wreck-rules.js fish-room.js sonar-rules.js ja wreck-art.js. Loe: fishing.md.
- **Oma paat või jaht.** Kus: Paadikai Märg Varvas, Tallinn (85, -1661). Mine Lennusadama paadikaile. Istu paati ja vaata ringi (E). Proovi või osta (F).
  Kood: boat-quay.js sale-yard.js yacht.js yacht-play.js ja boat-quay-lines.js. Loe: salon.md.
- **Kapten Kõuts.** Kus: Tallinna laht, mere ääres, lähim Tallinn (1250, -3300). Kogunemine on iga kahe tunni tagant poolel tunnil Linnahalli paadisadamas. Võta paat ja relv. Lase koos teistega. Preemia jagatakse.
  Kood: seaboss.js seaboss-rules.js.

## Loodus

- **Matkarajad.** Kus: Viru raba õpperada, Kolga alevik, Harjumaa (51272, -3822); Riisa õpperada, Riisa küla, Pärnumaa (15629, 105587); Pääsküla raba matkarada, Tallinn (-2785, 7687); Mustamäe nõlva rada, Tallinn (-2409, 5363) ja veel 3. Mine raja algusesse ja loe rajatahvlit (E). Kõnni rada läbi. Käidud osa jääb meelde. Ära astu laudteelt kõrvale.
  Kood: hike.js hike-rules.js hike-list.js hike-ground.js hike-art.js hike-plants.js ja hike-*.js. Loe: hikes.md.
- **Loomaaed.** Kus: Tallinna loomaaed, Tallinn (-4224, 1441). Osta väravas pilet (E). Vaata plaani ja loe tahvleid. Söötmise ajad on plaanil.
  Kood: zoo.js zoo-rules.js zoo-place.js zoo-build.js ja zoo-*.js. Loe: zoo.md.
- **Silita kassi.** Leia tänavalt kass või koer. Mine lähedale ja vajuta E.
  Kood: petting.js animals.js.
- **Oma lemmikloom.** Kus: Varjupaik · Tallinn, Tallinn (-1100, -3451); Varjupaik · Tartu, Tartu, Tartumaa (118974, 113690); Varjupaik · Haapsalu, Vilkla küla, Läänemaa (-64849, 61489); Varjupaik · Pärnu, Pärnu, Pärnumaa (-11141, 115096) ja veel 5. Mine varjupaika (E). Vali tõug, iseloom ja nimi. Jalutama läheb nupuga 7.
  Kood: pets.js pet-rules.js.
- **Krokodill Muki.** Kus: Anne kanali rand, Tartu, Tartumaa (118704, 115138). Mine Tartus Anne kanali randa. Silita Mukit või boat (E). Aeglaselt.
  Kood: anne-beach.js anne-beach-rules.js ja anne-beach-art.js. Loe: README B1785.
- **Lükka lehm ümber.** Leia öösel väljaspool linna magav lehmakari. Hiili kõrvale, ära jookse. Lükka (E) ja jookse siis küll.
  Kood: cow-tip.js cow-tip-rules.js cow-model.js. Loe: README B2206.
- **Peenar Toompargis.** Kus: Kogukonnaaed Toompargis, Tallinn (96, 190). Mine Toompargi aeda. Vali peenar ja istuta (E). Tule hiljem kastma ja korjama.
  Kood: garden.js garden-rules.js pantry.js.
- **Puuvill ja kangas.** Kus: Puuvillapõld Toompargis, Tallinn (83, 222). Korja küpsed tupsud (E). Koo viiest tupsust kuuris kangas.
  Kood: cotton.js cotton-rules.js.
- **Telli ilma.** Kus: Ilmajaam · Altja, Altja küla, Lääne-Virumaa (77575, -17793); Ilmajaam · Dirhami, Dirhami küla / Derhamn, Läänemaa (-70186, 25423); Ilmajaam · Ellamaa, Ellamaa küla, Harjumaa (-30188, 43486); Ilmajaam · Elu (Karja), Karja küla, Saaremaa (-117716, 102365) ja veel 76. Mine ilmajaama masti juurde (E). Vali ilm või aastaaeg. Kõik mängijad näevad seda. Vaja: €15 ilm, €40 aastaaeg.
  Kood: climate.js weather-station-rules.js weather.js season.js. Loe: README B1727.
- **Vabaõhumuuseum.** Kus: Eesti Vabaõhumuuseum, Tallinn (-5463, 838). Osta väravas pilet (E). Mine kiigele või Kuie kooli tundi. Kõht täis: Kolu kõrts.
  Kood: vabaohu.js vabaohu-rules.js vabaohu-place.js vabaohu-school.js ja vabaohu-*.js. Loe: open-air-museum.md.

## Sport

- **Suusad ja lumelaud.** Kus: Nõmme, Tallinn (-3504, 5458); Viimsi, Lubja küla, Harjumaa (5957, -9015); Väike Munamägi, Nüpli küla, Valgamaa (106416, 153326); Kuutsemägi, Arula küla, Valgamaa (95489, 155322) ja veel 1. Laenuta suusad või lumelaud (E). Sõida tõstukiga üles (E). Õhus teevad Q ja F haaret.
  Kood: slopes.js ski.js ski-hills.js ja slopes-data.js.
- **Harju tänava liuväli.** Kus: Harju tänava uisulaenutus, Tallinn (512, 346). Laenuta uisud (E). Uisuta ringi. Järsk pööre lõpeb istuli. Vaja: €4, detsember kuni veebruar.
  Kood: rink.js rink-rules.js.
- **Linnajooks.** Kus: Hirvepark, Tallinn (100, 542). Mine Hirveparki stardi juurde (E). Jookse läbi väravate, Space viib üle tõkke.
  Kood: city-run.js run.js run-rules.js. Loe: README B896.
- **Jõusaal.** Kus: Tallinn (135, -263). Mine sisse ja vali masin (E). Iga seeria on raskem ja kiirem. Pane raskus ära, enne kui käed alla annavad.
  Kood: plugins/gym/index.js plugins/gym/train.js.
- **Rulahoov.** Kus: Tallinn (689, -503). Mine Rulahoovi (E). Hoog sisse, Space hüppab, trikid on Q ja F.
  Kood: plugins/skate/index.js.
- **Tehvandi hüppemägi.** Kus: Tehvandi K90, Nüpli küla, Valgamaa (106924, 152197). Mine Otepääl hüppemäele (E). Lükka hoog sisse ja tõuka õigel hetkel: Space.
  Kood: plugins/tehvandi/index.js.
- **Ujumine.** Jookse vette. Kaldale tagasi saab ujudes, paati ka.
  Kood: movement.js travel-rules.js. Loe: README B2067.
- **Supervõime pudelist.** Kus: Treener Välk, Otepää, Valgamaa (105653, 151313); Treener Välk, Tartu, Tartumaa (117050, 116225). Leia Treener Välk Otepäält või Tartust (E). Vali superhüpe, välkjooks või kilbinahk. Vaja: €15.
  Kood: powers.js powers-rules.js. Loe: README B1042.

## Muusika ja melu

- **Oma bänd.** Kus: Prooviruum, Tallinn (-114, -224). Mine Prooviruumi ja võta pill (E). Alusta lugu ja mängi numbreid rütmis. Sõbrad võtavad teised pillid.
  Kood: plugins/band/index.js.
- **Triinu baar.** Kus: Rimmi küla, Võrumaa (113826, 180771). Sõida Võrumaale Rimmi külla. Mine sisse, tantsi või osta jook (E).
  Kood: plugins/bar/index.js.
- **Elva hiphopifestival.** Kus: Elva, Tartumaa (100570, 132901). Sõida rongi või autoga Elvasse. Lava ees liitu rahvaga (E).
  Kood: hiphop.js plugins/hiphop/index.js. Loe: README B934.
- **Räpiduell Linnahallis.** Kus: Linnahalli ees, Tallinn (1020, -850). Tule õigel tunnil Linnahalli ette. Ela kaasa ja hääleta (E). Kui lava on vaba, astu ise üles. Vaja: linna kell 15 või 21.
  Kood: rap.js rap-rules.js ja rap-*.js. Loe: README B1654.
- **Staadionikontsert.** Kus: Lilleküla staadion, Tallinn (-66, 1900). Tule õhtul staadioni väravasse. Osta pilet (E) ja mine lava ette. Vaja: €25, linna kell 19 kuni 24.
  Kood: stadium.js stadium-rules.js ja stadium-art.js. Loe: README B1508.
- **Helmi Neoon Raplas.** Kus: Ööklubi Madhouse, Rapla, Rapla, Raplamaa (3859, 48169). Sõida Raplasse ööklubisse (E). Kontsert algab iga tunni 45. minutil.
  Kood: concerts-play.js concerts.js.
- **Hard techno Tulikal.** Kus: Tulika 9/11, Tallinn (-876, 902). Mine Tulika tänavale ukse ette. Seisa rahva sekka.
  Kood: techno.js techno-rules.js.
- **Maestro Mart.** Kus: Rakvere keskväljak, Rakvere, Lääne-Virumaa (92659, 7917). Mine Rakvere ruupori juurde. Astu Mardi ette ja ütle, mis sa arvad (E).
  Kood: maestro.js maestro-rules.js. Loe: README B1516.
- **Lõõtsamängija.** Kus: Balti jaama ootepaviljon, Tallinn (206, -220). Mine ootepaviljoni ette. Pane kaks eurot kübarasse (E). Vaja: €2.
  Kood: busker.js busker-rules.js accordion.js.
- **Vanalinna katused.** Kus: Raekoja plats, Tallinn (624, 127). Seisa vanalinnas seina ees ja hoia Space all. Jookse katuselt katusele.
  Kood: rooftops.js rooftops-rules.js climb-rules.js movement.js. Loe: README B1026.
- **Jõuluturg.** Kus: Raekoja plats, Tallinn (624, 127). Mine jõulude ajal Raekoja platsile. Osta letist midagi sooja (E). Vaja: jõuluaeg.
  Kood: market.js market-rules.js market-live.js ja market-*.js.
- **Jõuluvana.** Kus: Vanalinn, Tallinn (624, 127). Kuula kelli vanalinna ümber. Räägi jõuluvanaga (E). Vaja: 23.–27. detsember.
  Kood: santa.js santa-rules.js ja santa-*.js. Loe: README B1937.

## Linnas

- **Viru keskus.** Kus: Tallinn (1226, 172). Mine uksest sisse (E). Vaata korruste plaani. Poodi saab lihtsalt sisse jalutada.
  Kood: mall.js mall-rules.js mall-lift.js malls.js ja mall-*.js. Loe: lifts.md indoor-plans.md.
- **Uued riided.** Kus: Riidepood, Tallinn (1205, 305). Mine riidepoodi. Proovi riideid (E).
  Kood: plugins/boutique/index.js shop-rooms.js appearance.js. Loe: README B1442.
- **Juuksur.** Kus: Industry62 maja, Tallinn (0, 0). Mine kontorimaja juuksuri ukse juurde. Vali soeng (E).
  Kood: prompts.js office-rules.js hair.js. Loe: README B910.
- **Avalik saun.** Kus: Kalamaja Leililaev, Tallinn (131, -604). Mine Vana-Kalamaja sauna. Viska kerisele leili (E).
  Kood: shops.js shop-rules.js.
- **Söök tänavalt.** Kus: Pardiburger, Tallinn (84, 59); Burgerikunn, Tallinn (197, -192); Sõõrikusaar, Tallinn (-312, -93); Kringliklubi, Tallinn (-325, -113). Mine poodi või kioski juurde (E). Vali söök. Ampsu võtab F.
  Kood: shops.js shop-rules.js snack.js.
- **Toit kulleriga.** Ava telefonis Toit. Vali söök ja oota kullerit. Kuller annab toidu kätte, ampsu võtab F.
  Kood: foodapp.js couriers.js couriers-rules.js purse.js.
- **Raeapteek.** Kus: Tallinn (661, 68). Mine Raekoja platsil apteeki (E). Osta midagi, mida keegi ei soovita.
  Kood: raeapteek-rules.js shops.js shop-rules.js ja raeapteek-art.js.
- **Legendaarne seapraad.** Kus: Vabaduse väljak, Tallinn (529, 552). Mine Vabaduse väljakule. Uuri taldrikut (E).
  Kood: dish.js prompts.js.
- **Vabadussammas ja auruvedur.** Kus: Vabadussõja võidusammas, Tallinn (502, 489); Auruvedur L-2317, Tallinn (64, -74). Mine samba või veduri juurde. Tee telefoniga pilt.
  Kood: victory.js loco.js spots.js.
- **Küünal kalmistul.** Kus: Kalmistu · Rahumäe, Tallinn (-1749, 5190); Kalmistu · Filtri tee, Tallinn (1788, 1852). Mine kalmistu mälestuskivi juurde. Vali „Mälesta“ (E).
  Kood: cemetery.js cemetery-rules.js ja cemetery-data.js.
- **Üle kaarsilla.** Kus: Kaarsild, Tartu, Tartu, Tartumaa (117755, 114804). Mine Tartus kaarsillale. Roni kaarele ja kõnni teise otsa.
  Kood: kaarsild.js kaarsild-rules.js ja kaarsild-*.js. Loe: README B1782.
- **Pärnu rand.** Kus: Pärnu rannapromenaad, Pärnu, Pärnumaa (-12279, 118783). Sõida Pärnusse. Mine rannale ja leia Jäätisejänku.
  Kood: parnu.js parnu-rules.js.
- **Valga ja Valka.** Kus: Valga, Valgamaa (79200, 183456). Sõida rongiga Valgasse. Jaluta ja tervita naabreid.
  Kood: valka.js valka-rules.js.
- **Teleintervjuu.** Kus: Lastekodu 48, Tallinn (2365, 1274). Mine Tervisekassa ukse juurde. Anna Mirjamile intervjuu (E).
  Kood: tv.js tv-rules.js. Loe: README B1514.
- **Viktoriin ja eksam.** Mine ükskõik millise kooli ukse juurde. Vali viktoriin või eksam (E).
  Kood: exam.js exam-rules.js prompts.js. Loe: README B1946.
- **Graffiti.** Seisa maja seina ees ja vajuta T. Joonista ja salvesta. Teised näevad seda ka.
  Kood: graffiti.js prompts.js. Loe: README B2104.
- **Istu pingile.** Leia pink, soovitavalt vaatega. Istu maha (E).
  Kood: benches.js bench-rules.js.
- **Tervisepunkt Kajakas.** Kus: Tallinn (-3784, -2503). Mine haavatuna Kopli tervisepunkti. Räägi õega (E).
  Kood: health-point.js health-point-rules.js.
- **Arendajate hommikuring.** Kus: Kontori ees, Tallinn (11, 5). Tule hommikul kontori ette. Nooguta kaasa või räägi ise (E).
  Kood: standup.js standup-rules.js ja standup-*.js. Loe: README B1908.
- **Tõukside Liit.** Kus: Tõukside Liit · kontor, Tallinn (1571, 101). Mine Tõukside Liidu kontorisse (E). Küsi luba või õlita asja (E). Vaja: raha.
  Kood: plugins/touksiliit/index.js plugins/touksiliit/rules.js.
- **Kaevandusrong.** Kus: Väike-Pungerja küla, Ida-Virumaa (152081, 21709). Sõida Jõhvist tööstusbussiga kaevandusse. Mine liftiga alla (E).
  Kood: plugins/kaevandus/index.js idavirumaa.js idavirumaa-rules.js.
- **Avasta Eesti asulad.** Sõida mõnda uude kohta. Vaata telefonist Avastajat: seal on märgid ja linnad.
  Kood: explorer.js explorer-rules.js town-lore.js ja explorer-badge.js. Loe: explorer.md.

## Kodu ja raha

- **Oma korter.** Kus: Korter, Tallinn (-9, 1). Osta kontorimajas korteri võti (E). Sees saab mööblit osta ja paigutada. Vaja: €75.
  Kood: plugins/home/index.js plugins/home/use.js home-store.js. Loe: README B2077.
- **Päris kodu.** Kus: Maakler Mõnus, Tallinn (521, 663). Vaata kuulutusi telefonist: Kodud. Lepi aeg kokku ja mine maja ukse ette. Kauple ja osta (E). Vaja: raha.
  Kood: estate.js portal.js portal-rules.js broker-talk.js plugins/maakler/rules.js homelock.js. Loe: luxury-homes.md.
- **Luksuskodud.** Kus: Villa Tormilind, Tallinn (-902, -3562); Penthouse Pilvepiir, Tallinn (1374, 407); Katlamaja, Tallinn (-1923, -2504); Klindimaja, Tallinn (4426, -1448) ja veel 3. Mine maja juurde ja vaata aknast sisse. Ostmine käib nagu teistel kodudel: telefonis Kodud. Vaja: väga palju raha.
  Kood: luxury.js luxury-rules.js luxury-room.js ja luxury-*.js. Loe: luxury-homes.md.
- **Ehita ise maja.** Kus: Ehitusplats, Rapla, Ülejõe küla, Raplamaa (6300, 49281). Võta krunt (E). Raiu metsatukas palke. Ehita vundament, seinad, katus ja aknad. Vaja: €50 ja palgid.
  Kood: build.js build-rules.js grove.js ja build-steps.js.
- **Pokker ja piljard kodus.** Kus: Korter, Tallinn (-9, 1). Osta kodus poest pokkeri- või piljardilaud. Mine laua juurde ja alusta (E). Sõbrad saavad kaasa mängida. Vaja: oma kodu ja laud.
  Kood: home-poker/play.js home-poker/rules.js billiards/play.js billiards/rules.js. Loe: home-poker.md billiards.md.
- **Kasiino Kuldne Tamm.** Kus: Tallinn (1955, 478). Vaheta kassas raha žetoonide vastu (E). Istu lauda või automaadi taha (E). Vaheta lõpuks žetoonid tagasi.
  Kood: plugins/kasiino/life.js plugins/kasiino/places.js casino-rules.js blackjack-rules.js. Loe: casino.md.
- **Hoius ja laen.** Kus: Kalevipoja Pank, Tallinn (540, 514); Vana Toomase Hoius, Tallinn (621, 124); Tuuleveski Krediit, Tallinn (-341, -156). Ava telefonis Pank või mine automaadi juurde (E). Pane raha kontole või tähtajaliseks hoiuseks.
  Kood: bankapp.js bank.js purse.js bank-rules.js deals.js inkasso.js. Loe: money.md.
- **Börs.** Ava telefonis Pank › Börs. Osta väike kogus ja oota. Müü enne, kui naaber müüb.
  Kood: bourse.js bourse-more.js invest-rules.js. Loe: README B1569.
- **Kindlusta tänav.** Mine poodi sisse. Räägi omanikuga (E või K). Vaata makseid telefonist: Kindlustus.
  Kood: insure.js insure-rules.js. Loe: money.md.
- **Kohver: 30 päeva.** Ava telefonis Proovi › Kohver. Osta, sõida teise linna ja müü. Nädala parim on edetabelis.
  Kood: kohver.js kohver-rules.js ja kohver-lines.js.
- **Peastarvutus.** Kus: Paat Pranglile, Tallinn (5012, -3302); Prangli maja, Lääneotsa küla, Harjumaa (15240, -20720). Ava telefonis Proovi › Peastarvutus. Arvuta kiiresti ja õigesti. Võitja sõidab Pirita kailt paadiga Pranglile (E).
  Kood: math.js math-rules.js plugins/prangli/index.js.
- **Oma auto.** Kus: Autosalong Neli Ratast, Tallinn (-1477, 910). Mine Autosalongi Neli Ratast. Vali auto ja tee proovisõit (E). Ostetud auto toob telefon: Sõidukid.
  Kood: plugins/salong/life.js salon-rules.js salon-street.js salon-drive.js autod.js. Loe: salon.md.
- **Garaaž.** Kus: Tallinn (503, 479). Sõida oma autoga kodu garaaži (U). Vaata teiste garaaže (F). Vaja: oma auto.
  Kood: plugins/garaaz/index.js garage-state.js autod.js. Loe: README B2073.
- **Firma: tõuksirent.** Kus: Tõuksihall, Põhja puiestee, Tallinn (514, -632). Ava telefonis Töö › Firmad ja vali tõuksirent. Käi hallis: akud, remont, inimesed (E). Vaja: algkapital.
  Kood: business.js business-rules.js business-hall.js business-people.js ja business-*.js. Loe: business.md.
- **Firma: kohvik.** Kus: Kohvik Kõrvetis, Tallinn (190, -602). Mine kohvikusse. Osta koht ja mine ise leti taha (E). Vaja: algkapital.
  Kood: cafe.js cafe-rules.js cafe-street.js plugins/kohvik/life.js ja cafe-lines.js. Loe: business.md.
- **Firma: baar.** Kus: Baar Vaikne Nurk, Tallinn (-5, 1298). Mine baari ja räägi (E). Osta baar, vali õhtu ja esineja. Vaja: algkapital.
  Kood: bar.js bar-rules.js bar-street.js plugins/nurk/life.js ja bar-*.js. Loe: business.md.
- **Firma: autotöökoda.** Kus: Töökoda Viltune Velg, Tallinn (-1026, -943). Mine Koplis töökotta. Osta töökoda või too oma auto remonti (E). Vaja: algkapital.
  Kood: repair.js repair-rules.js repair-street.js plugins/velg/life.js ja repair-*.js. Loe: business.md.
- **Firma: laevatehas.** Kus: Allveelaevahall, Tallinn (-225, -1567). Mine Allveelaevahalli. Osta tehas kapteni laua juures (E). Keevita ise kaasa. Vaja: suur algkapital.
  Kood: yard.js yard-rules.js yard-launch.js plugins/laevatehas/life.js ja yard-*.js. Loe: business.md.
- **Firma: lumesahad.** Kus: Lükkaja õu, Tallinn (-1979, 3530). Mine Mustamäe õue. Asuta lumefirma (E) ja sõida masin välja. Vaja: algkapital.
  Kood: plough.js plough-rules.js plough-street.js ja plough-*.js. Loe: business.md.
- **Firma: veokid.** Kus: Muuga garaaž, Muuga küla, Harjumaa (12465, -6063); Tartu garaaž, Soinaste küla, Tartumaa (117163, 119410); Pärnu garaaž, Pärnu, Pärnumaa (-10013, 116222). Mine Muuga, Tartu või Pärnu garaaži. Asuta veofirma (E). Vaja: algkapital.
  Kood: haul-firm.js haul-firm-rules.js haul-firm-yard.js ja haul-firm-lines.js. Loe: business.md.
- **Firma: prügivedu.** Kus: Oma õu, Tallinn (6109, 1097). Mine Silde tänava õue. Asuta prügifirma (E) ja vali esimesed kliendid. Vaja: algkapital.
  Kood: waste-firm.js waste-firm-rules.js waste-firm-street.js waste-story.js ja waste-firm-*.js. Loe: business.md waste-story.md.
- **Suurprojekt koos teistega.** Kus: Tuule torn, Tallinn (1421, -273); Kajaka sadam, Tallinn (3365, -705). Ava telefonis Töö › Firmad › projektid. Pane raha sisse ja hääleta. Käi ehitust vaatamas (E). Vaja: osamaks.
  Kood: project.js project-rules.js project-site.js ja project-*.js. Loe: business.md.
- **Üüri kodu välja.** Ava telefonis Vara › Kodud. Pane kodu üürile ja vali üürnik. Käi remonti tegemas (E). Vaja: teine kodu.
  Kood: rent.js rent-rules.js rent-room.js rent-page.js ja rent-*.js. Loe: business.md.
- **Kaubaturg.** Hoia saak või jupp alles, ära müü kohe. Ava telefonis Töö › Firmad › Kaubaturg. Pane hind ja oota.
  Kood: goods.js market-goods-rules.js. Loe: market.md.
- **Töötukassa.** Kus: Töötukassa · Tallinn, Tallinn (2598, 1363); Töötukassa · Tartu, Tartu, Tartumaa (118001, 115223); Töötukassa · Pärnu, Pärnu, Pärnumaa (-12284, 117298); Töötukassa · Narva, Narva, Ida-Virumaa (196476, -250). Mine Töötukassasse (E). Räägi nõustajaga.
  Kood: tookassa.js tookassa-rules.js. Loe: README B1698.

## Pahandused

- **Põgene politsei eest.** Tee pahandust, kuni tähed süttivad. Kao silmist ja oota, kuni tähed kustuvad. Kinni jäädes rabele käeraudadest lahti.
  Kood: police-play.js chase.js cuffs.js record.js. Loe: police.md.
- **Rusikavõitlus.** Pane relv ära: 0. Löömine: hiir. Tõrje: Z.
  Kood: melee.js fists.js.
- **Relvapood.** Kus: Relvapood, Tallinn (-943, -1541); Padrunipunker · relvad Balti jaama turul, Tallinn (-16, -276); Alma äri, Tallinn (229, -327). Mine relvapoodi (E). Osta relv, padrunid või granaat. Relva vahetab 1–4.
  Kood: gear.js gear-rules.js weapons.js weapons-play.js service-places.js.
- **Muugi lukk lahti.** Kus: Vanaproua Sõstrapõõsa korter, Tallinn (-79, 89); Ärimees Kõrvitsa korter, Tallinn (241, 660); Kunstnik Pintslimehe korter, Tallinn (-266, -591); Pensionär Kapsapea korter, Tallinn (-1398, 1243) ja veel 3. Mine korteri ukse juurde (E). Lükka tihvtid õigel hetkel üles: Space. Kui luku rikud, läheb alarm.
  Kood: burglary.js burglary-rules.js homelock.js. Loe: README B871.
- **Röövi mängijat.** Mine jalgsi teise mängija kõrvale. Vali „Rööv“ (E). Jookse.
  Kood: rob.js ja rob-rules.js. Loe: README B870.
- **Sõjaväelinnak.** Kus: Paldiski linnak, Paldiski, Harjumaa (-37090, 11195); Tapa linnak, Tapa, Lääne-Virumaa (69476, 20079); Ämari lennubaas, Ämari alevik, Harjumaa (-29427, 20396). Leia auk aias või poe varustusveoki kasti (E). Hoia valvurite vaatest eemale. Istu tanki (E).
  Kood: camps.js camps-rules.js camps-art.js tank.js. Loe: README B1572.
- **Don Kilu jõuk.** Kus: Kopli tühermaa, Tallinn (-2975, -2540). Tule täistunnil Kopli tühermaale. Löö kuus sukkmaski pikali. Siis tuleb Don Kilu ise.
  Kood: mob.js mob-rules.js. Loe: README B880.
- **Põlva–Võru gängisõda.** Sõida Põlva- või Võrumaal väikestel teedel. Näed kähmlust? Sekku või lepita (E).
  Kood: gangs.js gang-rules.js. Loe: README B1494.
- **Riigivisiidi korteež.** Oota kesklinna suurtel tänavatel korteeži. Mine jalgsi maasturi lähedale (E). Võida ihukaitsjad ja sõida minema.
  Kood: motorcade.js motorcade-rules.js. Loe: README B1476.
- **Oma jõuk.** Kus: Kopli laoruum, Tallinn (-4527, -3003); Sõjamäe garaaž, Tallinn (5673, 2019); Kadaka töökoda, Tallinn (-4201, 3507); Mänsaku garaaž, Tallinn (-2027, 2818) ja veel 4. Ava telefonis Inimesed › Jõuk ja tee oma jõuk või ühine. Ostke peidik. Peidikust algavad jõugu tööd (E). Vaja: €100.
  Kood: crew.js crew-rules.js crew-hideout.js crew-job.js ja crew-*.js. Loe: README B1740.
- **Maksa laksumaks.** Vaata telefonist Pank › e-Laks, palju sa võlgu oled. Maksa seal või räägi ametnikuga (E).
  Kood: elaks.js laks-officer.js laks-job.js. Loe: README B2135.

## Koos teistega

- **Brigaad.** Ava telefonis Inimesed › Brigaad. Kutsu lähedal olev mängija. Alustage koos missiooni kaardilt.
  Kood: party.js party-rules.js perks.js. Loe: missions.md.
- **Vestlus.** Vajuta Enter või ava telefonis Vestlus. Kirjuta ja saada.
  Kood: chat.js phone.js voicechat.js.
- **Räägi päriselt.** Lülita ☰ › Seaded alt mikrofon sisse. Hoia rääkides ~ all või telefonis nuppu „Räägi“.
  Kood: voicechat.js voicechat-rules.js. Loe: README B1518.
- **Saada kingitus.** Kus: Kalamaja Kribu-Krabu, Tallinn (-57, -418); Meie Toidukaubad, Varbola küla, Raplamaa (-15840, 43935). Mine kinkidega poodi. Vali kink ja saaja (E).
  Kood: gifts.js gift-rules.js. Loe: README B1483.
- **Korralda sündmus.** Ava telefonis Uudised › Sündmused. Vali koht ja aeg. Kutse läheb kõigile, kes on mängus.
  Kood: events.js events-rules.js.
- **Selfi Pildiseinale.** Ava telefonis Kaamera. Tee pilt ja jaga. Vaata Pildiseina ja pane teistele südameid.
  Kood: snaps.js focus.js. Loe: README B1312.
- **Vilks.** Ava telefonis Kaamera › Vilks. Libista järgmise klipini. Tee oma klipp viimastest sekunditest.
  Kood: vilks.js vilks-tape.js vilks-clips.js ja vilks-*.js. Loe: phone.md.
- **Valimised.** Ava telefonis Uudised › Valimised. Liitu parteiga ja jaga bussi juures voldikuid (E). Hääleta. Pühapäeval loetakse hääled.
  Kood: election.js election-rules.js canvass.js.
- **Istu sõbra autosse.** Mine teise mängija auto juurde. Istu kõrvale (E).
  Kood: seats.js rides.js. Loe: README B2079.
- **Sama mängija telefonis.** Vali ☰ › Seaded › Mäng › Seo seade. Ava teises seadmes QR-kood või kirjuta kood.
  Kood: link.js link-boot.js ja link-*.js. Loe: devices.md.

## Telefon

Telefon avaneb klahviga O. Plaadi sees on lehed, iga lehe taga fail, mis selle joonistab. Osad: phone-ui.js, kohad: phone-groups-rules.js. Loe: phone.md.

- **Sõnumid**: Sõnumid (phone.js), Vestlus (phone-doors.js)
- **Inimesed**: Sõbrad (friends.js), Jõuk (crew.js), Brigaad (party.js)
- **Töö**: Tööd (work.js), Tööotsad (job-book.js), Firmad (business.js), Veod (haul-app.js), Jasper (jasper.js)
- **Pank**: Konto (bankapp.js), Kulud (costs.js), Börs (bourse.js), Kindlustus (insure.js), e-Laks (elaks.js)
- **Mina**: Mina (mina.js), Maine (fame-app.js), Edetabelid (scores.js), Avastaja (explorer.js), Linnad (town-lore.js), Numbrid (plate-hunt.js), Linnud (nature-book.js), Loomad (nature-book.js), Kalad (fish-book.js), Vrakid (fish-room.js), Otsitav (known.js)
- **Vara**: Sõidukid (autod.js), Kodud (portal.js), Kaardilugeja (codriver.js)
- **Kaamera**: Kaamera (snaps.js), Pildisein (snaps.js), Vilks (vilks.js)
- **Uudised**: Uudised (news.js), Sündmused (events.js), Hoiatused (alarm.js), Valimised (election.js)
- **Takso**: Takso (taxi-phone.js)
- **Toit**: Bolt Food (foodapp.js), Wolt (foodapp.js)
- **Post**: Post (kutse.js)
- **Proovi**: Mida proovida (tried.js), Peastarvutus (math.js), Kohver (kohver.js)

## Kus mis koodis on

Iga mängulisa on üks moodul, mis haagib end faili game.js konksudele; kogu loetelu on failis features.js. Puhtad reeglid on failides *-rules.js ja neid saab Node’is importida; testid on `tests/<nimi>.test.mjs`.

| Mis | Kust alustada | Juhendid (docs/) |
| --- | --- | --- |
| Mängu käivitus ja konksud | main.js, game.js, features.js, plugins.js, start.js, loading.js, join.js | first-load.md, architecture-review.md, structure-review.md, game-loop-review.md, practices-review.md |
| Uus lisa, tööjaotus, testid | tests/, dev/, tools/ | contributing.md, ai-workflow.md, tour.md, screenshots.md, draws.md, solids.md |
| Server ja salvestus | server.mjs, server/state.mjs, server/msg/, net.js, progress-rules.js, progress.js, name-store.js | play-time.md |
| Kaart ja teekond | big-map.js, spots.js, trip.js, trip-rules.js, mission-starts.js | places.md, middle-level.md, far-country.md |
| Linn: majad, teed, maastik | city.js, townhouse.js, road-art.js, facades.js, server/ | roads.md, roads-etak.md, gravel.md, highways.md, city-model-bridges.md, stations.md, indoor-plans.md, lifts.md |
| Liiklus ja sõidukid | road-art.js, motion.js, rides.js, car-models.js, seats.js | driving.md, car-list.md, blender-models.md |
| Inimesed ja jutud | folk.js, chats.js, talk.js, voice.js | street-people.md, news-talk.md |
| Liikumine ja füüsika | movement.js, melee.js, airborne-rules.js, fall-core.js | physics.md, physics-core.md |
| Sisend: klahvid, pult, puude | keys.js, actions.js, gamepad.js, touch.js, controls-data.js | gamepad.md |
| Ekraan, aknad, telefon | hud.js, window-ui.js, phone.js, phone-ui.js, phone-groups-rules.js, menu.js | ui.md, phone.md, labels.md, choices.md |
| Raha ja maine | earn.js, earn-rules.js, purse.js, fame-rules.js, stats.js | economy.md, money.md, reputation.md |
| Tööd ja missioonid | job-registry.js, job-list.js, job-book.js, mission.js, missions.js, mission-list.js, series-rules.js | jobs.md, missions.md, series.md |
| Firmad | business.js, firm-rules.js, firms.js, firm-page.js | business.md |
| Pilt: tuum ja renderdajad | tuum-scene.js, own/start.js, tuum/ | tuum.md, tuum-maailm.md, own-renderer.md, own-gl.md, renderer-differences.md, webgpu-migration.md |
| Välimus ja liikuvad asjad | art.js, surface.js, cloth-show.js, cloth-look.js | art-direction.md, cloth.md |
| Film, treiler, kaanepilt | cover.js, cinema.js | film.md, trailer.md, cover.md |
