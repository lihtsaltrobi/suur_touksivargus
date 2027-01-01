// B2290: what a line of the task (top left, hud.md) may look like, and what each of them is about. Pure: goal-lines.js opens
// the window, tests/goal-lines.test.mjs measures the lines.
// A line says the next step so that it is understood alone, also by one who comes back days later: a verb, what, where or to
// whom, and how long there is. No name of a job before it, no key that a phone has not, at most MOST characters on a phone.
export const MOST=72
// A long name in the middle gives way, the verb before it and the numbers after it do not.
export function fit(head,name,tail='',most=MOST){
  const room=most-[...head].length-[...tail].length,c=[...String(name)]
  return head+(c.length<=room?name:c.slice(0,Math.max(6,room-1)).join('').trimEnd()+'…')+tail
}
// What one can be told to do. A new line begins with one of these; a verb that is missing here is added here.
export const verbs=new Set(('Aita Aja Alusta Anna Astu Hiili Hoia Istu Jaluta Jookse Joo Juhi Järgne Kaitse Kaeva Keera Keri Kiigu Kleebi Korja Kutsu Kuula Kõnni Küsi Lao Lase Laula Leia Liigu Loe Lükka Löö Lööge '+
  'Mine Müü Näita Oota Osta Otsi Pane Peata Peatu Pese Pista Proovi Puhasta Puista Põgene Põikle Püsi Püüa Raiu Räägi Saada Sihi Sorteeri Sõida Söö Süüta Tagurda Tambi Tantsi Tee Telli Too Tooge Triigi Tule Tulista Tõmba Tõsta Tühjenda '+
  'Kiirenda Naudi Sörgi Vabasta Uuri Vaata Vali Valmistu Vasta Vii Viige Villi Viska Võitle Võta Väldi Väljuge Välju Väsita Ära Ärge Avage Ava Eralda Korista Kontrolli Otsige Oodake Peida Pöördu Seisa Vajuta Täida Haara Hüppa Jaga Jõua Kogu Mängi Sea Säti Sulge Sisene Toida Varja Veereta Helista Vaheta Keevita Varitse Käi Kata Jää Kogune Kogunege Värvi Seo Võtke Paku Puhka Maksa Koputa Panusta Keeruta Viska Loobu Naudi Seleta Hinga Pange Lõika Vala Pildista Vabanda Suru Hoidke Ütle Võrdle Kauple Kogu Hüüa Lepi Laadi Kirjuta Kanna Tehke Minge').split(' '))
