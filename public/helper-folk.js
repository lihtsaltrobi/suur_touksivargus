// B2258: who the people are that ask for help (care-rules.js, favours-rules.js): their names, looks, ages and ways of talking.
// Each has a name nobody else in the towns has at that time (helper-rules.js nameAt). The words belong to a voice: a way of
// asking is a woman's or a man's, so a recorded line is never heard from the wrong mouth (tools/voice-lines.mjs reads voiced).
// Pure: the pages, the server, the tools and the tests run this.
import {dice} from './gang-rules.js'

// A name in the cases the game needs: Mirjam, Mirjami, Mirjamit; written out only where the rule does not hold.
const named=w=>{const [n,g,p]=w.split('/');return g?{n,g,p}:/[aeiouõäöü]$/.test(n)?{n,g:n,p:n+'t'}:{n,g:n+'i',p:n+'it'}}
const list=s=>s.split(' ').map(named)
// Women and men, young (y), grown (m) and old (o), 35 of each.
const pool={
  wy:'Mirjam Laura Liisa Triin/Triinu/Triinut Kärt/Kärdi/Kärti Getter Karoliina Marleen Eliise Greete Anette Johanna Merili Brigita Kätlin Sandra Lisette Birgit Sigrid Berit Marii Helena Carmen Keidi Annika Eleriin Miina Loore Maarja Emma Saskia Stella Teele Kristin Elisabet',
  wm:'Kertu Meeli Aime Piret Katrin Merike Anneli Kaja Kaire Ülle Tiina Marika Krista Heli Külli Signe Eve Moonika Terje Ingrid Pille Sirje Siiri Marge Kristel Eha Ave Reet/Reeda/Reeta Kairi Viivi Maire Jaana Riinu Evelin Janne',
  wo:'Helmi Malle Linda Õie Salme Hilda Aliide Elfriide Leili Virve Milvi Asta Erna Laine Vaike Lehte Selma Meeta Valve Ilme Heljo Luule Endla Elvi Alma Juta Ellen Silvi Niina Amanda Hella Veera Agnes/Agnese/Agnest Taimi Loreida',
  my:'Kaspar Rasmus/Rasmuse/Rasmust Markus/Markuse/Markust Robin Sander Mihkel/Mihkli/Mihklit Kristjan Siim Rainer Oliver Martin Rauno Silver Karmo Egert Trevor Joonas/Joonase/Joonast Artur Kevin Henri Magnus/Magnuse/Magnust Sten Tanel Romet Gregor Uku Ott/Oti/Otti Madis/Madise/Madist Taavi Ralf Johannes/Johannese/Johannest Erki Mattias/Mattiase/Mattiast Kermo Steven',
  mm:'Taavet Riho Margus/Marguse/Margust Urmas/Urmase/Urmast Raivo Ain Aivar Meelis/Meelise/Meelist Toomas/Toomase/Toomast Indrek/Indreku/Indrekut Marek Veiko Peeter/Peetri/Peetrit Ivo Tarmo Kalle Janek Rein/Reinu/Reinu Tarvo Jaanus/Jaanuse/Jaanust Heiki Sven Ahti Guido Allan Erik Viljar Raul Üllar Argo Jaak/Jaagu/Jaaku Kaido Egon Aare Raigo',
  mo:'Arvo Uno Albert Sulev Heino Harri Evald August Elmar Ants/Antsu/Antsu Eduard Ülo Leo Voldemar Arnold Feliks Edgar Hugo Rudolf Valter Raimond Jüri Eino Helmut Ago Viktor Osvald Bernhard Richard Vambola Aksel Konstantin Nikolai Mart/Mardi/Marti Eerik',
}
// One after another a different age and voice, so neighbours are never alike.
export const names=(()=>{
  const by=Object.entries(pool).map(([k,s])=>list(s).map(q=>({...q,sex:k[0],age:k[1]}))),order=['wo','mm','wy','mo','wm','my'].map(k=>Object.keys(pool).indexOf(k)),out=[]
  for(let i=0;i<35;i++)for(const k of order)out.push(by[k][i])
  return out
})()
// Visitors from abroad have names of their own: Latvian women, Finnish men.
export const guests=['Ilze','Pekka','Baiba','Jukka','Dace','Matti','Inese','Heikki','Zane','Mikko','Līga','Timo','Vita','Kari','Anda','Juha','Ieva','Antti','Rasma','Esa','Sanita','Veikko','Daina','Tapio','Aija','Seppo','Laima','Olavi','Velta','Reijo']
  .map((n,i)=>({...named(n),sex:i%2?'m':'w',age:'ymo'[i%3]}))
