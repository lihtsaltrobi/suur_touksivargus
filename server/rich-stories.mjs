// B2227: the stories of the list of the rich (server/rich.mjs), out of what one has done in the game and never out of anything about the person
// who plays. A story is an opening about where the money comes from and a remark or two; each has many wordings, and those that the
// people just above have are passed over, so that neighbours do not read alike. Names stay out of the sentences (they cannot be
// inflected safely); a firm's name stands in the nominative.
// f (facts): {v, total, homes, firms:[{id,name}], work:[{why,n,d}], cars:[name], crafts, haul:{n,km}, fish:{n,kg}, streets, missions, fame:{law,folk,under,…}, days}
import {euro} from '../public/rich-rules.js'

const few=(n,one,many)=>n===1?'üks '+one:n+' '+many
const homes=f=>few(f.homes,'kodu','kodu'),num=n=>String(n).replace(/\B(?=(\d{3})+(?!\d))/g,'\xa0'),kilo=n=>n.toLocaleString('et-EE',{maximumFractionDigits:1})
const groups={
  'transport':'taxi parcel hitch codriver haul','põllumajandus':'farm chores vargamae cider farm-stall','merendus':'fishing seaboss','kontoritöö':'desk laksuamet kapajev kutse',
  'õnnemängud':'casino casino-won casino-wheel poker bag-loot','jõugutöö':'mob crewday crewjob gang','korrakaitse':'thief police','autosport':'race','jäätmevedu':'waste sorting','lumetõrje':'lumi nightplough clip',
  'seiklused':'mission tale explorer island jasper kilekott kevadtuli','meelelahutus':'rap singalong standup laulupidu turniir duel arena ctf blocks glider','teenindus':'care favour errand work canvass','loodus ja loomad':'zoo vabaohu nature',
  'kaubandus':'smuggle salakaup car-sell furniture-sell','pangandus':'deal','kindlustus':'insurance','poliitika':'friends','börs':'dividend bourse'
}
const groupOf=Object.fromEntries(Object.entries(groups).flatMap(([g,l])=>l.split(' ').map(k=>[k,g])))
const trades={rent:'tõuksirent',yard:'laevaehitus',cafe:'toitlustus',baar:'ööelu',sahk:'lumetõrje',remont:'autoremont',jaatmed:'jäätmevedu',veod:'kaugvedu'}

// Up to two fields of activity, the one that weighs more first: what one has, and four times what one has earned lately.
export function fieldsOf(f){
  const w={},add=(k,n)=>{if(k&&n>0)w[k]=(w[k]||0)+n}
  add('kinnisvara',f.v.homes);add('börs',f.v.shares);add('pangandus',f.v.terms+f.v.bank/2);add('sõidukid',f.v.cars);add('suurprojektid',f.v.other);if(f.v.cash>3000)add('säästmine',f.v.cash/2)
  for(const q of f.firms)add(trades[q.id],f.v.firms/f.firms.length+500)
  for(const q of f.work)add(groupOf[q.why],q.d*4)
  const l=Object.entries(w).sort((a,b)=>b[1]-a[1]||(a[0]<b[0]?-1:1))
  if(!l.length||l[0][1]<100)return ['alustav rikas']
  return l.filter((q,i)=>i<2&&q[1]>=l[0][1]*.15).map(q=>q[0])
}

