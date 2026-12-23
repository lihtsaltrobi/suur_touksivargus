// B1946: „Inimkonna viimane eksam“ at every school, after the real benchmark Humanity's Last Exam. The questions are
// our own: that exam's authors ask that its questions are not passed on. Pure, for exam.js and the tests.
// f: the field, q: the question, a: six answers with the right one first (deal() shuffles them), why: a line shown after.
const f=(field,...list)=>list.map(([q,a,why])=>({f:field,q,a,why}))
export const pool=[
  ...f('Matemaatika',
    ['Mitu erinevat rühma on järku 16 (isomorfismi täpsuseni)?',['14','5','8','10','16','51'],'5 Abeli rühma ja 9 mitte-Abeli rühma.'],
    ['Mitme nulliga lõpeb 2026! (2026 faktoriaal)?',['505','404','405','486','502','506'],'405 + 81 + 16 + 3: nii palju on arvudes 1 kuni 2026 tegurit 5.'],
    ['Mitu erinevat puud saab joonistada kuuele märgistatud tipule?',['1296','216','625','720','1024','46 656'],'Cayley valem: n^(n−2) ehk 6⁴.'],
    ['Milline on väikseim Carmichaeli arv?',['561','91','341','645','1105','1729'],'561 = 3 · 11 · 17. Ta läbib Fermat’ algarvutesti iga ühistegurita alusega.'],
    ['Mitmel viisil saab kumera kaheksanurga lõikumatute diagonaalidega kolmnurkadeks jagada?',['132','42','64','120','128','429'],'See on Catalani arv C₆.'],
    ['Nelja ukse taga on üks auto. Valid ukse, saatejuht avab ühe tühja ja sa vahetad juhuslikult ühe ülejäänu vastu. Kui tõenäoliselt võidad auto?',['3/8','1/4','1/3','1/2','2/3','3/4'],'Auto on teiste uste taga tõenäosusega 3/4 ja kahest järelejäänust tabad õige pooltel kordadel.'],
    ['Mitu korrapärast kumerat hulktahukat on neljamõõtmelises ruumis?',['6','3','4','5','8','10'],'Kolmes mõõtmes on neid 5, neljas 6 ja kõigis kõrgemates 3.'],
    ['Millega võrdub 1 + 1/2⁴ + 1/3⁴ + 1/4⁴ + …?',['π⁴/90','π²/6','π³/32','π⁴/96','π⁴/120','π⁶/945'],'See on Riemanni zeetafunktsiooni väärtus ζ(4).'],
    ['Milline on Kleini pudeli esimene homoloogiarühm täisarvuliste kordajatega?',['ℤ ⊕ ℤ/2','ℤ','ℤ ⊕ ℤ','ℤ/2','ℤ/2 ⊕ ℤ/2','0'],'ℤ ⊕ ℤ on toori ja ℤ/2 projektiivse tasandi oma.']),
  ...f('Arvutiteadus',
    ['Mis on väikseim positiivne täisarv, mida 32-bitine ujukomaarv (IEEE 754) täpselt esitada ei saa?',['16 777 217','8 388 609','16 777 215','33 554 433','2 147 483 648','4 294 967 297'],'2²⁴ + 1: mantissis on koos peidetud bitiga 24 bitti.'],
    ['Mitme võrdlusega saab halvimal juhul järjestada viis arvu, kui teha seda parimal viisil?',['7','5','6','8','9','10'],'5! = 120 järjestust ei mahu kuue võrdluse 64 tulemuse sisse, seitsmega saab.'],
    ['Mitu sammu teeb kõige kauem töötav viie olekuga ja kahe sümboliga Turingi masin, mis tühjal lindil lõpuks peatub?',['47 176 870','21','107','4098','65 536','2 147 483 647'],'„Usin kobras“ BB(5) tõestati 2024. aastal arvutiga kontrollitud tõestusega.'],
    ['Mis vastab Curry–Howardi vastavuses loogika implikatsioonile?',['funktsioonitüüp','summatüüp','korrutistüüp','tühi tüüp','ühikutüüp','rekursiivne tüüp'],'Tõestus, et A-st järeldub B, on funktsioon, mis teeb A-st B.']),
  ...f('Füüsika',
    ['Mis temperatuuril (ühikutes J/k) kaob magneetumus kahemõõtmelises Isingu mudelis ruutvõrel?',['2,269','1,000','1,519','3,641','4,000','4,512'],'Onsageri täpne lahend: 2 / ln(1 + √2).'],
    ['Kui suur oleks Maa massiga musta augu raadius?',['umbes 9 mm','umbes 9 µm','umbes 9 cm','umbes 9 m','umbes 90 m','umbes 3 km'],'Schwarzschildi raadius on 2GM/c². Päikese massiga augul on see 3 km.'],
    ['Kui kaua elab seisev müüon keskmiselt?',['2,2 µs','26 ns','2,2 ns','2,2 ms','2,2 s','15 min'],'26 ns elab laetud piion ja umbes 15 minutit vaba neutron.'],
    ['Kuidas sõltub Casimiri rõhk kahe ideaalse plaadi vahelisest kaugusest d?',['1/d⁴','1/d','1/d²','1/d³','1/d⁶','e⁻ᵈ'],'Vaakumi energia pinnaühiku kohta kahaneb nagu 1/d³ ja rõhk on selle tuletis.'],
    ['Mis lainepikkusega valgust kiirgab vesiniku aatom üleminekul 2p → 1s?',['121,6 nm','91,2 nm','102,6 nm','364,6 nm','486,1 nm','656,3 nm'],'See on Lymani alfajoon. 656,3 nm on punane Balmeri alfajoon.']),
  ...f('Keemia',
    ['Millisel neist elementidest pole põhiolekus ühtegi 5s-elektroni?',['pallaadium','rubiidium','molübdeen','ruteenium','hõbe','kaadmium'],'Pallaadiumi väliskiht on 4d¹⁰ 5s⁰.'],
    ['Milline neist molekulidest on kiraalne?',['trans-1,2-dimetüültsüklopropaan','cis-1,2-dimetüültsüklopropaan','cis-1,3-dimetüültsüklobutaan','trans-1,4-dimetüültsükloheksaan','metüültsükloheksaan','1,1-dimetüültsüklopropaan'],'Teistel on sümmeetriatasand.'],
    ['Mitu stereoisomeeri on 2,3-diklorobutaanil?',['3','1','2','4','6','8'],'Kaks peegelpilti ja üks mesovorm.'],
    ['Mis kujuga on ksenoontetrafluoriidi XeF₄ molekul?',['tasapinnaline ruut','tetraeeder','kiik','T-kuju','oktaeeder','trigonaalne bipüramiid'],'Kaks vaba elektronipaari jäävad ruudu kohale ja alla.']),
  ...f('Bioloogia',
    ['Mitu sugukromosoomi on nokklooma keharakus?',['10','2','4','6','8','12'],'Isasel on viis X- ja viis Y-kromosoomi.'],
    ['Mida tähendab koodon UGA inimese mitokondris?',['trüptofaani','stoppi','metioniini','arginiini','tsüsteiini','selenotsüsteiini'],'Rakutuuma geenides on UGA stoppkoodon, mitokondris mitte.'],
    ['Millistel selgroogsetel puudub täiskasvanuna veres hemoglobiin?',['Antarktika jääkaladel','kopskaladel','silmudel','süvamere õngitsejatel','haidel','tuunikaladel'],'Külmas vees on nii palju hapnikku, et sugukond Channichthyidae saab ilma hakkama.'],
    ['Mitu koodonit tähistab tavalises geneetilises koodis leutsiini?',['6','1','2','3','4','8'],'CUU, CUC, CUA, CUG, UUA ja UUG.']),
  ...f('Keeled',
    ['Milline neist keeltest on ergatiivne?',['baski','soome','ungari','türgi','läti','kõmri'],'Baski keeles on sihitise ja sihitu lause aluse käänded samad.'],
    ['Milline neist sõnadest on Johannes Aaviku tehissõna?',['roim','varas','surm','vang','kirves','kohus'],'Aavik lõi ka sõnad „relv“, „mõrv“ ja „veenma“.'],
    ['Mis keelt on kirja pandud lineaarkirjas B?',['kreeka','minose','etruski','hetiidi','foiniikia','lüükia'],'Michael Ventris näitas 1952. aastal, et see on Mükeene aja kreeka keel.'],
    ['Millises keeles algab tavaline lause tegusõnaga (VSO)?',['iiri','eesti','jaapani','türgi','rootsi','hiina'],'Iiri keeles on järjekord: tegusõna, alus, sihitis.'],
    ['Grizelda Kristiņat peetakse viimaseks, kes rääkis liivi keelt emakeelena. Kus riigis ta 2013. aastal suri?',['Kanadas','Lätis','Eestis','Rootsis','Austraalias','Ameerika Ühendriikides'],'Ta põgenes kodumaalt 1944. aastal ja elas 103-aastaseks.']),
  ...f('Ajalugu',
    ['Mis aastal sai Tallinn Lübecki linnaõiguse?',['1248','1154','1219','1285','1346','1410'],'Selle andis Taani kuningas Erik IV.'],
    ['Mis aastal müüs Taani kuningas Põhja-Eesti Saksa ordule?',['1346','1227','1343','1398','1525','1561'],'Kolm aastat pärast jüriöö ülestõusu algust. Hind oli 19 000 hõbemarka.'],
    ['Mis leping lõpetas 1582. aastal Liivi sõja Poola-Leedu ja Moskva vahel?',['Jam Zapolski vaherahu','Pljussa vaherahu','Stolbovo rahu','Altmargi vaherahu','Oliwa rahu','Kardise rahu'],'Pljussa vaherahu sõlmisid aasta hiljem Rootsi ja Moskva.'],
    ['Mis aastal ilmus esimene eestikeelne täispiibel?',['1739','1535','1632','1686','1715','1802'],'Tõlget juhtis Anton thor Helle. 1686. aastal ilmus lõunaeestikeelne Uus Testament.'],
    ['Kes oli viimane Bütsantsi keiser?',['Constantinus XI','Justinianus I','Basileios II','Alexios I','Michael VIII','Johannes VIII'],'Ta langes Konstantinoopoli kaitstes 29. mail 1453.']),
  ...f('Muusika',
    ['Milline on Arvo Pärdi esimene teos tintinnabuli-stiilis?',['Für Alina','Credo','Fratres','Tabula rasa','Nekrolog','Spiegel im Spiegel'],'Lühike klaveripala aastast 1976.'],
    ['Mis nootidest koosneb Wagneri „Tristani akord“?',['F–H–Dis–Gis','C–E–G–H','D–F–As–C','E–Gis–H–D','F–As–C–Es','G–H–D–F'],'See kõlab ooperi „Tristan ja Isolde“ teises taktis.'],
    ['Mitu piiratud transponeeritavusega laadi kirjeldas Olivier Messiaen?',['7','3','5','6','8','12'],'Esimene neist on täistoonhelirida.'],
    ['Mitmes järjekorras saab üles kirjutada kõik 12 heliastet, igaüht üks kord?',['479 001 600','144','4096','39 916 800','1 307 674 368','8 916 100 448 256'],'12! ehk kõik dodekafoonia read, kui transpositsioone eraldi lugeda.']),
  ...f('Maailm ja kosmos',
    ['Mitme Maa päevaga teeb Veenus tähtede suhtes ühe pöörde ümber oma telje?',['243','1','59','117','225','365'],'Aasta on Veenusel lühem: 225 päeva.'],
    ['Milline neist kuudest tiirleb oma planeedi pöörlemisele vastassuunas?',['Triton','Titan','Europa','Ganymedes','Kallisto','Titania'],'Neptuun püüdis Tritoni ilmselt Kuiperi vööst.'],
    ['Millised kaks riiki on ümbritsetud ainult riikidega, millel endalgi pole merepiiri?',['Liechtenstein ja Usbekistan','Šveits ja Austria','Luksemburg ja Andorra','Kasahstan ja Mongoolia','Nepal ja Bhutan','Lesotho ja Eswatini'],'Neid nimetatakse topelt sisemaariikideks.'],
    ['Milline saar on Eesti kõige põhjapoolsem maa?',['Vaindloo','Keri','Prangli','Osmussaar','Naissaar','Aksi'],'Vaindloo on Soome lahel, pindala umbes 6 hektarit.'])
]
export const size=10,seconds=45,perField=2,pass=50,prize=100
// One sitting: ten questions, at most two of a field, each with its answers in another order. right: the index of the
// right one.
export function deal(random=Math.random){
  const shuffle=list=>{const a=list.slice();for(let i=a.length-1;i>0;i--){const k=Math.floor(random()*(i+1));[a[i],a[k]]=[a[k],a[i]]}return a}
  const count={},out=[]
  for(const q of shuffle(pool)){
    if(out.length===size)break
    if((count[q.f]||0)>=perField)continue
    count[q.f]=(count[q.f]||0)+1
    const options=shuffle(q.a)
    out.push({f:q.f,q:q.q,why:q.why,options,right:options.indexOf(q.a[0])})
  }
  return out
}
export const percent=(right,of=size)=>Math.round(100*right/of)
// How language models did on the real exam (2500 questions), per cent. Scale's board as it stood on the date given.
export const models=[{name:'GPT-4o',value:2.7},{name:'o1',value:8},{name:'Claude Fable 5.1',value:46.5},{name:'GPT 6 Astra',value:54.8}]
export const source={url:'labs.scale.com/leaderboard/humanitys_last_exam',date:'17.09.2026'}
// You among the models, the best first; a tie goes to you.
export const table=(name,value)=>[{name,value,you:true},...models].sort((a,b)=>b.value-a.value||(b.you?1:0)-(a.you?1:0))
export const verdict=v=>v===100?'Inimkond on päästetud.':v>=80?'Professorid tahavad sinuga rääkida.':v>=pass?'Eksam sooritatud. Inimkonnal on veel lootust.':v>=30?'Läbi kukkusid, aga pea püsti.':'Pakkudes saab keskmiselt 17 %.'
// What is kept per identity (progress-rules.js): the best result, the sittings and whether the prize was paid.
export function revive(v){
  const n=(x,most)=>Number.isInteger(x)&&x>=0&&x<=most
  return v&&typeof v==='object'&&n(v.best,100)&&n(v.sat,1e6)?{best:v.best,sat:v.sat,paid:v.paid===true}:undefined
}
// A finished sitting: the new book and whether it earns the prize, which is paid once.
export function sit(book,value){
  const b=revive(book)||{best:0,sat:0,paid:false},won=value>=pass&&!b.paid
  return {book:{best:Math.max(b.best,value),sat:Math.min(1e6,b.sat+1),paid:b.paid||won},won}
}
