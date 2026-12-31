// B2232: the words of the car workshop: what goes wrong with a car, where it is seen and heard, who brings it and how they tell it, what goes
// wrong in the workshop and what the staff say. Everybody is made up and grown up, no real make or firm. Each spoken line has one voice and holds
// no number and no name of a player, so that it can be recorded.

// Where one may look: up: only with the car on the lift, else with its wheels on the floor.
export const places={
  ratas:{name:'Ratas',up:true},pohi:{name:'Põhja all',up:true},toru:{name:'Summutitoru',up:true},
  kapott:{name:'Kapoti all',up:false},salong:{name:'Salong',up:false},pagas:{name:'Pagasnik',up:false}
}
// The sounds; two or three faults share each, so the ear alone does not settle it (repair-sounds.js plays them).
export const sounds={kriuks:'kriuksub',umin:'umiseb',kolks:'kolksub',porin:'põriseb',koha:'köhib',tiks:'tiksub',krabin:'krabiseb',mulin:'muliseb'}
// at: the place that shows it. clue: what one sees there when this is the fault; worn: the same place when it only looks like it. only: 'ev' an
// electric car, 'fuel' one that drinks. name: what one decides on.
export const faults={
  rihm:{name:'Rihm on kulunud',part:'Rihm',sound:'kriuks',at:'kapott',only:'fuel',clue:'Rihm on narmas nagu vana sall ja libiseb.',worn:'Rihm on natuke tolmune, aga pingul.'},
  klots:{name:'Piduriklotsid on otsas',part:'Piduriklotsid',sound:'kriuks',at:'ratas',clue:'Klotsist on järel paberi jagu. Raud käib vastu rauda.',worn:'Klotsid on poole peal. Neist jätkub veel kauaks.'},
  laager:{name:'Rattalaager undab',part:'Rattalaager',sound:'umin',at:'ratas',clue:'Ratas loksub käes ja uriseb, kui seda keerata.',worn:'Ratas keerleb vaikselt. Ainult ilukilp on kriimuline.'},
  tuul:{name:'Põhjakate on lahti',part:'Põhjakate',sound:'umin',at:'pohi',clue:'Kate ripub ühe tüübli otsas ja laperdab tuules.',worn:'Kate on porine, aga kõik tüüblid on alles.'},
  amort:{name:'Vedru on katki',part:'Vedru',sound:'kolks',at:'pohi',clue:'Vedru on pooleks. Alumine pool puhkab hoova peal.',worn:'Vedru on roostes, aga terve.'},
  pomm:{name:'Pagasnikus veereb midagi',part:'Pagasniku võrk',sound:'kolks',at:'pagas',clue:'Veekeetja, keeglikuul ja kolm kõrvitsat. Kõik lahtiselt.',worn:'Tühi kott ja üks kinnas. Need ei kolksu.'},
  summuti:{name:'Summutis on auk',part:'Summuti',sound:'porin',at:'toru',only:'fuel',clue:'Summutis on auk. Sealt vaatab välja sipelgas.',worn:'Toru on tahmane, aga tihe.'},
  kilp:{name:'Kuumakilp loksub',part:'Kuumakilp',sound:'porin',at:'pohi',only:'fuel',clue:'Plekk toru kohal on lahti ja väriseb hambaid plagistades.',worn:'Plekk toru kohal on mõlkis, aga kõvasti kinni.'},
  kuunal:{name:'Süüteküünal on must',part:'Süüteküünlad',sound:'koha',at:'kapott',only:'fuel',clue:'Küünal on must nagu grillvorst. Sädet ei tule.',worn:'Küünal on natuke pruun. Nii peabki.'},
  kartul:{name:'Summutitorus on kartul',part:'Kartulitangid',sound:'koha',at:'toru',only:'fuel',clue:'Torus istub kartul. Ta on juba idanema läinud.',worn:'Toru otsas on kuivanud leht. Puhu, ja läinud ta ongi.'},
  aku:{name:'Aku on väsinud',part:'Aku',sound:'tiks',at:'kapott',clue:'Aku klemmid on valge vati sees ja tuli ei põle.',worn:'Aku on tolmune, aga tuli põleb roheliselt.'},
  kaitse:{name:'Kaitse on läbi',part:'Kaitsmekarp',sound:'tiks',at:'salong',clue:'Kaitse asemel on fooliumist šokolaadipaber. Šokolaad on söödud.',worn:'Kaitsmed on kirjud, aga terved.'},
  laadija:{name:'Laadimispesa loksub',part:'Laadimispesa',sound:'tiks',at:'pagas',only:'ev',clue:'Pesa on lahti ja sees on herilase vana kodu.',worn:'Pesa kaas on kriibitud, aga pistik istub kindlalt.'},
  hiir:{name:'Ventilaatoris on hiirepesa',part:'Salongifilter',sound:'krabin',at:'salong',clue:'Ventilaatoris on pesa. Seina peal ripub pisike kalender.',worn:'Armatuuril on küpsisepuru. Selle tegi inimene.'},
  lehed:{name:'Kapoti all on lehed',part:'Õhufilter',sound:'krabin',at:'kapott',clue:'Õhufiltri sees on terve sügis. Ja üks tõru.',worn:'Kaks lehte klaasi ääres. Need ei jõua krabiseda.'},
  voolik:{name:'Voolik lekib',part:'Jahutusvoolik',sound:'mulin',at:'kapott',clue:'Voolik on pragunenud ja teeb mulle nagu akvaarium.',worn:'Voolik on kõva, aga kuiv.'},
  paak:{name:'Põhja all tilgub',part:'Pump',sound:'mulin',at:'pohi',clue:'Pumba all on lomp ja lombis on vikerkaar.',worn:'Põhja all on vihmavesi. See on lihtsalt vihmavesi.'}
}
export const varv={name:'Kiire värvimine',part:'Värv'}
export const fine={ratas:'Rattad on korras.',pohi:'Põhi on kuiv ja kinni.',toru:'Toru on terve ja kuum. Ära katsu.',kapott:'Kapoti all on kõik omal kohal.',salong:'Salong on korras. Lõhnab männi järele.',pagas:'Pagasnik on tühi ja puhas.'}