// Who else belongs to a favour: a builder, the drivers before a gate. None of them shares a name with those who ask.
export const others={
  m:list('Toivo Arne Lauri Paul Kuno Olari Jarmo Rivo Tiit/Tiidu/Tiitu Aadu Ervin Gunnar Olev Illar Tambet Ando Einar Neeme Paavo Veljo Enno Sergei Priidik/Priidiku/Priidikut Villu'),
  w:list('Kersti Eda Liina Mare Helve Ester Leelo Tuuli Kaidi Aet/Aeda/Aeta Imbi Maie'),
}

// ---- Looks: from the name alone, so Helmi is the same Helmi whenever she is met, and the ones after her look otherwise.
const pick=(a,r)=>a[Math.floor(r*a.length)]
export function lookOf({n,sex,age}){
  let h=7;for(let i=0;i<n.length;i++)h=Math.imul(h^n.charCodeAt(i),16777619)>>>0
  const r=i=>dice(h,i),w=sex==='w',old=age==='o'
  const top=w?old?pick([4,7,8,9,6],r(1)):pick([0,1,4,6,7,8,9],r(1)):old?pick([5,6,7,9,4],r(1)):pick([0,1,4,5,6,7],r(1)),long=top===8
  const color=pick(old?[2,3,5,7,8,10,4]:[1,2,3,4,5,6,7,8,9,10,11],r(2)),low=pick([1,2,3,5,7,8,10].filter(c=>c!==color),r(4))
  return {model:w?1:0,skin:pick([0,0,0,1,2,2,3],r(5)),hair:w?pick(old?[1,3,5,3]:[0,1,2,3,4,5,6,7],r(6)):pick(old?[0,0,0]:[0,0,0,5,2],r(6)),
    hairColor:old?6:pick([0,0,1,2,3,4,4,5],r(7)),gear:pick(old?[0,4,4,5,1]:[0,0,0,0,1,2,3,4,5].filter(g=>w||g!==5),r(8)),bag:w?pick([0,1,2,3],r(9)):pick([3,3,3,2],r(9)),jewel:w?pick([0,1,2,3],r(10)):0,
    fit:[top,color,long?pick([0,1],r(3)):w?pick(old?[1,4,3]:[0,1,3,4],r(3)):pick(old?[1,1,0]:[0,0,1],r(3)),low,w?pick([0,1,2,2],r(11)):pick([0,1,1,2],r(11)),pick([2,10,2,5],r(12))]}
}