const verbFirst=s=>{const w=s.match(/^\p{L}+/u)?.[0]||'';return verbs.has(w)}
// Of a mission's text, which tells a little story, the sentence that says what to do; a question is answered in its window.
export function order(text,asks=false){
  const all=String(text).match(/[^.!?]+[.!?“”"]*/gu)?.map(s=>s.trim()).filter(Boolean)||['']
  if(asks)return fit('Vali: ',all.findLast(s=>s.endsWith('?'))||all.at(-1))
  return all.find(verbFirst)?.replace(/\.$/,'')||text
}
// Why a line is not good enough, or ''. text: as a phone shows it (forTouch in hud-rules.js). dial: the numbers of a craft one steers.
export function fault(text,dial=false){
  const s=String(text||'').trim(),n=[...s].length
  if(n>MOST)return 'too long: '+n+' of '+MOST
  if(/(?!⚠)\p{Extended_Pictographic}|→/u.test(s))return 'a sign instead of words'
  if(dial)return ''
  const first=s.replace(/^(?:[⚠\s]|\p{Lu}{5,} · )+/u,'').match(/^\p{L}+/u)?.[0]||''
  return verbs.has(first)||verbs.has(first[0]?.toUpperCase()+first.slice(1))?'':'no verb first: '+s
}

// ---- What each line is about, by the id its module says it with: G.goal(id, text) (game.js), or the element's id.
// job: an entry of the job book (job-list.js) with the same words; what: one sentence; gets: what one has of it; lose: what giving
// up costs, shown before it is done; no `lose`: it cannot be given up, or passes by itself. dial: a craft's numbers.
const seeing='Midagi võita ega kaotada ei ole.',half='Tasu ei saa. Raha ega asju sult ei võeta.'
export const lines={
  courier:{job:1,lose:'Pakk läheb kontorisse tagasi ja selle eest tasu ei saa.'},
  taxi:{job:1,lose:'Kui sõitja on peal, astub ta välja ega maksa.'},
  work:{title:'Tööring',what:'Tee tööringi punktid läbi, siis saad tasu.',lose:half},
  chores:{job:1,lose:half},saared:{job:1,lose:half},
  kivivise:{job:1,lose:'Kivi jääb randa. Seal on tal sõpru.'},lambad:{job:1,lose:'Lambad jäävad sinna, kus nad on. Teised võivad edasi ajada.'}, // B2417
  lumi:{job:1,lose:'Annad labida tagasi. Raha saad ainult selle eest, mis on juba tehtud.'},
  nightplough:{job:1,lose:'Viid traktori ära. Raha saad ainult selle eest, mis on juba lükatud.'},
  waste:{job:1,lose:'Selle ringi eest tasu ei tule. Juba tehtud töö läheb kaotsi.'},
  sorting:{job:1},errand:{job:1,lose:'Tasu ei saa. Juba ostetud kauba raha tagasi ei tule.'},
  vedu:{job:1,lose:'Koorem jääb maha ja selle veo eest tasu ei saa.'},
  plough:{title:'Lumefirma',what:'Tellija maksab lumefirmale, kui tema õu on õigeks ajaks puhas.',gets:'Raha läheb firma kassasse.'},
  smuggle:{title:'Salavedu',what:'Ostsid Tamsalu salaturult kasti kaupa. Teises linnas maksab diiler selle eest rohkem.',gets:'Müügiraha, kui jõuad diilerini.',lose:'Kast läheb kaotsi ja makstud raha tagasi ei saa.'},
  salakaup:{job:1},
  hobusevaras:{job:1,lose:'Hobune jääb Heinole. Vellolt saad töö hiljem uuesti.'},
  vargamae:{job:1,lose:'Selle töö eest tasu ei saa.'},vabaohu:{job:1,lose:'Kirves jääb sinna, kus see on. Kustilt saad töö uuesti.'},
  udunefoto:{job:1},loomaaed:{job:1},kevadtuli:{job:1},cider:{job:1,lose:'Korjatud õunad ja käärima pandud siider lähevad kaotsi.'},
  kutse:{job:1,lose:'Laagris tehtu läheb kaotsi. Uus kutse tuleb hiljem.'},
  jasper:{job:1},kapajev:{job:1},varbola:{job:1},vosu:{job:1},codriver:{job:1,lose:'Kaardilugeja läheb solvunult minema ja selle sõidu eest tasu ei saa.'},
  jaatee:{title:'Jäätee',what:'Talvel läheb Rohukülast Heltermaale tee üle mere jää. Sõida 10–25 või 40–70 km/h, vahepealsel kiirusel hakkab jää lainetama. Hoia eesoleva autoga 250 m vahet ja ära peatu.',gets:'Pääsed üle mere ilma praamita. Raha selle eest ei maksta.'},
  turniir:{job:1,lose:'Kaotad selle võitluse. Raha sult ei võeta.'},fishing:{job:1},
  anthem:{title:'Jaama laulumehed',what:'Mehed jaama ees laulavad sulle, kui tood neile paki suitsu.',gets:'Laulu ja hea sõna.',lose:'Mehed jäävad suitsuta. Ostetud paki raha tagasi ei tule.'},
  deal:{title:'Panga tehing',what:'Panid oma raha tehingusse. Räägi osalistega, siis selgub, kas see läks hästi.',gets:'Raha tagasi ja kasumi, või kaotad kokku lepitud osa.'},
  canvass:{title:'Libe nagu angerjas',what:'Kampaaniamüüjad tahavad sulle tänaval midagi müüa. Lähe neist mööda nii, et nad kätte ei saa.',gets:'Väikese auhinna, kui kõigist möödud.'},
  run:{title:'Linnajooks',what:'Jookse jalgsi läbi kõik väravad nii kiiresti kui jõuad.',gets:'Koha edetabelis.',lose:'Selle jooksu aeg ei lähe kirja.'},
  hitch:{title:'Hääletaja',what:'Võtsid tee äärest hääletaja peale. Vii ta sinna, kuhu ta tahab.',gets:'Sõidutasu kohal.'},
  food:{title:'Toidutellimus',what:'Tellisid telefonist toidu. Kuller toob selle sinna, kus sa oled.',gets:'Söögi, mis annab tervist.',lose:'Tellimus tühistatakse. Kui köök on juba alustanud, kõike raha tagasi ei saa.'},
  trip:{title:'Valitud koht',what:'Valisid selle koha kaardil. Tee sinna on mõlemal kaardil.',gets:seeing,lose:'Koht kaob kaardilt. Midagi muud ei kaota.'},
  camp:{title:'Sõjaväelinnak',what:'Linnakus seisab sõiduk, mille julge hiilija võib endale võtta.',gets:'Sõiduki. Kui valvur sind näeb, tuleb häire.'},
  insure:{title:'Poe kindlustus',what:'Poe omanik on sulle kindlustusmakse võlgu.',gets:'Räägi temaga, siis maksab ta edasi.'},
  witness:{title:'Tunnistaja',what:'Keegi nägi sinu tegu ja helistab politseisse.',gets:'Kui jõuad enne tema juurde, politsei ei tule.'},
  stop:{title:'Politsei peatab',what:'Sõitsid liiga kiiresti ja politsei tahab sinuga rääkida.',gets:'Trahvi. Kui sõidad minema, läheb asi hullemaks.'},
  away:{title:'Kaitse',what:'Pärast ootamist või äratust ei saa teised mängijad sulle hetkeks haiget teha.',gets:'Kaitse lõpeb, kui ise ründad või aeg saab täis.'},
  ferry:{title:'Praam',what:'Praam viib sind koos sõidukiga üle mere.',gets:'Kiirkeri (K) viib kohe kohale.'},
  indoor:{title:'Siseruum',what:'Oled majas sees. Rida ütleb, mida siin teha saab.',gets:seeing},
  room:{title:'Mäng',what:'Oled mängu ruumis. Rida ütleb, mis on järgmine samm.',lose:'Pooleli mängu eest tasu ei saa.'},
  snack:{title:'Söök käes',what:'Sul on söök või jook käes.',gets:'Iga amps annab veidi tervist.'},
  subcrew:{dial:1,title:'Allveelaeva meeskond',what:'Oled allveelaevas kaasas. Rida näitab su koha nuppe: sonar, haarats või ninaaken.',gets:seeing},
  seat:{title:'Kaasreis',what:'Istud teise mängija sõidukis.',gets:seeing},
  boat:{dial:1,title:'Paat',what:'Juhid paati. Rida näitab kiirust ja nuppe.',gets:seeing},yacht:{dial:1,title:'Jaht',what:'Juhid jahti. Rida näitab kiirust ja käsitsi antud gaasi.',gets:seeing},
  heli:{dial:1,title:'Kopter',what:'Juhid kopterit. Rida näitab kõrgust ja kiirust.',gets:seeing},plane:{dial:1,title:'Lennuk',what:'Juhid lennukit. Rida näitab kiirust, kõrgust ja hoiatusi.',gets:seeing},
  jetpack:{dial:1,title:'Jetpack',what:'Lendad jetpackiga. Rida näitab kütust ja kõrgust.',gets:seeing},drone:{dial:1,title:'Droon',what:'Juhid drooni. Rida näitab akut, kõrgust ja pomme.',gets:seeing},
  flight:{dial:1,title:'Lend',what:'Oled lennuki pardal. Rida näitab, kui kaugel piir on.',gets:'Lend lõpeb piiril ja oled tagasi lennujaamas.'},
  // The lines with an element of their own.
  missionLine:{title:'Brigaadi ülesanne',what:'Teete seda ülesannet koos. Rida ütleb järgmise sammu.',gets:'Tasu, kui kõik sammud on tehtud.',lose:'Astud ülesandest välja ja selle eest tasu ei saa. Teised jätkavad.'},
  crewJobBar:{title:'Jõugu töö',what:'Sinu jõuk alustas tööd. Kõik jõugu liikmed saavad aidata.',gets:'Raha jõugu kassasse, kui jõuate enne aja lõppu.'},
  mobBar:{title:'Linna sündmus',what:'Linnas on jõuk, kelle vastu saavad kõik mängijad koos võidelda.',gets:'Osa auhinnast, kui aitasid.'},
  seaBoss:{title:'Mere sündmus',what:'Merel põgeneb laev, mida kõik mängijad saavad koos püüda.',gets:'Osa auhinnast, kui aitasid.'},
  busride:{title:'Sõit ühistranspordiga',what:'Vali peatus, kus väljud. Siis saad seal maha.',gets:seeing},
  salonLine:{title:'Proovisõit',what:'Sõidad salongi autoga. Too see tagasi, enne kui aeg saab täis.',gets:'Kui auto meeldib, saad selle salongist osta.'},
  jobStep:{title:'Tööots'},
  favour:{title:'Teene',what:'Lubasid võõrast aidata.',gets:'Väikese tasu ja tänu.'},
  care:{title:'Abi',what:'Lubasid abivajajat aidata.',gets:'Väikese tasu ja tänu.'},
  pet:{title:'Lemmik',what:'Sinu lemmik jalutab sinuga kaasas.',gets:'Hea tuju teile mõlemale.'}
}
// ---- What a module can do with its line now: {to: where „Juhata kohale“ leads, a point {x,z} or null; quit: gives it up, as
// the module always did (what it costs is decided there or on the server); what, gets, lose: words that change}.
const live=new Map()
export const about=(id,o)=>live.set(id,o)
export const doing=id=>live.get(id)||{}
