// B1802: what is said at the Open Air Museum: the people of the farms, the guard, the axe, the swing and the lesson. All of them are
// made up. Short, and the point of it in the last words.
export const people={
  endel:{name:'Valvur Endel',voice:'m2',lines:['Aed on 1957. aastast. Mina olen vanem ja püsin paremini püsti.','Tuulikust läbi ei roni. Eile üks ronis. Täna on ta mölder.','Piletiga võib vaadata kõike. Ilma piletita vaatan mina.']},
  miina:{name:'Perenaine Miina',voice:'w',lines:['Ahi läheb soojaks kolme tunniga. Mees läheb soojaks siis, kui supp on laual.','See katus peab sada aastat. Siis algab garantiiremont.']},
  jaan:{name:'Peremees Jaan',voice:'m',lines:['Kahekorruseline ait. Üleval magasid tüdrukud. All magas isa, üks silm lahti.','Paekivi ei põle. Me proovisime ainult ühe korra.']},
  leena:{name:'Saunanaine Leena',voice:'w2',lines:['Korstnat ei ole. Suits läheb ise ära, kui tal igav hakkab.','Aknast ma ei vaata. Aknast vaatab külm.']},
  madis:{name:'Kõrtsmik Madis',voice:'m',lines:['Hobused seisid kivist majas, mehed palkmajas. Kivist maja jäi terveks.','Hernesupp on eilne. Homme on ta veel parem.']},
  alma:{name:'Poodnik Leontine',voice:'w2',lines:['Võlgu ei anna. Vanaisa andis. Raamat on siiani lahti.','Heeringas on värske. Oli.']},
  villem:{name:'Koolmeister Villem',voice:'m2',lines:['Kell on kaheksa. Kell on siin alati kaheksa.','Nurk on vaba. Ajutiselt.']},
  raissa:{name:'Roosta perenaine Reet',voice:'w',lines:['Aia kivid tulid põllult. Kevadel tulid uued. Kivi on meil ainus kindel saak.','Pulmas kestis tants kolm päeva. Neljandal otsiti pruuti, ta magas aidas.']},
  kusti:{name:'Kolga Kusti',voice:'m2',lines:['Hiidlane ei valeta. Hiidlane ootab, kuni sa ise aru saad.','Mandrile minek on kerge. Raske on seal tõsine olla.']},
  manni:{name:'Setu Manni',voice:'w2',lines:['Astu sisse. Väljapääs on kolme piruka taga.','Laulan sulle ette. Sina kordad. Õhtuks on ilus.']},
  toomas:{name:'Mölder Toomas',voice:'m',lines:['Kui tuult ei ole, siis mölder puhub. Peamiselt juttu.','Kivi käib ringi, tiivad käivad ringi. Mina seisan. Keegi peab ju kaine olema.']},
  vaike:{name:'Naabrinaine Vaike',voice:'w',lines:['Auto ostsime kaheksa aastat järjekorras. Sõitnud oleme korra. Järjekorda.','Seinad on õhukesed. Naabri raadiost kuulen uudiseid enne naabrit.']},
  arvo:{name:'Kalur Arvo',voice:'m2',lines:['Võrk kuivab, kala ujub, mina istun. Kõik on oma kohal.','Eile sain nii suure lesta, et ta ei mahtunud juttu.']},
  kaarel:{name:'Sepp Joosep',voice:'m',lines:['Raud tuleb taguda, kui ta kuum on. Sõrm sai ka kuum. Teda ma enam ei tao.']},
  linda:{name:'Kiigevanem Linda',voice:'w',lines:['Hoog võetakse põhjast. Nagu elus ikka.','Üle võlli on keelatud. Ma pean seda ütlema. Teised pealt vaatama.']}
}
export const said={
  gate:'Endel vaatab sind, siis aeda, siis jälle sind. „Aed on sellel küljel, kust sisse ei saa. Pilet on sellel küljel, kust saab."',
  fence:'Tere! Pilet palun!',lost:'Küll ma su kohvikust leian!',paid:'Ilusat päeva. Uks on ka olemas.',
  out:'Endel saatis su viisakalt väravast välja. Ta hoidis isegi ust.',jumped:'„Pilet on neli eurot. Aia pealt sisse on seitse. Aed tahab ka süüa."',
  till:{have:'„Sul on pilet juba olemas. Sind on siin täna nähtud. Kaks korda isegi."',sell:'„Tere! Üks pilet, üks päev, sada aastat tagasi. Plaan on hinna sees."'},
  broke:'„Raha ei ole? Siis on sul täna tasuta vaade. Väljastpoolt."',
  axe:{
    ask:'„Kuule, mandri inimene. Mul on hea kirves. Ainult et see on Pulga Jaani käes. Laenasin nädalaks, eelmisel sajandil. Tood ära?"',
    pulga:'„Kusti kirves? Hea kirves. Nii hea, et Sassi-Jaani Miina võttis kohe kätte. Mina sain vastu poti kapsaid. Potti ta tahab ka tagasi."',
    sassi:'„Siin ta on, terve ja terav. Vars läks katki, panin uue. Tera kulus ära, panin ka uue. Vii Kustile tema vana kirves."',
    kolga:'„Oo! Vanaisa kirves! Kohe tunnen ära, et on sama: ikka ei lõika."',
    busy:'„Mis sa siin seisad? Kirves ise ei kõnni. Kui kõnniks, oleks ta ammu Rootsis."',
    later:'„Kirves on kodus. Naaber juba vaatas teda. Tule poole tunni pärast, siis on ta jälle kadunud."',no:'„Mina ei kiirusta. Kirves ka mitte."'},
  round:'Kõik nähtud! Leida kassast annab auhinna: „Meie töötajad ei ole nii kaugele jõudnud."',
  swing:{first:['Hoog sisse, kui oled all!','Põlved!'],high:['Ilus! Küla juba paistab!','Kõrgem kui kirikuõpetaja lubas!'],cross:['Aitab! Kiik on vanem kui sina!','Üle võlli ei lähe! Mul on aruanne kirjutada!'],
    over:'Üle võlli! Linda peab kiige kinni. „Nüüd on sul müts seal, kus jalad. Maha!"'}
}
// The lesson at Kuie: q, three answers, which is right, what the master says to the wrong ones (by their order).
export const questions=[
  {q:'Peremehel on seitse lehma. Naaber laenab kaks. Mitu lehma on laudas?',a:['Viis','Seitse','Oleneb naabrist'],right:0,no:{1:'„Seitse on paberil. Laudas on viis."',2:'„Naaber ei ole arv. Kahjuks."'}},
  {q:'Mitu kopikat on rublas?',a:['Kümme','Sada','Alati liiga vähe'],right:1,no:{0:'„Kümne kopikaga saad heeringa saba."',2:'„Õige elus, vale koolis."'}},
  {q:'Kirjuta tahvlile. Kumb on õige?',a:['Jäääär','Jääär','Jäär'],right:0,no:{1:'„Üks ä on puudu. Selle peal keegi seisis."',2:'„Jäär on lammas. Sinusugune."'}},
  {q:'Kuhu voolab Emajõgi?',a:['Võrtsjärve','Peipsi järve','Tartusse, siis on tal igav'],right:1,no:{0:'„Sealt ta tuleb. Pööra kaart ümber. Ja ennast ka."',2:'„Tartust voolab ta läbi. Nagu üliõpilane."'}},
  {q:'Küünar on 53 sentimeetrit. Kui pikk on kaks küünart?',a:['106 sentimeetrit','103 sentimeetrit','Oleneb poodnikust'],right:0,no:{1:'„Kolm sentimeetrit on kadunud. Otsi neid nurgast."',2:'„Poodnikul on tõesti lühem käsi. Aga vale."'}},
  {q:'Mis kuul külvatakse rukis?',a:['Mais','Septembris','Siis, kui naaber külvab'],right:1,no:{0:'„Mais külvad sina rukist ja jaanuaris sööd lund."',2:'„Naaber vaatab ju sinu järele!"'}},
  {q:'Kumb on õige lause?',a:['Ma lähen kooli','Ma lähen kooli poole','Ma läksin juba koju'],right:0,no:{1:'„Poole tee peal on kõrts. Ei."',2:'„Seda ma kardan iga päev."'}},
  {q:'Viies aidas on igas kaheksa kotti vilja. Hiired söövad ära neli kotti. Mitu jääb?',a:['36','40','Hiired jäävad'],right:0,no:{1:'„Hiired tänavad sind hea arvamuse eest."',2:'„Hiired jäävad alati. Aga kotte oli küsitud."'}},
  {q:'Mida teeb õpilane, kui õpetaja siseneb?',a:['Tõuseb püsti','Tõuseb ja läheb','Vaatab ahju'],right:0,no:{1:'„Pool on õige. Teise poole eest nurka."',2:'„Ahi ei anna hinnet."'}}
]
export const verdict={5:'„Viis. Sinust saab veel vallakirjutaja. Ära kurvasta."',4:'„Neli. Üks kord nurgas käinud inimene on haritud."',3:'„Kolm. Sa tead nurka paremini kui raamatut."',2:'„Kaks. Nurgale panen su nime peale."'}
export const slate={right:['„Õige. Ära harju."','„Õige. Istu sirgelt."'],corner:'Nurgas on huvitav: vasakul sein, paremal sein.'}
// B2308: who says what in which of the four voices (m, w, m2, w2), for tools/voice-lines.mjs.
const by=(who,...texts)=>texts.map(text=>({who:people[who].name,voice:people[who].voice,text})),A=said.axe,W=said.swing
export const voiced=[...Object.entries(people).flatMap(([k,q])=>by(k,...q.lines)),...by('endel',said.fence,said.lost,said.paid,said.jumped,said.broke),
  ...by('kusti',A.ask,A.kolga,A.busy,A.later,A.no),...by('jaan',A.pulga),...by('miina',A.sassi),...[said.round,said.till.have,said.till.sell].map(text=>({who:'Leida',voice:'w2',text})),
  ...by('linda',...W.first,...W.high,...W.cross,W.over),...by('villem','Tere, lapsed!',...questions.flatMap(q=>[q.q,...Object.values(q.no)]),...Object.values(verdict),...slate.right)]
