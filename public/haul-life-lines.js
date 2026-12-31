// B2116: the words of the road: what happens on the way (haul-life-rules.js events, in the same order of ways), the stories of those who
// come along, what is said in the radio of a column. Invented people all.
export const yawns=['Haigutad. Tee haigutab vastu','Silmad on rasked. Uinak kabiinis on tasuta','Lugesid just kolmandat korda sama silti','Kohv kutsub. Vaata äpist lähimat teepeatust']
// who: over the head; ask: what they say; ways: [the choice, what they answer]; pass: when one drove on
export const words={
  kaal:{who:'Kaalumees Arvo',head:'Kaalupunkt',sign:'KAAL',see:'Ees on kaalupunkt · peatu kaalumehe juures',ask:'„Tere! Rekkad kaalule. Juht võib rooli jääda, teda me ei kaalu.“',
    ways:[['Sõida kaalule','„Kõik klapib. Isegi kilekott istme taga on kirjas.“'],['Ütle kaal peast','„Kolm kilo mööda. Hea silm! Sõida.“']],pass:'Kaalust mööda sõitmine maksis €15'},
  politsei:{who:'Vanemkonstaabel Tiit',head:'Politsei',sign:'POLITSEI',see:'Politsei peatab · võta hoog maha',ask:'„Tere! Juhiluba ja veokiri. Kiiret ei ole, mul on vahetust veel kuus tundi.“',fast:'„Tere! Sõidumeerik räägib, et kiirust oli rohkem kui tohib. Trahv on €15.“',
    ways:[['Näita pabereid','„Korras. Head teed ja hoia kahe käega rooli.“'],['Küsi, kas termoses on kohvi','„On. Topsi jagu saad, pabereid vaatan ka.“']],pass:'Politseist möödasõit maksis €20'},
  puu:{who:'Mahalangenud puu',head:'Puu on teel',see:'Torm on puu teele murdnud · peatu enne',ask:'Kuusk on risti üle tee. Kuusel ei ole kiiret.',
    ways:[['Sae ise läbi','Tee on vaba. Käed lõhnavad vaigu järele'],['Oota päästjaid · 45 s','Päästjad saagisid puu juppideks ja lehvitasid'],['Maksa talumehele €12','Traktor tõmbas puu kraavi. Talumees sai küttepuud']],pass:'Oksad kraapisid koormat'},
  poder:{who:'Põder',head:'Põder',see:'Põder on tee peal · pidurda',ask:'Põder vaatab rekkat. Rekka vaatab põtra. Keegi ei anna järele.',
    ways:[['Lase signaali','Põder ohkas ja läks'],['Oota, kuni ta ise läheb','Põder sõi ära ühe oksa ja lahkus väärikalt']],pass:'Põdrast läks napilt mööda · koorem sai raputada'},
  rehv:{who:'Katkine rehv',head:'Rehv on katki',see:'Pauk! Haagise rehv läks · peatu ja tule välja',ask:'Haagise tagumine rehv on tühi. Teised viis teevad näo, et kõik on hästi.',
    ways:[['Vaheta ise','Rehv on vahetatud. Nüüd tead, kus tungraud on'],['Kutsu rehviabi · €25','Rehviabi Riho tegi töö ära ja kiitis ilma'],['Sõida edasi, tasa','Koorem hüples terve tee']],pass:'Koorem hüples katkise rehvi peal'},
  praam:{who:'Kaimees Villem',head:'Laadimine venib',see:'Praami laadimine venib · peatu kaimehe juures',ask:'„Rambil vaieldakse, kelle suvila on pikem. Kaks mõõdulinti juba katki. Annab oodata.“',
    ways:[['Oota kannatlikult','„Leppisid viiki. Kohe saab peale.“'],['Too seniks kohv · €3','„Tark. Külma käega ei loe keegi lehte.“']],pass:'Laadimine võttis oma aja'},
  varas:{who:'Võõras mees',head:'Varas!',see:'Keegi sikutab koormakatet!',ask:'„Mina? Mina ainult vaatan, kas koorem on hästi kinni. Minu kotis on ta kõige kindlamalt.“',
    ways:[['Lase signaali','Mees kukkus ehmatusest põõsasse ja jooksis minema'],['Jookse järele','Said kätte ainult mütsi. Koorem on alles'],['Tee, et magad','Koormat jäi veidi vähemaks. Uni oli hea']],pass:'Varas sai midagi kätte'},
  haal:{who:'Hääletaja',head:'Hääletaja',see:'Tee ääres hääletab keegi · peatu, kui tahad seltsi',ask:'',ways:[['Võta peale',''],['Soovi head teed','„Pole midagi, järgmine võtab.“']],pass:''}
}
// Those who thumb a lift. pieces: the first when they get in, the last at the dock. look: whose clothes (hitch.js).
export const riders=[
  {id:'tuba',who:'Pillimees Kaur',look:1,ask:'„Kas tuuba mahub ka? Ta on vaikne, kui teda ei puhuta.“',pieces:[
    '„Tuuba läheb taha. Muidu tahab ta akna alla.“','„Lähen vanaisa juubelile. Ta ütles: kingitust pole vaja. Aga kontserti ka mitte.“','„Eelmisel aastal mängisin talle sünnipäevalaulu. Naabri lehm vastas. Puhtamalt kui mina.“','„Nüüd on lehm orkestris. Mina olen asendaja.“','„Aitäh! Kui kuuled kuskil tuubat, olen see mina. Või lehm.“']},
  {id:'kapsas',who:'Vanaema Linda',look:2,ask:'„Mul on korvis üks kapsas ja üks saladus. Kumba soovid?“',pieces:[
    '„Tubli. Rihm peale, kapsal ka.“','„See kapsas käib näitusel. Neljandat korda. Žürii tunneb teda nimepidi.“','„Naabri-Valve kapsas oli suurem. Kuni selgus, et sees oli jalgpall.“','„Saladus on see, et minul on ka. Aga võrkpall. See on aus, see on väiksem.“','„Jõudsime! Kui võidan, saad lehe. Kapsalehe.“']},
  {id:'lamp',who:'Leiutaja Oskar',look:0,ask:'„Kas sinu suunas? Suund pole tähtis, tähtis on kiirendus.“',pieces:[
    '„Ma leiutasin lambi, mis põleb ainult päeval.“','„Öösel kulub vool ära, sest pime on. Päeval on ju valge, siis säästab.“','„Patendiamet küsis, milleks seda vaja. Ütlesin, et näha, kas on päev.“','„Nad ostsid kaks. Üks läks põlema öösel. Kutsusid mind asja selgitama.“','„Siin ongi. Kui lamp põleb, siis on minust kasu olnud.“']},
  {id:'sokk',who:'Tudeng Mirjam',look:3,ask:'„Olen teel eksamile. Teises linnas. Tunni pärast. Teises tunnis.“',pieces:[
    '„Aitäh! Ma õpin tee peal. Teema on liikumine.“','„Küsimus üks: rong väljub kell kaheksa. Mina ka. Kumb jõuab enne? Rong.“','„Küsimus kaks: miks on mul ainult üks sokk. Seda õpikus ei ole.“','„Küsimus kolm: mis on hõõrdumine. See on see, kui ema helistab eksami ajal.“','„Kohal! Kui saan viie, on pool sinu. Kaks ja pool.“']}
]
// The radio of a column: short, chosen from the phone.
export const calls=['Kõik järel?','Pidurda, ees on miski','Vahe pikemaks','Peatun järgmises peatuses','Sinu tuled ei põle','Kiirkeri, kes tuleb?','Hea vedu!','Kes sööb raadiosse?']