// ---- Ways of asking. sex: whose words, age: of whom ('' of anybody), title: before the name (the ones of care-rules.js have the
// same genitive). In a line {n} is the name, {g} its genitive. say: what else is said while the favour lasts.
const way=(sex,age,title,lines,later,thanks,say={})=>({sex,age,title,lines,later,thanks,say})
export const ways={
  cross:[
    way('w','o',['Vanaproua','Proua'],['Oi, noor inimene, kas sa aitaksid mind?','Autod sõidavad nii kiiresti ja silmad pole enam need.','Kas saadaksid mind üle tee?'],'Ah, eks ma ootan, kuni tee tühjaks jääb.','Aitäh, kullake! Ilma sinuta seisaksin seal veel õhtuni.'),
    way('m','o',['Härra'],['Tere! Kas sul oleks vana mehe jaoks minut aega?','Arst keelas mul joosta, aga autod sellest ei tea.','Astume koos üle tee?'],'Olgu, loen seni autosid.','Näed, kohal mis kohal! Vanad jalad tänavad.'),
  ],
  home:[
    way('m','o',['Härra'],['Vabandust, ma olen vist ära eksinud.','Ümberringi on kõik majad uued, ma ei tunne tänavat enam ära.','Kas saaksid mind koju saata?'],'Pole hullu, küll ma kuidagi leian.','Siin ongi minu uks! Suur aitäh, sa oled kulda väärt.',
      {up:'Oi-oi! No hopp, kodu poole!',down:'Aitäh, siit saan juba ise edasi.',hurt:'Oi! Pane mind palun maha.',gun:'Relv? Seljas on küll kerge olla, aga mitte nii kerge.'}),
    way('w','o',['Proua','Vanaproua'],['Kullake, ma läksin ainult piima järele.','Nüüd on kõik nurgad ühte nägu ja koduuks on kadunud.','Kas sa viiksid mu koju?'],'Küll ma mõne tuttava nurga leian.','Minu enda uks! Tule teinekord pannkooke sööma.',
      {up:'Issake, kui kõrge! Edasi, minu kodu poole!',down:'Siit lähen juba ise, aitäh sulle.',hurt:'Appi! Pane mind kohe maha!',gun:'Pane see asi ära, kullake. Mina olen ka kaasas.'}),
  ],
  bags:[
    way('w','ym',['Ema','Proua'],['Appi, kott läks katki!','Õunad ja piim veeresid igale poole, ja laps ootab kodus.','Kas aitaksid need kokku korjata?'],'Pole midagi, korjan ise.','Kõik on alles! Aitäh, sa päästsid mu päeva.'),
    way('m','',['Härra'],['No tore! Kilekott andis alla.','Leib läks vasakule, piim paremale ja õunad igale poole.','Aitad korjata, enne kui kajakad jaole saavad?'],'Pole hullu, alustan õuntest.','Kõik koos, isegi leib on terve. Aitäh!'),
    way('w','o',['Vanaproua','Proua'],['Oh sa pime, koti sang läks katki!','Selg ei luba enam kummardada ja piim veereb juba minema.','Kas korjaksid mu kraami kokku?'],'Hea küll, seisan seni valvet.','Oh, isegi õunad on terved. Ole sa tänatud!'),
  ],
  cat:[
    way('w','',['Proua'],['Mu kass Miisu jooksis ära!','Ta on kuskil siinsamas, aga mind ta ei kuula.','Kas sa leiaksid ta mulle üles?'],'Küll ta õhtuks koju tuleb.','Miisu! Oh sa pätt. Aitäh, sa oled tõeline sõber.',{cat:'Miisu'}),
    way('m','',['Härra'],['Triibu lipsas uksest välja!','Ta istub kuskil lähedal ja teeb näo, et ei tunne mind.','Kas sa tooksid ta mulle tagasi?'],'Eks ta tuleb, kui kõht tühjaks läheb.','Triibu, sa kaabakas! Aitäh, nüüd joome piima. Tema, mitte mina.',{cat:'Triibu'}),
  ],
  phone:[
    way('w','ym',['Üliõpilane','Proua','Õpetaja'],['Mu telefon on kuskil siinsamas kadunud.','Laenasin sõbra oma ja helistan sellele kogu aeg.','Kuula, kust heliseb, ja too ta mulle. Helina pärast vabandan juba ette.'],'Pole midagi, ta heliseb veel tükk aega.','Ema jõudis juba helistada? Issand. Aitäh sulle!',
      {caller:['Ema','w'],call:'Kus sa oled, miks sa vastu ei võta? Kas sa sõid midagi?',answers:['Ma olen aus leidja, mitte {n}','Söön kohe, ema'],replies:['Aus leidja! Siis söö sina ka midagi, hääl on nii näljane.','See pole ju minu laps! Aga tubli, et sööd.']}),
    way('m','',['Härra','Muusik','Kokk'],['Mu telefon hüppas taskust välja ja peidab ennast.','Naabri telefoniga saan talle helistada, aga silmad teda ei leia.','Mine helina järgi ja too ta siia. Meloodia valis tütar, mitte mina.'],'Olgu, kuulan siis kaugelt oma helinat.','Kas abikaasa helistas? Siis on kiire. Suur aitäh!',
      {caller:['Abikaasa','w'],call:'Kus sa jääd? Supp jahtub ja kass vaatab juba sinu taldrikut.',answers:['Ma olen aus leidja, mitte {n}','Tulen kohe, kallis'],replies:['Aus leidja! Ütle talle siis, et supp on laual.','See pole küll minu mees! Aga supist jätkub kõigile.']}),
    way('w','o',['Vanaproua','Proua'],['Lapselaps kinkis mulle telefoni ja ma pillasin selle ära.','Ta heliseb kuskil siin, ma laenasin helistamiseks teise.','Sinu kõrvad on nooremad. Too ta mulle, palun!'],'Las heliseb, ega ma vastata nagunii ei oska.','Käes! Nüüd õpin lõpuks vastama ka. Aitäh!',
      {caller:['Lapselaps','m'],call:'Vanaema, sa helistasid mulle täna kogemata kümme korda!',answers:['Ma olen aus leidja, mitte {n}','Oi, vabandust!'],replies:['Aus leidja! Siis palun õpeta ta helistama ka.','Vanaema, sul on täna imelik hääl!']}),
  ],
  push:[
    way('m','',['Härra','Taksojuht'],['Aku on tühi nagu esmaspäeva hommik.','Lükka mind tagant, ja kui hoog on sees, hüüa „Nüüd!”.','Siis lasen siduri lahti ja ta ärkab. Loodetavasti.'],'Eks ma istun siin edasi ja kuulan vaikust.','Töötab! Nüüd ma ei julge teda enam kunagi seisma jätta.',
      {first:'Hüüa „Nüüd!”, kui hoog on sees!',fail:'Köh-köh-köh… Oi. Süüde oli väljas. Veel üks kord!',pace:'Hoogu juurde! Tubli!',again:'Lükka, lükka! Seekord on süüde sees.'}),
    way('w','',['Proua','Õmbleja'],['Jätsin tuled põlema ja nüüd ei tee auto häältki.','Lükka tagant, ja kui hoog on sees, hüüa „Nüüd!”.','Isa õpetas mulle, millal sidur lahti lasta.'],'Siis kuulan raadiot. Ah ei, raadio ka ei mängi.','Käib! Järgmine kord lükkan mina sind.',
      {first:'Olen roolis! Hüüa „Nüüd!”, kui hoog on sees.',fail:'Oi, vale käik! Veel üks kord, palun!',pace:'Väga hea! Veel, veel!',again:'Lükka edasi! Nüüd on õige käik sees.'}),
  ],
  door:[
    way('w','',['Postiljon'],['Sellel pakil sai silt vihmas märjaks ja majanumber läks laiali.','Saaja saatis numbri asemel mõistatuse. Neid inimesi on.','Lahenda ära ja vii pakk õige ukse taha, eks?'],'Siis pean vist ise peast arvutama hakkama.','Õige uks! Sinust saaks postiljon.'),
    way('m','',['Postiljon'],['Vihm pesi selle paki sildi puhtaks nagu akna.','Numbri asemel on mul ainult saaja mõistatus.','Kas sa nuputad selle välja ja viid paki õige ukse taha?'],'Eks ma koputan siis kõik uksed läbi.','Kohal! Võtan su järgmine kord jälle kaasa.'),
  ],
  coffee:[
    way('m','',['Töödejuhataja'],['Mu paariline on teisel objektil ja ilma kohvita ta betooni ei sega.','Vii talle see kruus. Joostes loksub ta maha.','Aga ära unele ka jää, külma kohvi pärast on siin ennegi streigitud.'],'Siis joon ise ära. Kolmas täna.','Kuum ja triiki täis! Täna tuleb sirge sein.'),
    way('w','',['Töödejuhataja','Insener'],['Betoon tuleb poole tunni pärast ja mu parim mees magab püsti.','Vii talle see kohv. Kõndides jääb kruus täis.','Ära kaua vaata, külmast kohvist läheb ta nägu nagu tellis.'],'Siis äratan ta vilega.','Kuum ja triiki täis! Täna tuleb sirge sein.'),
  ],
  scooter:[
    way('m','',['Rendimees'],['Keegi viskas meie renditõuksi vette. Äpp näitab, et ta on siin.','Mul on nöör ja magnet, aga selg on haige.','Viska sisse ja tiri välja, mis külge jääb. Ära nööri katki tõmba!'],'Olgu, küll ta ise ka ujuma õpib.','Sõit kestab neljasajandat päeva! Arve saadan ma kellelegi kindlasti.',
      {catches:['Kummik. Vasak. Parema leidsin eelmisel aastal.','Valimisplakat! Lubas, et ujub alati pinnal.','Tõuks! Ja sõit kestab ikka veel!']}),
    way('w','',['Mehaanik'],['Üks meie tõuks läks öösel ujuma. Ilma minuta.','Nöör ja magnet on kaasas, aga käed on juba kanged.','Viska sisse ja tiri välja. Rahulikult, nöör on vana!'],'Hea küll, kutsun siis tuukri.','Elus! Riputan ta kodus pesunöörile kuivama.',
      {catches:['Kummik! Ainult üks. Kelle jalg see nüüd külmetab?','Valimisplakat! Naeratab isegi vee all.','Tõuks! Näe, tuli põleb veel.']}),
  ],
  photo:[
    way('w','',['Turist'],['Tere! Mina tulema Cēsisest. Eesti keel on väga lihtne, ainult sõnad on rasked.','Palun üks pilt: mina ja see tore silt.','Ema muidu ei usu, et ma siin käisin.'],'Pole häda, ma teen ise. Minu käsi on pikk.','Nii ilus! Silt on ka peale jäänud. Paldies, aitäh!',
      {photos:['Oi! Ma pilgutasin. Veel üks, palun kaugemalt!','Nüüd oli tuvi ees. Või sinu sõrm. Palun hästi lähedalt!']}),
    way('m','',['Turist'],['Moi! Mina tulin laevaga Tamperest. Laev Tamperest ei tule, see oli nali.','Palun üks pilt: mina ja see hieno silt.','Naabrimees ei usu, et siin on nii ilus.'],'Pole viga, ma ostan postkaardi.','Hyvä! Silt on sirge ja mina ka peaaegu. Kiitos, aitäh!',
      {photos:['Oi, ma aevastasin! Veel üks, palun kaugemalt!','Nyt oli kajakas ees. Palun hästi lähedalt!']}),
  ],
  gulls:[
    way('w','',['Pagar'],['Panin korraks pirukad jahtuma ja nüüd on siin lennujaam.','Tütar toob katte, aga selleks läheb terve igavik ehk nelikümmend sekundit.','Hoia kajakad eemal! Jookse neile peale, suuremat pead käega vehkima.'],'Siis lähevad täna pirukad lennuga.','Kate käes! Näe, kõige tähtsamad pirukad jäid alles.',
      {boss:'Appi, see on Direktor! Tema jooksmist ei karda, vehi kätega!',soon:'Tütar juba tuleb! Veel natuke!'}),
    way('m','',['Pagar','Kohvikupidaja'],['Lauale jahtuma pandud pirukad on vist kõigile kajakatele teada.','Poeg jookseb katte järele, nelikümmend sekundit ja ta on tagasi.','Aja nad minema! Suurim jooksmist ei karda, sellele vehi kätega.'],'Siis söövad täna linnud sooja lõunat.','Kate peal! Ja pirukaid jäi meilegi.',
      {boss:'Ettevaatust, see on Kapten! Tema ees tuleb kätega vehkida!',soon:'Poeg juba jookseb! Pea vastu!'}),
  ],
  ladder:[
    way('m','',['Elektrik'],['Pirn on läbi, aga see redel käib nagu paadikaater.','Hoia alt kinni ja suru sinnapoole, kust ta ära vajub.','Ma ei karda kõrgust. Ma kardan maapinda.'],'Olgu, siis panen homme küünla.','Põleb! Ja mina olen ikka veel ühes tükis.',
      {up:'Ohoo, nüüd olen kõrgel. Hoia kindlalt!',calls:['Ohoo! Mitte nii viltu!','Tere, ema! Ei, ma ei saa praegu. Ma olen kõrgel ametikohal.']}),
    way('w','',['Elektrik'],['Lamp ei põle ja sellel redelil on oma iseloom.','Hoia alt kinni ja suru vastu, kui ta viltu vajub.','Mina hoian pirni ja sina hoiad mind.'],'Siis ootan päikesetõusu.','Valgus! Ja mitte ühtegi sinikat.',
      {up:'Nii, üleval. Ära sa lahti lase!',calls:['Hei! Me läheme viltu!','Tere, kallis! Ei, ma ei saa rääkida, ma seisan õhus.']}),
  ],
  hat:[
    way('m','mo',['Härra'],['Mu kübar! Tuul viis ta peast otse tervituse ajal.','Ta ootab alati, kuni jõuan kohale, ja lendab siis edasi.','Sina oled kiirem. Või vähemalt kannatlikum.'],'Las läheb. Tal on noor hing.','Hm, see pole küll minu kübar. Aga istub paremini kui minu oma!'),
    way('w','',['Proua'],['Mu kübar! Tuul võttis selle otse peast.','Iga kord, kui ma kummardan, hüppab ta jälle edasi.','Püüa ta kinni, sul on kiiremad jalad!'],'Las lendab, ehk näeb maailma.','Käes! Natuke räsitud, aga ikka ilus. Aitäh!'),
  ],
  gossip:[
    way('w','mo',['Vanaproua','Proua'],['Kas sa viiksid mu koti koduukseni? Seal on neli kilo kartulit ja üks kringel.','Käin aeglaselt, aga räägin kiiresti.','Ja kuula hoolega, pärast ma küsin!'],'Ah, kartul ootab. Uudised ka.','Näe, kuulasidki! Tänapäeval haruldane.',
      {wrong:'Oh, sa oled nagu minu Valdur, ei kuula kunagi. Aga kott on kohal, aitäh!',wait:'Oota, oota! Ma pole enam kaheksakümnene!',stories:[0,1,2]}),
    way('m','mo',['Härra'],['Kas aitaksid mu koti koduukseni? Raamatud on rasked, eriti head raamatud.','Käin tasakesi, aga jutustan hoogsalt.','Kuula hoolega, lõpus tuleb kontrolltöö!'],'Ah, raamat oskab oodata. Mina ka.','Viis pluss! Vana õpetaja tänab.',
      {wrong:'Istu, kaks! Aga kott on kohal, aitäh!',wait:'Tasa, tasa! Vanad põlved tulevad järele!',stories:[3,4]}),
  ],
  queue:[
    way('m','',['Härra'],['Hoia palun mu kohta, pean korraks parkimiskella keerama.','Astu ikka teistega kaasa. Vahe jätad, kohe on keegi vahel.','Trügijatele ütle, kus on järjekorra lõpp. Kindlalt, aga viisakalt.'],'Siis jääb auto trahvi ootama.','Tubli! Muide, mida siin müüakse? Nägin järjekorda ja võtsin sappa.'),
    way('w','',['Proua'],['Hoia mu kohta, palun! Rahakott jäi autosse.','Kui järjekord liigub, liigu kaasa. Vahet siin ei andestata.','Ja kes vahele trügib, saada viisakalt lõppu.'],'Siis seisan edasi ja loen münte.','Aitäh! Sina oled nüüd järjekorras tähtsam kui mina.'),
  ],
  parked:[
    way('w','mo',['Majahoidja'],['Keegi jättis auto otse värava ette ja prügiauto ei pääse sisse.','Omanik on siinsamas, need kolm vaatavad kõik kahtlaselt mujale.','Piilu autosse ja mõtle välja, kelle oma see on.'],'Siis hakkan vist käbisid kapotile laduma.','Värav vaba! Sul on uurija silm.'),
    way('m','',['Majahoidja','Kolimismees'],['Värav on kinni pargitud ja kolimisauto ootab juba.','Omanik on siinsamas. Need kolm vilistavad kõik liiga süütult.','Piilu autosse ja ütle, kelle oma see on.'],'Siis kannan klaveri üle auto.','Värav lahti! Sa nuputad nagu päris detektiiv.'),
  ],
}
// The way somebody asks for this: one that fits their voice and age, or null. seed: which, when there are more.
export function wayOf(kind,{sex,age}){
  for(const w of ways[kind]||[])if(w.sex===sex&&(!w.age||w.age.includes(age)))return w
  return null
}
export const fill=(text,q)=>text.replace(/\{([ng])\}/g,(_,c)=>q[c])