const firm=(f,...ids)=>f.firms.find(q=>ids.includes(q.id))?.name||f.firms[0]?.name
const many=f=>f.homes>1,has=(...ids)=>f=>f.firms.some(q=>ids.includes(q.id))
// The openings by field: [text(f), when(f)?]
const openings={
  'kinnisvara':[[f=>'Raha seisab seintes: nimel on '+homes(f)+' ja võtmekimp kaalub rohkem kui rahakott.',many],[f=>'Kogub kodusid nagu teised külmikumagneteid. Praegu on neid '+f.homes+'.',many],
    [f=>'Usub, et maad juurde ei tehta, kortereid aga küll. Neid on tal '+f.homes+'.',many],[()=>'Kogu vara mahub ühe katuse alla, sõna otseses mõttes.',f=>f.homes===1],
    [()=>'Oma kodu on käes ja sisekujundusest räägib ta ka siis, kui keegi ei küsi.',f=>f.homes===1],[()=>'Ostis enne mööbli ja mõtleb nüüd, kuhu see panna.',f=>!f.homes],[()=>'Diivan on korralik investeering: sellel saab ka istuda.',f=>f.v.homes>0]],
  'börs':[[()=>'Vaatab börsi enne hommikukohvi ja vahel kohvi asemel.'],[()=>'Ostab odavalt ja müüb kallilt. Kui läheb vastupidi, vaikib viisakalt.'],[()=>'Aktsiaid on sahtlis rohkem kui sokke. Sokid on vähemalt paaris.'],
    [()=>'Käib aktsionäride koosolekutel peamiselt võileibade pärast, aga hääletab alati.'],[()=>'Räägib graafikutest nii, nagu teised räägivad ilmast.']],
  'pangandus':[[()=>'Laseb rahal magada ja intressil tööl käia.'],[()=>'Pangas teatakse teda nimepidi ja kohvi pakutakse küsimata.'],[()=>'Kogub raha rahulikult ja ilma pauguta. Pauk tuleb siis, kui konto saab täis.'],
    [()=>'Eelistab panka sukasäärele, sest sukasäär intressi ei maksa.'],[()=>'Kõige suurem risk seni: läks panka ilma mütsita.']],
  'säästmine':[[()=>'Hoiab raha seal, kus seda on hea katsuda: taskus.'],[()=>'Panka ei kipu. Pank helistab ise.'],[()=>'Kulutab harva ja siis ka vastu tahtmist.'],[()=>'Rahakott on nii paks, et istub sellel nagu padjal.'],
    [()=>'Kõik pakkumised loeb läbi, aga raha jääb taskusse.'],[()=>'Iga euro on tal nimepidi teada ja ühtki neist ära ei saadeta.']],
  'sõidukid':[[()=>'Varandus seisab ratastel ja vajab aeg-ajalt pesu.'],[()=>'Hoiab raha bensiinipaagis ja garaažis, mitte pangas.'],[()=>'Teised koguvad marke, tema kogub võtmeid.'],[()=>'Parkimiskohta otsib kauem kui tööd.']],
  'suurprojektid':[[()=>'Pani raha suurde ehitusse ja käib seda nüüd aia tagant vaatamas.'],[()=>'Usub suurtesse plaanidesse. Kopp on juba maas.']],
  'tõuksirent':[[f=>'Rendifirma '+firm(f,'rent')+' teenib iga kord, kui keegi ei viitsi kõndida.',has('rent')],[f=>'Firma '+firm(f,'rent')+' hoiab linna kahel rattal ja omaniku telefonil.',has('rent')]],
  'laevaehitus':[[f=>'Firma '+firm(f,'yard')+' ehitab laevu. Seni on kõik ka ujunud.',has('yard')],[f=>'Tehas '+firm(f,'yard')+' lõhnab keevituse ja raha järele.',has('yard')]],
  'toitlustus':[[f=>'Kohvik '+firm(f,'cafe')+' müüb kohvi ja kuulab tasuta kogu linna muresid.',has('cafe')],[f=>'Teenib saiakestega. Kohviku '+firm(f,'cafe')+' arvepidamises on ka puru kirjas.',has('cafe')]],
  'ööelu':[[f=>'Baar '+firm(f,'baar')+' avatakse siis, kui teised rikkad juba magavad.',has('baar')],[f=>'Baari '+firm(f,'baar')+' omanik. Päikesevalgust teab peamiselt jutu järgi.',has('baar')]],
  'autoremont':[[f=>'Töökoda '+firm(f,'remont')+' teeb katkise auto terveks ja terve arve pikaks.',has('remont')],[f=>'Kuuleb mootorist läbi seina, mis viga. Töökoja nimi on '+firm(f,'remont')+'.',has('remont')]],
  'lumetõrje':[[f=>'Ootab lund rohkem kui lapsed. Firma: '+firm(f,'sahk')+'.',has('sahk')],[()=>'Teab, et iga lumehelves on kellegi arve.'],[()=>'Alustas ühe labidaga. Labidas on alles ja saab pühapäeviti puhata.']],
  'jäätmevedu':[[f=>'Firma '+firm(f,'jaatmed')+' tõestab iga päev, et raha ei haise.',has('jaatmed')],[()=>'Leidis raha sealt, kus teised nina kõrvale keerasid.'],[()=>'Sorteerib kõike, ka oma kviitungeid: paber paberisse.']],
  'kaugvedu':[[f=>'Firma '+firm(f,'veod')+' veab kõike peale vabanduste.',has('veod')],[f=>'Rekkad firmast '+firm(f,'veod')+' teavad Eesti teid paremini kui kaart.',has('veod')]],
  'transport':[[()=>'Teab linna iga auku nimepidi, sest on neist kõigist läbi sõitnud.'],[()=>'Raha tuleb ratastelt: mida pikem ots, seda rõõmsam rahakott.'],[f=>'Rekkaroolis on kogunenud '+num(f.haul.km)+' kilomeetrit ja sama palju arvamusi raadiojaamade kohta.',f=>f.haul?.km>=50],
    [()=>'Viib kohale inimesi, pakke ja vahel ka oma kannatuse piirini.'],[()=>'Ütleb, et otsetee on kahe punkti vahel see, kus politseid ei ole.']],
  'põllumajandus':[[()=>'Teab, et raha kasvab maa sees, aga ainult siis, kui kasta.'],[()=>'Tõuseb enne kukke. Kukk on selle pärast solvunud.'],[()=>'Linnakingad jäid linna, kummikud tasusid end ära esimese nädalaga.'],[()=>'Kartulivagu on tema börs ja vihm tema intress.']],
  'merendus':[[()=>'Teenib seal, kus teistel lähevad jalad märjaks.'],[()=>'Lahte vaatab nagu teised pangakontot.'],[()=>'Püüab kala, piraate ja vahel ka külmetuse.']],
  'kontoritöö':[[()=>'Tõestab, et ka toolil istudes saab rikkaks, kui tool on õige.'],[()=>'Vastab kirjadele kiiremini, kui neid saadetakse.'],[()=>'Kohvimasinaga on tal kontoris kõige pikem töösuhe.']],
  'õnnemängud':[[()=>'Väidab, et tal on süsteem. Kasiino väidab sama enda kohta.'],[()=>'Kasiinos tuntakse tema samme juba ukselt.'],[()=>'Rahakott käib üles-alla nagu lift, ainult muusika on parem.']],
  'jõugutöö':[[()=>'Nimetab ennast meeskonnamängijaks. Meeskond noogutab ja ei küsi rohkem.'],[()=>'Tegevusala kohta öeldi toimetusele: „Logistika.“ Rohkem ei öeldud.'],[()=>'Äripartnereid on palju ja neil kõigil on hüüdnimed.']],
  'korrakaitse':[[()=>'Püüab poevargaid ja saab selle eest rohkem kui vargad ise.'],[()=>'Pelgulinna kommiriiul magab tänu temale rahulikult.']],
  'autosport':[[()=>'Kiirus toob raha sisse ja rehvid viivad selle välja.'],[()=>'Lõpuni jõuab enamasti enne, kui teised rihma kinni saavad.']],
  'seiklused':[[()=>'Kui kellelgi linnas on mure, on temal varsti tasu.'],[()=>'Elukutset täpselt nimetada ei oska, aga helistatakse talle iga päev.'],[()=>'Lahendab teiste muresid tükitöö alusel.']],
  'meelelahutus':[[()=>'Publik plaksutab ja kassa kõliseb. Vahel ka vastupidi.'],[()=>'Tõestab, et nalja tehes saab ausat raha.'],[()=>'Lava on tema kontor ja aplaus boonus.']],
  'teenindus':[[()=>'Peseb, viib, toob ja aitab. Raha tuleb väikeste sammudega, aga neid on palju.'],[()=>'Naabrid ei saaks ilma temata hakkama ja maksavad selle eest hea meelega.'],[()=>'Ükski töö ei ole liiga väike, kui neid on päevas kümme.']],
  'loodus ja loomad':[[()=>'Loomad teda usaldavad. Rahakott tegi sellest omad järeldused.'],[()=>'Teenib seal, kus teised käivad pühapäeval jalutamas.']],
  'kaubandus':[[()=>'Ostab siit, müüb sealt ja vahepeal ei räägi sellest kellelegi.'],[()=>'Kaubamehe silm näeb hinda ka seal, kus silti ei ole.']],
  'kindlustus':[[()=>'Kindlustab poode kõige eest, ka selle eest, mida enne tema tulekut ei olnud.'],[()=>'Poepidajad ütlevad, et lepingust on raske keelduda.']],
  'poliitika':[[()=>'Hääletab südametunnistuse järgi. Südametunnistusel on palju sõpru.'],[()=>'Kuluaaride kohvi teab paremini kui eelnõusid.']],
  'alustav rikas':[[()=>'Rikkuse teekond on alles alguses, aga suund on õige.'],[()=>'Esimene miljon on planeerimisel. Kuupäev täpsustub.'],[()=>'Varandus on noor ja vajab kastmist.'],[()=>'Alustas nullist ja on sealt juba silmaga nähtavalt kaugemal.'],
    [()=>'Rahakott on uus, õhuke ja täis lootust.'],[()=>'Rikkaid tehakse vähehaaval. See siin on esimene vähe.'],[()=>'Toimetus hoiab silma peal: vaiksed alustajad üllatavad kõige rohkem.'],[()=>'Säästab iga senti ja mõne neist leiab hiljem taskust üles.']]
}
const full=[()=>'Üle poole varandusest on taskus, mis teeb jooksmise raskeks.',f=>f.total>2000&&f.v.cash>f.total*.5]
// Remarks from what one has done; those with a condition come before those that fit anybody.
const remarks=[
  [f=>'Vabal ajal istub õnge taga. Raamatus on '+num(f.fish.n)+' kala'+(f.fish.kg>=1?', suurim '+kilo(f.fish.kg)+' kg. Käte vahe näitas suuremat.':'.'),f=>f.fish?.n>=3],
  [f=>'Jalga puhkab harva: läbi on käidud '+num(f.streets)+' tänavat.',f=>f.streets>=30],
  [f=>'Lõpetatud missioone on '+f.missions+', neist räägib ta ainult sõpradele ja kõva häälega.',f=>f.missions>=2],
  [f=>'Autosid on '+f.cars.length+', nii et esmaspäeva hommikul läheb valimisega aega.',f=>f.cars.length>=3],
  [f=>'Sõidab autoga '+f.cars[0]+'. Pesus käib see ausalt öeldes harva.',f=>f.cars.length===1||f.cars.length===2],
  [()=>'Autot ei ole. Ütleb, et tõuks on niigi kiire.',f=>!f.cars.length&&!f.crafts&&f.total>3000],
  [()=>'Kohtumisele ei tule alati maad mööda: kopteri või paadi võti on ka taskus.',f=>f.crafts>0],
  full,
  [()=>'Sularaha kannab kaasas vähe. Röövlitele soovitab kannatust.',f=>f.total>5000&&f.v.cash<f.total*.02],
  [f=>'Pangale on võlgu '+euro(f.v.loan)+'. Tema sõnul on pank kannatlik. Pank seda ei kinnitanud.',f=>f.v.loan>0],
  [()=>'Naabrid tervitavad teda esimesena ja vahel ka teist korda.',f=>f.fame?.folk>=25],
  [()=>'Politseinikud teavad tema nägu paremini kui nime.',f=>f.fame?.law<=-20],
  [()=>'Politseis räägitakse temast ainult head, mis teeb osa tuttavaid ettevaatlikuks.',f=>f.fame?.law>=25],
  [()=>'Mõned tuttavad paluvad end pildilt välja lõigata.',f=>f.fame?.under>=25],
  [f=>'Viimati nähti teda linnas '+f.days+' päeva tagasi. Raha ootab kannatlikult.',f=>f.days>=7],
  [f=>'Rekkaga on tehtud '+f.haul.n+' vedu ja söödud vähemalt sama palju võileibu.',f=>f.haul?.n>=3],
  [f=>'Firmasid on '+f.firms.length+', visiitkaarte rohkem.',f=>f.firms.length>=2]
]
const anybody=['Intervjuust keeldus, aga naeratas.','Palus kirjutada, et on tegelikult väga tagasihoidlik.','Edu saladus on enda sõnul varajane ärkamine. Naabrid mäletavad seda teisiti.','Suurim nõrkus: kohuke.',
  'Kajakas jälgis kolm päeva ega leidnud midagi kahtlast. See on kahtlane.','Küsimusele, kuhu raha paneb, vastas: „Kindlasse kohta.“','Toimetusele kinkis pastaka. Pastakas töötab.','Eeskujuks peab iseennast, aga ainult eelmisest aastast.',
  'Kviitungid hoiab alles. Keegi ei tea, miks.','Rahast ei räägi, aga silmad räägivad.','Fotograafi ees sättis mütsi, mida peas ei olnud.','Lubas järgmiseks aastaks midagi suurt. Täpsemalt ei tea veel isegi.',
  'Tuludeklaratsiooni kohta küsis, kas see on kohustuslik lugemine.','Ostab alati teise saiakese ka, igaks juhuks.']