const f=(model,skin,hair,hairColor,gear,fit,jewel=0)=>({model,skin,hair,hairColor,gear,bag:3,jewel,fit})
// Who brings a car: sound: what they tell of; temper: how they decide (tempers); line: what they say at the gate.
export const customers={
  tiina:{name:'Tikri-Tiina',temper:'kiire',sound:'kriuks',look:f(1,1,3,1,0,[8,1,4,3,1,5],1),line:'Pidurdan ja auto laulab. Kõrge häälega. Ja mööda nooti ei saa ta ka pihta.'},
  olev:{name:'Onu Olev',temper:'koi',sound:'kriuks',look:f(0,0,5,6,4,[10,1,0,1,2,2]),line:'Kriuksub nagu minu põlv. Põlve eest te raha ei küsi, eks?'},
  maret:{name:'Õhtu-Maret',temper:'rahulik',sound:'umin',look:f(1,0,7,6,0,[8,7,3,1,3,2],1),line:'Auto ümiseb. Alguses ma ümisesin kaasa, aga ta ei lõpeta ära.'},
  siim:{name:'Statistik Siim',temper:'tapne',sound:'umin',look:f(0,1,0,2,3,[5,3,1,3,1,2]),line:'Umin algab kohe pärast ringristmikku. Ma tegin tabeli. Ma tegin ka graafiku.'},
  kalju:{name:'Kõrvitsa-Kalju',temper:'rahulik',sound:'kolks',look:f(0,2,4,5,1,[7,8,0,3,4,4]),line:'Iga künka peal kolksatab. Naine ütleb, et see olen mina.'},
  leelo:{name:'Koolijuht Leelo',temper:'tapne',sound:'kolks',look:f(1,2,5,3,3,[8,6,3,1,3,2],1),line:'Kurvis käib kolks. Ma ei luba sellist käitumist isegi kooli koridoris.'},
  raido:{name:'Rokk-Raido',temper:'kiire',sound:'porin',look:f(0,3,2,0,6,[1,6,2,4,4,4]),line:'Põriseb nagu ansambli esimene proov. Mulle meeldib, aga naabrid kirjutasid kirja.'},
  virve:{name:'Aia-Virve',temper:'koi',sound:'porin',look:f(1,0,3,6,4,[8,7,3,1,3,2],1),line:'Käivitan auto ja kurg lendab katuselt minema. Kolm päeva juba. Tooge kurg tagasi.'},
  teet:{name:'Taksojuht Teet',temper:'kiire',sound:'koha',look:f(0,1,4,3,4,[6,2,1,2,3,2]),line:'Köhib ja jääb vahepeal mõttesse. Täpselt nagu mu vend.'},
  hilja:{name:'Hilinenud Hilja',temper:'rahulik',sound:'koha',look:f(1,3,2,0,0,[8,1,4,3,1,5]),line:'Ta köhib. Andsin talle mett. Paaki muidugi mitte. Peaaegu mitte.'},
  andres:{name:'Kellassepp Andres',temper:'tapne',sound:'tiks',look:f(0,0,0,6,3,[5,3,1,3,1,2]),line:'Keeran võtit ja ta tiksub. Ma parandan kelli. See ei ole hea tiksumine.'},
  kadri:{name:'Kiirkõne-Kadri',temper:'kiire',sound:'tiks',look:f(1,1,5,4,0,[8,6,3,1,3,2],1),line:'Tiks tiks tiks ja siis ei midagi! Mul on koosolek! Eile oli ka!'},
  ulle:{name:'Metsa-Ülle',temper:'koi',sound:'krabin',look:f(1,0,7,2,4,[8,7,3,1,3,2]),line:'Puhur krabiseb. Puhun sooja ja vahel tuleb kaasa pähkel.'},
  priit:{name:'Nahkhiire-Priit',temper:'rahulik',sound:'krabin',look:f(0,2,5,1,1,[10,3,0,1,2,2]),line:'Keegi krabistab seal sees. Ma koputasin. Ta koputas vastu.'},
  heino:{name:'Kalamees Heino',temper:'koi',sound:'mulin',look:f(0,0,4,5,4,[10,1,0,1,2,2]),line:'Muliseb nagu kaldavesi. Ma istusin kapoti ees ja viskasin õnge juba sisse.'},
  meeli:{name:'Ujula-Meeli',temper:'rahulik',sound:'mulin',look:f(1,2,2,4,0,[1,6,2,4,4,4],1),line:'Pärast sõitu ta muliseb nagu mullivann. Ainult et istuda selle sees ei saa.'},
  // Those one had better think about.
  uudo:{name:'Udune Udo',temper:'varju',shady:'number',sound:'',look:f(0,1,0,0,6,[6,5,0,2,0,4]),line:'Auto on minu. Numbri viilisin maha, sest see oli kole number.'},
  veks:{name:'Vaikne Veks',temper:'varju',shady:'varv',sound:'',look:f(0,3,2,0,4,[1,8,2,4,4,4]),line:'Värvige ta enne reedet roheliseks. Laupäeval otsitakse sinist. See on lihtsalt juhus.'},
  sirts:{name:'Salajane Sirts',temper:'varju',shady:'kott',sound:'',look:f(1,1,5,0,1,[1,6,2,4,4,4],1),line:'Paranda ära, aga pagasnikku ära vaata. Seal on üllatus. Ta vahel aevastab.'}
}
export const honest=Object.keys(customers).filter(k=>!customers[k].shady),shadyKeys=Object.keys(customers).filter(k=>customers[k].shady)
// How each kind of customer decides: hint: what the owner reads on the page.
export const tempers={
  kiire:{name:'Kiire',hint:'Tahab autot ruttu. Hind on teine asi.'},
  koi:{name:'Kokkuhoidlik',hint:'Loeb iga senti. Kasutatud osa sobib hästi.'},
  tapne:{name:'Täpne',hint:'Tahab uut osa ja küsib, mis kell täpselt.'},
  rahulik:{name:'Rahulik',hint:'Usub sind. Kui ei peta.'},
  varju:{name:'Kahtlane',hint:'Maksab hästi ja nõustub kõigega. See ongi imelik.'}
}
export const shades={
  number:{name:'Number on maha viilitud',text:'Tagumine number on viiliga siledaks tehtud. Maksab peaaegu topelt.'},
  varv:{name:'Kiire värvimine enne reedet',text:'Auto on terve. Ta tahab ainult teist värvi, ja kohe. Maksab hästi.'},
  kott:{name:'Pagasnikku ei tohi vaadata',text:'Tavaline viga, aga pagasnik on teibiga kinni. Maksab rohkem kui peaks.'}
}
export const inBoot='Pagasnikus on kolmkümmend aiapäkapikku. Üks neist aevastas. See oli päris mees.'
export const levels={odav:{name:'Odav',line:'Nõustutakse kergesti, sulle jääb vähe'},aus:{name:'Aus',line:'Nii palju, kui see töö väärt on'},krobe:{name:'Krõbe',line:'Hea raha, aga osa läheb mujale'}}
export const dues={kiire:{name:'Täna',line:'Maksab rohkem. Kui jääd hiljaks, saad vähem kui muidu.'},homme:{name:'Homme',line:'Tavaline aeg'},aega:{name:'Kui saab',line:'Kaks päeva ja pool. Klient ootab seda ainult odavamalt.'}}
export const parts={uus:{name:'Uus osa',line:'Kallim. Kui riiulis ei ole, tuleb oodata.'},vana:{name:'Kasutatud osa',line:'Lammutusest, kohe käes. Vahel läheb varsti katki ja klient tuleb tagasi.'}}
export const kitLines={
  tester:{name:'Kõrvaklapid ja tester',line:'Kuuled viga paremini: vaadata saab kaks kohta rohkem. Töötajad eksivad harvem.'},
  tolv:{name:'Suruõhuvõtmed',line:'Poldid tulevad lahti hetkega. Kõik tööd lähevad kolmandiku võrra kiiremini.'},
  riiul:{name:'Suur osariiul',line:'Riiulisse mahub kaks korda rohkem ja ettetellimine on odavam.'},
  corner:{name:'Kohvinurk',line:'Vana autoiste ja teekann. Töötajad jaksavad päevas rohkem ja nende tuju püsib parem.'}
}
export const traits={quick:'Keerab veerandi võrra kiiremini',neat:'Kontrollib enne kaks korda: eksib harva',hands:'Teeb ka vana osa nagu uueks',night:'Paneb hommikuni välja, kui vaja: töötab ka öösel',
  late:'Tuleb tööle alles kella üheteistkümneks',forgets:'Unustab, mida klient rääkis: eksib sagedamini',clumsy:'Vahel jääb võti auto sisse ja klient tuleb tagasi',rain:'Vihmaga töötab poole aeglasemalt',grump:'Tuju läheb kergesti ära'}
