# Mängu moodulite ülevaatus B972

17.12.2026 · [60c0f82](https://github.com/lihtsaltrobi/suur_touksivargus/tree/60c0f82)

Esmalt tasub kaitsta linna käivitumist katkise minimängu eest ja fikseerida sisendi töötlemise järjekord. Seejärel saab sõltuvustsükli lahti võtta ilma klahvide käitumist muutmata.

## Kuidas kontrollisin

Lugesin TypeScripti süntaksipuust välja kohalikud impordid, sealhulgas sõneliteraaliga dünaamilised impordid. Alguspunktid olid index.html kaks skripti, server.mjs ja serveri loetletud 21 minimängu index.js faili. Kõik 260 projekti JS- ja MJS-moodulit olid neist saavutatavad. Välja jäid teegid, tööriistad, testid ja andmefailid. Graafi jõudmine moodulini ei tõesta iga selle funktsiooni kasutamist.

## Esimesed parandused

- **B994**. Kõik 21 mängu ekspordivad manifesti, enter ja exit. server.mjs real 26 piisab aga kausta nimest. public/main.js real 52 ootab Promise.all kõiki importe korraga. Üks poolik kaust peatab mängu enne nimevalikut. Kontrollida kausta ja mooduli lepingut ning katsetada käivitust ühe katkise mänguga.
- **B985**. public/features.js impordib 58 moodulit. public/game.js saab 64 otseimporti. Viie järjestatava konksu 249 kutse hulgas on 30 sama liigi ja järjekorranumbriga rühma. Neist kahes onKey ja seitsmes onPrompt rühmas võib esimene vastaja ahela lõpetada. Näiteks keys.js real 24 ja chores.js real 75 käsitlevad mõlemad X-klahvi järjekorranumbriga 50. Anda neile selge järjekord ning testida katkestamist ja kattuvaid E-vihjeid. Kaadrikonksud käivituvad kõik.
- **B984**. Graafis on üks mitmest moodulist koosnev tugevalt sidus komponent. rides kutsub weapons-play funktsiooni fuelBlast ja vastassuunas kutsutakse dismount. police-play ja pickups sõltuvad vastastikku funktsioonide officerDrop ning spawnSquad kaudu. Samasse rühma kuuluvad input, busride, melee ja wounds. Viia hiirelukustus eraldi moodulisse ja siduda vastastikused tegevused käivitamisel. Kontrollida uuesti kogu graafi, bussi kasutamist, plahvatust ja vahistamist. **Tehtud:** hiirelukk on `pointer.js`, sõidukist maha `dismount.js` (rides.js registreerib), lähim politseinik ja maha lastud politseiniku konks `officers.js` (pickups.js registreerib); `tools/import-cycles.mjs` ei leia `public/` kaustas ühtki tsüklit.
- **B989**. server.mjs ridadel 166–452 on samas sõnumikäsitlejas asukoht, tabamused, võistlused, erasõnumid ja korter. Eristada valdkonnad, säilitada ühendusepõhised piirangud ning testida koos saabuvat positsiooni ja tegevust. Huvipunkti varajane tagastus real 335 peab endiselt kehtima.

## Moodulite piirid

| Pilet | Praegune vastutus | Muudatus ja kontroll |
| --- | --- | --- |
| B986 | city.js, 676 rida, 48 importijat | Eraldada kontori geomeetria alates reast 133 ja teed alates reast 309. Kaarditükkide laadimine jääb city funktsiooni. Kontrollida servi ja kontori ust. |
| B987 | hud.js, 635 rida | Viia taust, suum ja lohistamine ridadelt 94–153 ning markerid ja joonistus alates reast 202 kaardimoodulisse. Võrrelda mõlemat kaarti puute ja hiirega. |
| B988 | art.js, 644 rida | Hoida algkujundid eraldi tegelasest ja sõidukitest, mis algavad ridadel 131 ja 394. Säilitada vanad ekspordid ja jagatud materjalid. |
| B993 | duel, jaakeegel, kaevandus ja tunnel laadivad rooms.js ise | Anda world kaudu mängu konkreetse külastusega seotud väljumisfunktsioon. Testida hilinenud kutset pärast toa vahetust ning tunneli eri väljapääse. |

Nimetamisel tasub järgida olemasolevat jaotust. Näiteks math-rules.js sisaldab arvutusreegleid, math.js seob need telefoniga ja server/math.mjs haldab vooru. Uued abimoodulid peaksid kasutama vastava tegevuse nime. Üldine failide ümbernimetamine muudaks paljusid impordiridu korraga.

## Mida liita ja eemaldada

Võrdlesin funktsioonide kehasid pärast tühikute ühtlustamist ja lugesin kattuvad kohad üle.

- **B990**. Sama salvestusfunktsioon kordub failides canvass, cider, cotton, garden, kutse, secret, smuggle ja work. Jagada nimepõhist lugemist ja kirjutamist. Jätta iga tegevuse taastamisreeglid ja võtmed alles.
- **B991**. blocks real 151 ja ctf real 99 loovad sama lasujälje. Anda ühisele funktsioonile ruumi juur ning säilitada 110 ms järel koristus.
- **B992**. band real 82 ja laulupidu real 51 loovad sama heliväljundi. Jagada sõlme loomist ja helitugevuse arvutust, hoida sõlmed eraldi.
- **B996**. noUnusedLocals andis 20 kontrollimist vajavat teadet, näiteks camp.js spruce ja pets.js validBirth. Kustutada kasutamata seosed alles pärast kõrvalmõjude kontrolli. Tervete failide eemaldamiseks tõendeid ei leitud.
- **B995**. README juhis lisada public/plugins alla kaust ja server taaskäivitada vastab laadurile. Pealkiri „Nine plugins” lubas üheksat mängu, nimekirjas oli kümme näidet ja laaduris 21 mängu. Siduda kaustanimed mängunimede ja alguskohtadega ning kontrollida loetelu testis.