const heads={'kinnisvara':['Võtmekimbu valitseja','Seinad töötavad tema heaks'],'börs':['Numbrid kuulavad sõna','Graafik, mis läks üles'],'pangandus':['Intress ei maga','Vaikne raha, sügav konto'],'sõidukid':['Varandus neljal rattal','Garaažist tippu'],
  'transport':['Rool toob raha','Linn sõidab, kassa kõliseb'],'õnnemängud':['Õnn istus samasse lauda','Kaardid rääkisid tõtt'],'jõugutöö':['Meeskond, kellest ei räägita','Logistika, nagu öeldi'],'põllumajandus':['Raha kasvab maa sees','Kummikutega tippu'],
  '':['Kuidas see raha tuli','Edu, mida keegi ei osanud oodata','Kajakas pidi kaks korda üle lugema','Rahakott, mis enam kinni ei lähe']}
const places={cash:'taskus',bank:'pangakontol',terms:'hoiustes',shares:'väärtpaberites',homes:'kodudes',cars:'sõidukites',firms:'ärides',other:'projektides'}

const hash=(s,n=7)=>{for(const c of String(s))n=Math.imul(n,31)+c.charCodeAt(0)|0;n^=n>>>15;return Math.imul(n,0x2c1b3c6d)>>>1}
// One of a list, by the player's own number, passing over the wordings in `near` as long as there are others.
const choose=(list,seed,near)=>{const at=seed%list.length;for(let i=0;i<list.length;i++){const q=list[(at+i)%list.length];if(!near.includes(q))return q}return list[at]}
// The story of one. seed: the row's own number; near: the wordings of those just above, to which this one's are added.
export function storyOf(facts,seed,near=[]){
  const f={work:[],cars:[],firms:[],...facts}
  const field=fieldsOf(f),fits=field.flatMap(k=>(openings[k]||[]).filter(q=>!q[1]||q[1](f))),first=(openings[field[0]]||[]).filter(q=>!q[1]||q[1](f))
  const open=choose(first.length&&first.some(q=>!near.includes(q))?first:fits.length?fits:openings['alustav rikas'],hash(seed,3),near)
  const own=remarks.filter(q=>q[1](f)),said=choose(own.some(q=>!near.includes(q))?own:anybody,hash(seed,5),near)
  const more=choose(anybody.filter(q=>q!==said),hash(seed,11),near),extra=own.find(q=>q!==said)
  const say=q=>typeof q==='string'?q:q[0](f),best=Object.keys(places).sort((a,b)=>f.v[b]-f.v[a])[0],part=f.total>0?Math.min(100,Math.round(f.v[best]/(f.total+f.v.loan)*100)):0
  const head=choose([...heads[field[0]]||[],...heads['']],hash(seed,13),near)
  near.push(open,said,head);while(near.length>21)near.shift()
  return {field:field.join(', '),story:say(open)+' '+say(said),
    long:[say(open),part>=30&&part<100&&!(best==='cash'&&[said,extra].includes(full))&&'Suurim osa varast, '+part+'%, on '+places[best]+'.',say(said),extra&&say(extra),say(more)].filter(Boolean).join(' '),head}
}