export const said={
  work:{m:'Kolm polti läks sisse, neli tuli välja. Selle ühe jätan mälestuseks.',w:'Ära nõjatu auto vastu. Ta on praegu tundlikus kohas lahti.'},
  look:{m:'Kuula! Kuuled? Mina ka mitte. See ongi kahtlane.',w:'Ma ei arva veel midagi. Ma alles vaatan talle otsa.'},
  idle:{m:'Tõstuk on tühi. Sõitsin ise üles ja alla. Vaade on ilus.',w:'Mutrid on suuruse järgi. Nüüd panen nad tähestiku järgi.'},
  shut:{m:'Töökoda magab. Ainult õli tilgub, aga see on rahulik tilk.',w:'Homme hommikul jälle. Autod ei jookse ära, neil on rattad maas.'}
}
// What the owner's own hands do on a car, by the place of the fault: the steps of the little game (plugins/velg/hand.js).
export const steps={poldid:{name:'Keera poldid lahti',hit:'Lahti!',miss:'Libises'},osa:{name:'Sobita osa kohale',hit:'Klõps, paigas!',miss:'Viltu'},pinguta:{name:'Pinguta parajaks',hit:'Paras!',miss:'Üle keeratud'}}

// What goes wrong or who turns up. The shape is that of business-lines.js, what they do in business-parts.js and repair-rules.js.
export const surprises={
  politsei:{at:'hall',remont:true,trouble:true,who:'Uurija Tuvi',model:1,title:'Uurija tahab autosid näha',text:'Uurija Tuvi otsib üht autot. Tal on pilt ja väga hea mälu.',line:'Tere. Ma otsin autot. Kirjelduse järgi on see auto ja tal on rattad.',
    near:[['Räägi ausalt, kelle auto see oli',{kind:'honest'},'Aitäh. Aus inimene töökojas. Selle ma kirjutan eraldi lehele.'],['Paku kohvi ja räägi pikalt ilmast',{kind:'coffee'},'Hea kohv. Halb jutt. Ma tulen veel.']],far:['Saada talle telefonis arved',{kind:'papers'}]},
  kass:{at:'hall',remont:true,trouble:true,who:'Kassiomanik Endla',model:1,title:'Kass on mootoris',text:'Kliendi kass ronis kapoti alla ja nüüd nurrub mootor ise.',line:'Ta on seal sees. Ta tuleb välja ainult siis, kui keegi laulab.',
    near:[['Laula kassile',{fame:4},'Tuli välja! Aga ta palus, et te rohkem ei laulaks.'],['Meelita kala lõhnaga',{fame:3},'Kala töötas. Nüüd tahab ta siia tööle jääda.']],far:['Saada töötaja laulma',{fame:1}]},
  voti:{at:'hall',remont:true,trouble:true,who:'Kiire Kaido',model:0,title:'Võti jäi auto sisse',text:'Mutrivõti on läinud ja üks juba valmis auto kõliseb.',line:'Auto on valmis, aga ta kõliseb nagu jõuluhobune. Kas nii peab?',
    near:[['Võta võti kohe välja',{fame:4},'Vaikus! Ma kuulen jälle, kuidas raadio krõbiseb.'],['Ütle, et see on tasuta kelluke',{fame:-1},'Kelluke? Tore. Aga see on ju võti. Ma olen ka näinud võtit.']],far:['Luba, et vaatad homme',{fame:-2}]},
  koolibuss:{at:'hall',remont:true,who:'Bussijuht Urmas',model:0,title:'Buss ei mahu väravast sisse',text:'Värava ees on buss, mille uks ei käi kinni. Sees laulab pensionäride koor.',line:'Uks ei käi kinni ja koor ei jää vait. Aita kasvõi ühega.',
    near:[['Paranda uks pealtkuulajate ees',{fame:6},'Kinni! Koor laulab sulle nüüd kolm salmi. Vabandust.'],['Küsi pileti hind uksevahe eest',{till:18},'Aus hind. Koor maksab, mina ainult sõidan.']],far:['Seleta telefonis, kust lüüa',{fame:2}]},
  leiutaja:{at:'hall',remont:true,who:'Leiutaja Elmar',model:0,title:'Leiutaja vajab varuosi',text:'Mees ostab katkisi osi. Ta ehitab midagi ja ei ütle, mida.',line:'Kas teil on katkisi asju? Tervetest asjadest ei tule kunagi midagi uut.',
    near:[['Müü talle kast vanu osi',{till:22},'Suurepärane! See vedru on täpselt see, mida ma ei otsinud.'],['Kingi kast ja küsi, mis sellest saab',{fame:5},'Röster. Või lennuk. See selgub hommikul.']],far:['Luba talle osad kõrvale panna',{fame:1}]}
}
const who=(...q)=>f(...q)
export const chanceLooks={politsei:who(1,1,5,2,3,[8,6,3,1,3,2]),kass:who(1,0,7,6,4,[8,7,3,1,3,2],1),voti:who(0,2,0,3,0,[1,6,2,4,4,4]),koolibuss:who(0,0,4,5,4,[10,1,0,1,2,2]),leiutaja:who(0,1,2,6,3,[5,3,1,3,1,2])}
// What they say when they come back, and when they get the keys; by the customer's voice.
export const again={m:'Sama hääl on tagasi. Ma tõin ta teile külla.',w:'Ta teeb seda jälle. Ma arvan, et ta igatses teid.'}
export const thanks={m:'Vaikus! Nüüd kuulen ma jälle iseennast. Kahjuks.',w:'Ta sõidab nagu uus. Ma lähen nüüd kolm tiiru ümber maja.'}
const g=n=>n?'w':'m',both=o=>['m','w'].map(voice=>({voice,text:o[voice]}))
export const voiced=()=>[...Object.values(said).flatMap(both),...both(again),...both(thanks),...Object.values(customers).map(c=>({voice:g(c.look.model),text:c.line})),
  ...Object.values(surprises).flatMap(s=>[{voice:g(s.model),text:s.line},...s.near.map(n=>({voice:g(s.model),text:n[2]}))])]
