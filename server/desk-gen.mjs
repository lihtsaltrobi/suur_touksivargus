// B1566: generated programming tickets for the Industry62 desks, after the six hand-written ones (public/desk-rules.js).
// Server only: the seed and the right answer never leave it, the browser gets view(). Kinds:
//   fix     pick the line that makes the tests pass          bug    which line has the bug (off-by-one, comparison,
//   output  what does the snippet print                              null check, missing await, wrong variable)
//   regex   which pattern matches the samples                sql    fill the missing WHERE / JOIN / GROUP BY
//   log     tick every conclusion the log shows (several)
// The truth is never written by hand: every option is really run, the JS in node:vm (async code drained in the same
// call), the patterns with RegExp, the SQL in an in-memory node:sqlite database. A draw where not exactly one option
// is right, or where a wrong option cannot be told from the right one by what the ticket shows, is thrown away and the
// next sub-seed tried. Clients, names and numbers are made up.
import vm from 'node:vm'
import {DatabaseSync} from 'node:sqlite'
import {levels} from '../public/desk-rules.js'

// A small seeded generator (mulberry32) and the draws built on it.
export function rng(seed){
  let a=seed>>>0
  return ()=>{a=a+0x6D2B79F5>>>0;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296}
}
function tools(r){
  const g={r,int:(a,b)=>a+Math.floor(r()*(b-a+1)),pick:a=>a[Math.floor(r()*a.length)],chance:p=>r()<p,
    shuffle:a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a},
    some:(a,n)=>g.shuffle(a).slice(0,n)}
  return g
}
// A value as JS source (also how results are shown). Runs inside the vm too, so it uses nothing from outside.
export function lit(v){
  if(typeof v==='string')return "'"+v.replace(/\\/g,'\\\\').replace(/'/g,"\\'")+"'"
  if(v===null)return 'null'
  if(v===undefined)return 'undefined'
  if(Array.isArray(v))return '['+v.map(lit).join(', ')+']'
  if(typeof v==='object')return '{'+Object.keys(v).map(k=>k+': '+lit(v[k])).join(', ')+'}'
  return String(v)
}
// Runs code, then each call (JS source); returns lit() of each result, or '!'+error name. Async results are awaited.
// The time limit is only a guard (no template loops); a tight one would make a busy server draw another ticket.
export function run(code,calls){
  const ctx=vm.createContext({__out:[]},{microtaskMode:'afterEvaluate'})
  const one=(c,i)=>`try{Promise.resolve(${c}).then(v=>{__out[${i}]=__lit(v)},e=>{__out[${i}]='!'+(e&&e.name||'Error')})}catch(e){__out[${i}]='!'+(e&&e.name||'Error')}`
  vm.runInContext(code+'\n;const __lit='+lit+';\n'+calls.map(one).join('\n'),ctx,{timeout:3000})
  return calls.map((_,i)=>ctx.__out[i]??'!Timeout')
}
// What console.log prints, line by line.
export function printed(code){
  const ctx=vm.createContext({__lines:[]},{microtaskMode:'afterEvaluate'})
  vm.runInContext('const console={log:(...a)=>__lines.push(a.map(String).join(" "))};\n'+code,ctx,{timeout:3000})
  return [...ctx.__lines].join('\n')
}
const said=v=>v.startsWith('!')?'viga '+v.slice(1):v
const call=(fn,args)=>fn+'('+args.map(lit).join(', ')+')'

const clients=['Kilukarp OÜ','Tõukur AS','Pilvemetsa Pank','Vihmavari Kindlustus','Sprotimaailm OÜ','Kohvikoll AS','Ratas-Rull Rent',
  'Tolmuimeja Tehas OÜ','Lumelabidas Logistika','Kartulikott Kaubandus','Saunavihk Startup OÜ','Kalamaja Kringel AS','Hapukurk Holding','Pliiats & Partnerid']
const people=['Kadri','Mart','ülemus Tõnu','Liis','Jaanus','Piret','Siim','Kristjan','Merilin']
const names=['Mari','Jüri','Liis','Mart','Kati','Peeter','Ants','Kristi','Siim','Tiina','Rein','Malle','Urmas','Eha','Tõnis','Ülle']
const cities=['Tallinn','Tartu','Pärnu','Narva','Valga','Rakvere']
const stops=['Balti jaam','Vabaduse väljak','Kaubamaja','Hobujaama','Ülemiste','Kopli','Telliskivi','Kadriorg','Pirita']
const words=['tõukeratas','arveldus','kilukarp','pilvemets','kohvitass','sõidumeerik','laadija','kringel']
const cap=t=>t[0].toUpperCase()+t.slice(1)
const intro=g=>g.pick([`${g.pick(clients)} kaebab: `,`${cap(g.pick(people))} saatis pileti: `,`Klient ${g.pick(clients)}: `,''])
// A story after its opening: the sentence goes on in lower case.
const lead=(g,text)=>{const i=intro(g);return i?i+text[0].toLowerCase()+text.slice(1):text}

// fix: the code with ___ for the missing line, the right line and wrong ones, test calls and a reference in plain JS.
const fixes=[
  {min:0,make(g){
    const a=g.int(1,3),b=g.pick([2,3,4,5].filter(x=>x!==a)),fn=g.pick(['hind','rendiHind','sõiduHind']),v=g.pick(['minutid','kestus'])
    return {title:'Rendi hind on vale',story:intro(g)+`sõidu alustamine maksab ${a} € ja iga minut ${b} €, aga arve on vale.`,fn,
      code:`function ${fn}(${v}) {\n  return ${a} + ___\n}`,right:`${v} * ${b}`,wrongs:[`${v} + ${b}`,`${b} / ${v}`,`(${v} - 1) * ${b}`,`${v} * ${a}`],
      cases:[[0],[g.int(2,6)],[g.int(8,15)]],ref:m=>a+m*b}
  }},
  {min:0,make(g){
    const s=g.pick([{fn:'akuEkraanil',v:'protsent',max:100,what:'laadija saadab vahel liiga suure numbri, ekraanil tohib olla kõige rohkem 100.'},
      {fn:'lubatudKiirus',v:'kmh',max:25,what:'tõuks ei tohi sõita kiiremini kui 25 km/h.'},{fn:'helitugevus',v:'tase',max:10,what:'kõlari helitugevus on kõige rohkem 10.'}])
    const {fn,v,max}=s
    return {title:'Number läheb üle piiri',story:intro(g)+s.what,fn,code:`function ${fn}(${v}) {\n  return ___\n}`,
      right:`Math.min(${max}, ${v})`,wrongs:[`Math.max(${max}, ${v})`,`${v} % ${max}`,`${v} > ${max} ? ${v} : ${max}`,`Math.min(${v}, 0)`],
      cases:[[g.int(1,max-1)],[max],[g.int(max+1,2*max-1)]],ref:x=>Math.min(max,x)}
  }},
  {min:0,make(g){
    const n=g.pick([16,18,g.int(5,20),g.int(50,200)]),s=g.pick([{fn:'tohibRentida',v:'vanus',what:`tõuksi tohib rentida alates ${n}. eluaastast.`},
      {fn:'saabBoonuse',v:'sõite',what:`boonuse saab klient, kellel on vähemalt ${n} sõitu.`},{fn:'onSoodus',v:'punktid',what:`soodustus kehtib alates ${n} punktist.`}])
    const {fn,v}=s
    return {title:'Piirväärtus ei tööta',story:intro(g)+s.what,fn,code:`function ${fn}(${v}) {\n  return ___\n}`,
      right:`${v} >= ${n}`,wrongs:[`${v} > ${n}`,`${v} !== ${n}`,`${v} <= ${n}`,`${v} === ${n}`],cases:[[n-1],[n],[n+1]],ref:x=>x>=n}
  }},
  {min:0,make(g){
    const s=g.pick([
      {fn:'piirang',a:'öö',b:'vihm',what:'kiirust piiratakse, kui on öö või sajab vihma. Piisab ühest põhjusest.',right:'öö || vihm',wrongs:['öö && vihm','!öö || vihm','öö !== vihm'],ref:(a,b)=>a||b},
      {fn:'saabLaenata',a:'kinnitatud',b:'laetud',what:'tõuksi saab laenata ainult siis, kui konto on kinnitatud ja aku on laetud.',right:'kinnitatud && laetud',wrongs:['kinnitatud || laetud','kinnitatud !== laetud','!kinnitatud && laetud'],ref:(a,b)=>a&&b},
      {fn:'hoiata',a:'tühi',b:'lõppenud',what:'hoiatus tuleb, kui aku on tühi, aga sõit pole veel lõppenud.',right:'tühi && !lõppenud',wrongs:['tühi || !lõppenud','!tühi && lõppenud','tühi && lõppenud'],ref:(a,b)=>a&&!b}])
    return {title:'Tingimus on vale',story:intro(g)+s.what,fn:s.fn,code:`function ${s.fn}(${s.a}, ${s.b}) {\n  return ___\n}`,right:s.right,wrongs:s.wrongs,
      cases:g.shuffle([[true,false],[false,true],[false,false],[true,true]]),ref:s.ref}
  }},
  {min:0,make(g){
    const list=[g.some(stops,3),g.some(stops,1),g.some(stops,4)]
    return {title:'Viimane peatus on vale',story:intro(g)+'rakendus peab näitama liini viimast peatust, aga näitab valet.',fn:'viimane',
      code:'function viimane(peatused) {\n  return peatused[___]\n}',right:'peatused.length - 1',wrongs:['peatused.length','0','1'],cases:list.map(l=>[l]),ref:a=>a[a.length-1]}
  }},
  {min:1,make(g){
    const [fn,v]=g.pick([['kokku','sõidud'],['kogusumma','arved'],['minutidKokku','minutid']]),n=()=>g.int(1,20)
    return {title:'Viimane jääb arvest välja',story:intro(g)+'funktsioon peab liitma kõik arvud kokku.',fn,
      code:`function ${fn}(${v}) {\n  let summa = 0\n  for (let i = 0; ___; i++)\n    summa += ${v}[i]\n  return summa\n}`,
      right:`i < ${v}.length`,wrongs:[`i <= ${v}.length`,`i < ${v}.length - 1`,`i > ${v}.length`],cases:[[[n(),n(),n()]],[[n()]],[[]]],ref:a=>a.reduce((x,y)=>x+y,0)}
  }},
  {min:1,make(g){
    const p=g.pick([10,20,25,50]),hinds=g.some([20,40,60,80,120,160,200],3)
    return {title:'Kampaaniahind on vale',story:intro(g)+`kampaanias on kõik ${p}% odavam.`,fn:'soodushind',code:'function soodushind(hind) {\n  return ___\n}',
      right:`hind - hind * ${p} / 100`,wrongs:[`hind * ${p} / 100`,`hind - ${p}`,`hind + hind * ${p} / 100`],cases:hinds.map(h=>[h]),ref:h=>h-h*p/100}
  }},
  {min:1,make(g){
    const n=g.int(3,9)
    return {title:'Pikkade sõitude arv on vale',story:intro(g)+`aruanne peab lugema sõidud, mis olid pikemad kui ${n} km.`,fn:'pikad',
      code:'function pikad(sõidud) {\n  return sõidud.filter(km => ___).length\n}',right:`km > ${n}`,wrongs:[`km >= ${n}`,`km < ${n}`,`km === ${n}`],
      cases:[[g.shuffle([n-2,n,n+3,n+5])],[[n+1]],[[n,n-1]]],ref:a=>a.filter(k=>k>n).length}
  }},
  {min:1,make(g){
    const a=g.shuffle([g.int(1,5),g.int(10,20),g.int(6,9)])
    return {title:'Suurim tulemus on vale',story:intro(g)+'funktsioon peab leidma suurima arvu.',fn:'suurim',
      code:'function suurim(arvud) {\n  let parim = arvud[0]\n  for (const x of arvud)\n    if (___) parim = x\n  return parim\n}',
      right:'x > parim',wrongs:['x < parim','x === parim','parim > 0'],cases:[[a],[[g.int(7,9),g.int(1,5)]]],ref:l=>Math.max(...l)}
  }},
  {min:2,make(g){
    const m=g.int(3,9),d=g.int(1,2),e=g.int(1,2)
    return {title:'Keskmine on vale',story:intro(g)+'funktsioon peab arvutama arvude keskmise.',fn:'keskmine',
      code:'function keskmine(arvud) {\n  let summa = 0\n  for (const a of arvud) summa += a\n  return summa / ___\n}',right:'arvud.length',wrongs:['arvud.length - 1','summa','2'],
      cases:[[[m-d,m,m+d]],[[m-e,m-e,m+e,m+e]]],ref:l=>l.reduce((x,y)=>x+y,0)/l.length}
  }},
  {min:2,make(g){
    const [a,b]=g.some(names,2)
    return {title:'Sama nimi ei klapi',story:intro(g)+'nimesid tuleb võrrelda nii, et tühikud ümber ja suured tähed ei loe.',fn:'sama',
      code:'function sama(a, b) {\n  return ___\n}',right:'a.trim().toLowerCase() === b.trim().toLowerCase()',wrongs:['a === b','a.toLowerCase() === b.toLowerCase()','a.trim() === b.trim()'],
      cases:[[' '+a,a.toLowerCase()],[b.toUpperCase(),b.toLowerCase()+' '],[a,a+'a']],ref:(x,y)=>x.trim().toLowerCase()===y.trim().toLowerCase()}
  }},
  {min:2,make(g){
    const c=[g.int(1001,9999)/1000,g.int(1,9)+.5,g.int(10001,99999)/1000]
    return {title:'Summa ümardamine',story:intro(g)+'summa tuleb ümardada sendini (kaks kohta pärast koma) ja see peab jääma arvuks.',fn:'sendini',
      code:'function sendini(summa) {\n  return ___\n}',right:'Math.round(summa * 100) / 100',wrongs:['Math.floor(summa * 100) / 100','summa.toFixed(2)','Math.round(summa)'],
      cases:c.map(x=>[x]),ref:x=>Math.round(x*100)/100}
  }},
  {min:3,make(g){
    const ids=[1,2,3],who=g.some(names,3),prelude=`async function laeKlient(id) {\n  return {id, nimi: [${who.map(lit).join(', ')}][id - 1]}\n}\n`
    return {title:'Kliendi nimi on undefined',story:intro(g)+'abifunktsioon laeKlient(id) on async-funktsioon (tagastab Promise\'i kliendiga). Testid ootavad tulemuse ära.',fn:'nimi',prelude,
      code:'async function nimi(id) {\n  const klient = ___\n  return klient.nimi\n}',right:'await laeKlient(id)',wrongs:['laeKlient(id)','await laeKlient','laeKlient'],
      cases:g.some(ids,2).map(i=>[i]),ref:i=>who[i-1]}
  }},
]

// bug: correct lines, a reference, test calls and the bugs that may be put in (line, text, why).
const bugs=[
  {min:1,make(g){
    const fn=g.pick(['kokku','arveSumma']),rides=()=>Array.from({length:g.int(2,3)},()=>({hind:g.int(2,9),minutid:g.int(3,30)}))
    return {spec:'Funktsioon peab liitma kokku kõigi sõitude hinnad.',fn,cases:[[rides()],[rides()]],ref:l=>l.reduce((s,r)=>s+r.hind,0),
      lines:[`function ${fn}(sõidud) {`,'  let summa = 0','  for (let i = 0; i < sõidud.length; i++) {','    summa += sõidud[i].hind','  }','  return summa','}'],
      bugs:[[2,'  for (let i = 0; i <= sõidud.length; i++) {','tsükkel teeb ühe sammu liiga palju (off-by-one)'],[2,'  for (let i = 1; i < sõidud.length; i++) {','esimene sõit jääb vahele (off-by-one)'],
        [3,'    summa += sõidud[i].minutid','vale muutuja: liidetakse minutid, mitte hind']]}
  }},
  {min:1,make(g){
    const p=g.pick([15,20,25,30])
    return {spec:`Alla ${p}% aku vajab laadimist ('laadi'), üle 95% on 'täis', muidu 'korras'.`,fn:'olek',
      cases:g.shuffle([[{tase:p-3.2}],[{tase:p}],[{tase:60}],[{tase:98.4}]]),ref:a=>{const t=Math.round(a.tase);return t<p?'laadi':t>95?'täis':'korras'},
      lines:['function olek(aku) {','  const tase = Math.round(aku.tase)',`  if (tase < ${p}) return 'laadi'`,"  if (tase > 95) return 'täis'","  return 'korras'",'}'],
      bugs:[[2,`  if (tase > ${p}) return 'laadi'`,'vale võrdlusmärk'],[3,"  if (tase < 95) return 'täis'",'vale võrdlusmärk'],
        [2,`  if (tase <= ${p}) return 'laadi'`,'piirväärtus läheb valele poole (off-by-one)'],[1,'  const tase = Math.round(aku.laeng)','vale muutuja: aku.laeng, mitte aku.tase']]}
  }},
  {min:1,make(g){
    const hind=g.pick([20,40,60,80]),k=g.int(2,5),s=g.pick([10,20,25,50]),hind2=g.pick([20,40,60,80].filter(x=>x!==hind)),k2=g.int(2,5)
    return {spec:'Arve summa on hind korda kogus, millest lahutatakse soodus protsentides.',fn:'arve',cases:[[hind,k,s],[hind2,k2,g.pick([10,20,25,50])]],
      ref:(h,q,d)=>h*q-h*q*d/100,lines:['function arve(hind, kogus, soodus) {','  const summa = hind * kogus','  const alla = summa * soodus / 100','  return summa - alla','}'],
      bugs:[[1,'  const summa = hind * hind','vale muutuja: hind koguse asemel'],[2,'  const alla = hind * soodus / 100','vale muutuja: hind summa asemel'],[3,'  return summa + alla','soodus liidetakse, mitte ei lahutata']]}
  }},
  {min:1,make(g){
    const a=g.int(1,10),b=a+g.int(2,4),c=g.int(1,25)
    return {spec:'Funktsioon peab andma kõik päevad algusest lõpuni, mõlemad kaasa arvatud.',fn:'päevad',cases:[[a,b],[c,c]],
      ref:(x,y)=>{const l=[];for(let p=x;p<=y;p++)l.push(p);return l.join(',')},
      lines:['function päevad(algus, lõpp) {','  const list = []','  for (let p = algus; p <= lõpp; p++) list.push(p)',"  return list.join(',')",'}'],
      bugs:[[2,'  for (let p = algus; p < lõpp; p++) list.push(p)','viimane päev jääb välja (off-by-one)'],[2,'  for (let p = algus + 1; p <= lõpp; p++) list.push(p)','esimene päev jääb välja (off-by-one)'],
        [2,'  for (let p = algus; p <= lõpp; p++) list.push(algus)','vale muutuja: algus, mitte p']]}
  }},
  {min:2,make(g){
    const vals=()=>g.shuffle([g.int(2,9),g.int(10,49),g.int(50,99),g.int(100,400)])
    return {spec:'Funktsioon peab andma n parimat (suurimat) tulemust, suurim ees.',fn:'parimad',cases:[[vals(),2],[vals(),g.int(1,3)]],
      ref:(l,n)=>n<=0?[]:[...l].sort((a,b)=>b-a).slice(0,n),
      lines:['function parimad(tulemused, n) {','  if (n <= 0) return []','  const järjest = [...tulemused].sort((a, b) => b - a)','  return järjest.slice(0, n)','}'],
      bugs:[[3,'  return järjest.slice(0, n - 1)','üks tulemus jääb puudu (off-by-one)'],[2,'  const järjest = [...tulemused].sort((a, b) => a - b)','vale võrdlus: väiksemad tulevad ette'],
        [2,'  const järjest = [...tulemused].sort()','sort() võrdleb tekstina, mitte arvudena']]}
  }},
  {min:2,make(g){
    const [a,b]=g.some(names,2),[c]=g.some(cities,1)
    return {spec:"Silt on nimi ilma tühikuteta ja sulgudes linn; kui aadressi pole, siis 'teadmata'.",fn:'silt',cases:[[{nimi:' '+a+' ',aadress:{linn:c}}],[{nimi:b,aadress:null}]],
      ref:k=>k.nimi.trim()+' ('+(k.aadress?.linn??'teadmata')+')',
      lines:['function silt(klient) {','  const nimi = klient.nimi.trim()',"  const linn = klient.aadress?.linn ?? 'teadmata'","  return nimi + ' (' + linn + ')'",'}'],
      bugs:[[2,"  const linn = klient.aadress.linn ?? 'teadmata'",'puudub null-kontroll: aadress võib olla null'],[3,"  return nimi + ' (' + nimi + ')'",'vale muutuja: nimi linna asemel']]}
  }},
  {min:2,make(g){
    const z=String(g.int(10000,99999))
    return {spec:"Funktsioon peab andma tellimuse postiindeksi; kui tellimust või aadressi pole, siis tühja teksti.",fn:'postiindeks',
      cases:g.shuffle([[{aadress:{indeks:z}}],[null],[{aadress:null}]]),ref:t=>t?(t.aadress||{}).indeks||'':'',
      lines:['function postiindeks(tellimus) {',"  if (!tellimus) return ''",'  const aadress = tellimus.aadress || {}',"  return aadress.indeks || ''",'}'],
      bugs:[[1,"  if (tellimus) return ''",'kontroll on tagurpidi'],[2,'  const aadress = tellimus.aadress','puudub null-kontroll: aadress võib puududa'],[3,"  return tellimus.indeks || ''",'vale muutuja: tellimus, mitte aadress']]}
  }},
  {min:2,make(g){
    const who=g.some(names,4).map((nimi,i)=>({id:i+1,nimi,aktiivne:i===0||g.chance(.5)}));who[g.int(1,3)].aktiivne=false
    return {spec:'Funktsioon peab andma aktiivsete kasutajate nimed.',fn:'aktiivsed',cases:[[who]],ref:l=>l.filter(k=>k.aktiivne===true).map(k=>k.nimi),
      lines:['function aktiivsed(kasutajad) {','  return kasutajad','    .filter(k => k.aktiivne === true)','    .map(k => k.nimi)','}'],
      bugs:[[2,'    .filter(k => k.aktiivne !== true)','vale võrdlus: valitakse mitteaktiivsed'],[3,'    .map(k => k.id)','vale väli: id, mitte nimi'],[2,'    .filter(k => k.aktiivne = true)','omistamine (=) võrdluse asemel']]}
  }},
  {min:2,make(g){
    const start=g.int(10,90),tx=Array.from({length:g.int(2,3)},()=>g.int(-20,40))
    return {spec:'Abifunktsioonid laeKonto ja laeTehingud on async-funktsioonid. Saldo on konto algsumma pluss kõik tehingud.',fn:'saldo',cases:[[g.int(1,99)]],ref:()=>start+tx.reduce((s,t)=>s+t,0),
      prelude:`async function laeKonto(id) { return {algus: ${start}} }\nasync function laeTehingud(id) { return [${tx.map(t=>'{summa: '+t+'}').join(', ')}] }\n`,
      lines:['async function saldo(id) {','  const konto = await laeKonto(id)','  const tehingud = await laeTehingud(id)','  const kokku = tehingud.reduce((s, t) => s + t.summa, 0)','  return konto.algus + kokku','}'],
      bugs:[[1,'  const konto = laeKonto(id)','puudub await: konto on Promise'],[2,'  const tehingud = laeTehingud(id)','puudub await: tehingud on Promise'],[4,'  return konto.algus + tehingud','vale muutuja: tehingud, mitte kokku']]}
  }},
]

// output: the snippet and wrong outputs people often expect; the right one is what it really prints.
const outputs=[
  {min:0,make(g){const a=g.int(2,9),b=g.int(2,9),c=g.int(2,4)
    return {code:`let x = ${a}\nx += ${b}\nx *= ${c}\nconsole.log(x)`,wrongs:[a+b*c,a*c+b,a+b+c,(a+b)*c+1].map(String)}}},
  {min:0,make(g){const a=g.int(1,9),b=g.int(1,9)
    return g.chance(.5)?{code:`console.log(${a} + ${b} + 'px')`,wrongs:[`${a}${b}px`,`${a+b}`,'NaN',`${a} + ${b}px`]}
      :{code:`console.log('€' + ${a} + ${b})`,wrongs:[`€${a+b}`,`${a+b}€`,'NaN',`€${a} + ${b}`]}}},
  {min:0,make(g){const n=g.int(3,7),op=g.pick(['<','<=']),sum=k=>k*(k+1)/2
    return {code:`let s = 0\nfor (let i = 1; i ${op} ${n}; i++) s += i\nconsole.log(s)`,wrongs:[sum(n-1),sum(n),sum(n+1),n,sum(n)-1].map(String)}}},
  {min:1,make(g){const l=Array.from({length:6},()=>g.int(1,9)),k=g.int(2,5)
    return {code:`const arvud = [${l.join(', ')}]\nconst tulemus = arvud.filter(x => x % 2 === 0).map(x => x * ${k})\nconsole.log(tulemus.join(' '))`,
      wrongs:[l.filter(x=>x%2).map(x=>x*k).join(' '),l.filter(x=>!(x%2)).join(' '),l.map(x=>x*k).join(' '),String(l.filter(x=>!(x%2)).length)]}}},
  {min:1,make(g){const n=g.int(1,99)
    return {code:`const a = ${n}\nconsole.log(a == '${n}', a === '${n}')`,wrongs:['true true','false false','false true']}}},
  {min:1,make(g){const w=g.pick(words),a=g.int(1,2),b=a+g.int(2,4)
    return {code:`const s = '${w}'\nconsole.log(s.slice(${a}, ${b}).toUpperCase())`,
      wrongs:[w.slice(a,b+1),w.slice(a-1,b),w.slice(a+1,b+1),w.slice(a-1,b+1)].map(x=>x.toUpperCase()).concat(w.slice(a,b))}}},
  {min:2,make(g){const a=g.int(1,9)
    return {code:`let n = ${a}\nconst f = () => n++\nf()\nf()\nconsole.log(n, f())`,wrongs:[`${a+2} ${a+3}`,`${a+1} ${a+2}`,`${a} ${a+1}`,`${a+3} ${a+2}`]}}},
  {min:2,make(g){const a=g.int(1,9)
    return {code:`console.log(Math.floor(-${a}.5), Math.round(-${a}.5))`,wrongs:[`-${a} -${a}`,`-${a+1} -${a+1}`,`-${a} -${a+1}`]}}},
  {min:2,make(g){const w=g.pick(words),r=[...w].reverse().join('')
    return {code:`let s = ''\nfor (const c of '${w}') s = c + s\nconsole.log(s)`,wrongs:[w,r.slice(1),r.slice(0,-1),w.slice(1)]}}},
  {min:3,make(g){const l=g.shuffle([g.int(2,9),g.int(10,99),g.int(100,999),g.int(10,99)])
    return {code:`const a = [${l.join(', ')}]\nconsole.log(a.sort().join(' '))`,wrongs:[[...l].sort((x,y)=>x-y).join(' '),[...l].sort((x,y)=>y-x).join(' '),l.join(' ')]}}},
  {min:3,make(g){const x=g.int(1,9),y=g.int(1,9),z=g.int(1,9)
    return {code:`const a = [${x}, ${y}]\nconst b = a\nb.push(${z})\nconsole.log(a.length, b.length)`,wrongs:['2 3','2 2','3 2']}}},
  {min:3,make(g){const n=g.int(3,6),v=g.pick(['var','let'])
    return {code:`const f = []\nfor (${v} i = 0; i < ${n}; i++) f.push(() => i)\nconsole.log(f[0](), f[${n-1}]())`,wrongs:[`0 ${n-1}`,`${n} ${n}`,`${n-1} ${n-1}`,`0 ${n}`]}}},
  {min:3,make(g){const items=g.some([['null','object','null'],['[]','object','array'],['NaN','number','NaN'],["'5'",'string','number'],['(() => 1)','function','object']],3)
    const as=k=>items.map((it,i)=>k(i)?it[2]:it[1]).join(' ')
    return {code:`console.log(typeof ${items[0][0]}, typeof ${items[1][0]}, typeof ${items[2][0]})`,wrongs:[as(()=>true),as(i=>i===0),as(i=>i===1),as(i=>i===2)]}}},
]

// regex: the right pattern, wrong ones, and samples that must and must not match (made from the seed).
const digits=(g,n)=>Array.from({length:n},()=>g.int(0,9)).join('')
const caps=(g,n)=>Array.from({length:n},()=>'ABCDEFGHKLMNPRST'[g.int(0,15)]).join('')
const regexes=[
  {min:0,make(g){return {what:'Auto numbrimärk: kolm numbrit, tühik, kolm suurt tähte.',right:'^\\d{3} [A-Z]{3}$',
    wrongs:['^\\d{3}[A-Z]{3}$','\\d{3} [A-Z]{3}','^\\d+ [A-Z]+$','^[A-Z]{3} \\d{3}$'],
    pos:[digits(g,3)+' '+caps(g,3),digits(g,3)+' '+caps(g,3)],neg:[digits(g,2)+' '+caps(g,3),digits(g,4)+' '+caps(g,4),digits(g,3)+' '+caps(g,3).toLowerCase(),caps(g,3)+' '+digits(g,3)]}}},
  {min:0,make(g){return {what:'Postiindeks: täpselt viis numbrit.',right:'^\\d{5}$',wrongs:['^\\d{4,5}$','\\d{5}','^\\d+$','^[0-9O]{5}$'],
    pos:[digits(g,5),digits(g,5)],neg:[digits(g,4),digits(g,6),digits(g,2)+'O'+digits(g,2),'EE'+digits(g,5)]}}},
  {min:1,make(g){return {what:'Mobiilinumber: algab 5-ga, kokku 7 või 8 numbrit.',right:'^5\\d{6,7}$',wrongs:['^5\\d{7}$','^\\d{7,8}$','5\\d{6,7}','^5\\d*$'],
    pos:['5'+digits(g,6),'5'+digits(g,7)],neg:[String(g.int(1,4))+digits(g,7),'+372 5'+digits(g,6),'5'+digits(g,3),'5'+digits(g,8)]}}},
  {min:1,make(g){const d=()=>`${g.int(2020,2029)}-${String(g.int(1,12)).padStart(2,'0')}-${String(g.int(10,28))}`
    return {what:'Kuupäev kujul AAAA-KK-PP.',right:'^\\d{4}-\\d{2}-\\d{2}$',wrongs:['^\\d{4}-\\d{1,2}-\\d{1,2}$','^\\d+-\\d+-\\d+$','\\d{4}-\\d{2}-\\d{2}','^\\d{2}.\\d{2}.\\d{4}$'],
      pos:[d(),d()],neg:[`${g.int(10,28)}.${String(g.int(10,12))}.${g.int(2020,2029)}`,`${g.int(2020,2029)}-${g.int(1,9)}-${g.int(1,9)}`,`${g.int(2020,2029)}/${g.int(10,12)}/${g.int(10,28)}`,'x'+d()]}}},
  {min:2,make(g){const hex=()=>'#'+Array.from({length:6},()=>'0123456789abcdef'[g.int(0,15)]).join('')
    return {what:'Värv kujul #rrggbb, väiketähtedega.',right:'^#[0-9a-f]{6}$',wrongs:['^#[0-9a-z]{6}$','^#?[0-9a-f]{6}$','^#[0-9a-f]{3,6}$','#[0-9a-f]{6}'],
      pos:[hex(),hex()],neg:[hex().slice(0,6),hex().slice(1),'#'+caps(g,1).toLowerCase().replace(/[a-f]/,'g')+'g'+digits(g,4),hex()+String(g.int(0,9)),'#xyz'+digits(g,3)]}}},
  {min:2,make(g){const t=()=>String(g.int(0,23)).padStart(2,'0')+':'+String(g.int(0,59)).padStart(2,'0')
    return {what:'Kellaaeg 24 tunni kujul HH:MM (00:00 kuni 23:59).',right:'^([01]\\d|2[0-3]):[0-5]\\d$',wrongs:['^\\d{2}:\\d{2}$','^([01]\\d|2[0-3]):\\d{2}$','^\\d{1,2}:[0-5]\\d$','([01]\\d|2[0-3]):[0-5]\\d'],
      pos:[t(),t(),'23:59'],neg:['24:00',`${g.int(1,9)}:${g.int(10,59)}`,`${String(g.int(10,19))}:${g.int(60,99)}`,`1${t()}`]}}},
  {min:3,make(g){const u=()=>g.pick(names).toLowerCase().normalize('NFD').replace(/[^a-z]/g,''),host=g.pick(['kilukarp','tõukur','pilvemets','kohvikoll']).normalize('NFD').replace(/[^a-z]/g,'')
    return {what:`Töömeil kujul nimi@firma.ee (nimes tähed, numbrid, _ ja punkt).`,right:'^[\\w.]+@[\\w-]+\\.ee$',wrongs:['^.+@.+\\.ee$','^[\\w.]*@[\\w-]+\\.ee$','^[\\w.]+@[\\w-]+\\.\\w+$','[\\w.]+@[\\w-]+\\.ee'],
      pos:[u()+'.'+u()+'@'+host+'.ee',u()+g.int(1,99)+'@'+host+'.ee'],neg:['@'+host+'.ee',u()+'@'+host+'.com',u()+'@@'+host+'.ee',u()+'@'+host+'.eesti']}}},
]

// sql: the tables, the query with ___ and its options. kliendid(id, nimi, linn, vanus), tellimused(id, klient_id, summa).
function shop(g){
  const who=g.some(names,g.int(5,6)),towns=g.some(cities,3)
  const kliendid=who.map((nimi,i)=>({id:i+1,nimi,linn:towns[i<3?i:g.int(0,2)],vanus:g.int(19,68)}))
  const buyers=g.some(kliendid,kliendid.length-1) // one client never ordered, so JOIN and LEFT JOIN differ
  const tellimused=Array.from({length:g.int(5,7)},(_,i)=>({id:i+1,klient_id:g.pick(buyers).id,summa:g.int(3,90)}))
  return {kliendid,tellimused,towns}
}
const sqls=[
  {min:1,make(g,s){const [x,y]=s.towns,n=g.int(30,50)
    return {what:`Leia kõik kliendid, kes elavad linnas ${x}.`,query:'SELECT nimi FROM kliendid\n___\nORDER BY nimi',
      right:`WHERE linn = '${x}'`,wrongs:[`WHERE linn <> '${x}'`,`WHERE linn = '${y}'`,`WHERE vanus > ${n}`,`WHERE nimi = '${x}'`]}}},
  {min:2,make(g,s){const [x]=s.towns,n=g.pick(s.kliendid).vanus
    return {what:`Leia kliendid linnast ${x}, kes on vähemalt ${n}-aastased.`,query:'SELECT nimi, vanus FROM kliendid\n___\nORDER BY nimi',
      right:`WHERE linn = '${x}' AND vanus >= ${n}`,wrongs:[`WHERE linn = '${x}' OR vanus >= ${n}`,`WHERE linn = '${x}' AND vanus > ${n}`,`WHERE vanus >= ${n}`,`WHERE linn = '${x}'`]}}},
  {min:2,make(){return {what:'Iga tellimuse summa koos kliendi nimega.',query:'SELECT t.id, k.nimi, t.summa\nFROM tellimused t\n___\nORDER BY t.id',
    right:'JOIN kliendid k ON k.id = t.klient_id',wrongs:['JOIN kliendid k ON k.id = t.id','CROSS JOIN kliendid k','JOIN kliendid k ON k.id <> t.klient_id']}}},
  {min:2,make(){return {what:'Mitu klienti on igas linnas?',query:'SELECT linn, COUNT(*) AS n FROM kliendid\n___\nORDER BY linn',
    right:'GROUP BY linn',wrongs:['GROUP BY nimi','GROUP BY vanus','WHERE linn IS NOT NULL']}}},
  {min:3,make(){return {what:'Kõik kliendid ja nende tellimuste arv, ka need, kes pole midagi tellinud.',query:'SELECT k.nimi, COUNT(t.id) AS n\nFROM kliendid k\n___\nGROUP BY k.id\nORDER BY k.nimi',
    right:'LEFT JOIN tellimused t ON t.klient_id = k.id',wrongs:['JOIN tellimused t ON t.klient_id = k.id','LEFT JOIN tellimused t ON t.id = k.id','CROSS JOIN tellimused t']}}},
  {min:3,make(){return {what:'Linnad, kus on vähemalt kaks klienti.',query:'SELECT linn, COUNT(*) AS n FROM kliendid\n___\nORDER BY linn',
    right:'GROUP BY linn HAVING COUNT(*) >= 2',wrongs:['GROUP BY linn HAVING COUNT(*) > 2','GROUP BY linn','WHERE COUNT(*) >= 2 GROUP BY linn']}}},
  {min:3,make(){return {what:'Iga kliendi tellimuste summa kokku (ainult need, kes on tellinud).',query:'SELECT k.nimi, SUM(t.summa) AS kokku\nFROM kliendid k\nJOIN tellimused t ON t.klient_id = k.id\n___\nORDER BY k.nimi',
    right:'GROUP BY k.id',wrongs:['GROUP BY t.id','GROUP BY k.linn','WHERE t.summa > 0']}}},
]
const table=(name,rows)=>{
  if(!rows.length)return (name?name+'\n':'')+'(tühi)'
  const cols=Object.keys(rows[0]),cell=v=>v===null?'NULL':String(v)
  const w=cols.map(c=>Math.max(c.length,...rows.map(r=>cell(r[c]).length)))
  const line=vals=>vals.map((v,i)=>v.padEnd(w[i])).join(' | ').trimEnd()
  return (name?name+'\n':'')+[line(cols),...rows.map(r=>line(cols.map(c=>cell(r[c]))))].join('\n')
}

// log: facts a nightly job's log can show, each with its lines and its conclusion; absent facts give false ones.
const modules=['Arve 62','Sõidulogi','Laadimiskaart','Rendiportaal','Tõukude Telemeetria']
const facts=[
  {key:'twice',claim:'Osa kliente sai sama arve kaks korda',lines:(g,n)=>[['02:05','ühendus katkes, töö algas otsast'],['02:06',`loetud ${n} sõitu`],['02:07',`saadetud ${n} arvet`]]},
  {key:'skip',claim:k=>`${k} klienti jäi arveta, sest e-post puudub`,lines:(g,n,k)=>[['02:02',`${k} kirjet jäeti vahele: e-post puudub`]]},
  {key:'timeout',claim:'Andmebaasi päring aegus',lines:g=>[['02:03',`päring aktiivsed_kliendid kestis ${g.int(31,59)} s · katkestatud (piir 30 s)`]]},
  {key:'retry',claim:'Makseteenus oli korra maas, aga uus katse õnnestus',lines:()=>[['02:04','makseteenus vastas 503 · proovin uuesti (1/3)'],['02:04','makseteenus vastas 200']]},
  {key:'disk',claim:'Ketas sai täis ja PDF-id jäid salvestamata',lines:g=>[['02:08',`hoiatus: kettal vaba ${g.int(1,20)} MB`],['02:08','PDF-i salvestamine ebaõnnestus: ENOSPC']]},
  {key:'auth',claim:'E-posti teenuse võti on aegunud',lines:()=>[['02:09','e-posti teenus vastas 401 · API võti aegunud']]},
  {key:'oom',claim:'Aruande koostajal sai mälu otsa',lines:g=>[['02:10',`aruanne: mälu ${g.int(96,99)}% · aruandeprotsess taaskäivitati (OOM)`]]},
  {key:'slow',claim:'Üks päring oli tavalisest üle saja korra aeglasem',lines:g=>{const t=g.int(20,60);return [['02:03',`aeglane päring: ${t*g.int(120,200)} ms (tavaliselt ${t} ms)`]]}},
  {key:'date',claim:'Moodul luges eelmise päeva sõite',lines:()=>[]},
]
// Claims nothing in any log supports.
const never=['Arvetel olid valed summad','Server oli vales ajavööndis','Klientide nimed olid valesti kirjutatud','Arveid saadeti tavalisest rohkem']
export const logFacts=facts.map(f=>f.key)
function makeLog(g,L){
  const want=[4,5,5,6][L],n=g.int(80,240),k=g.int(2,9),day=g.int(2,27),mod=g.pick(modules),client=g.pick(clients)
  const on=new Set(g.some(facts,g.int(1,want>=6?3:2)).map(f=>f.key))
  const sent=on.has('skip')?n-k:n
  const lines=[['02:00',`öine töö ${mod} · ${client} · 2026-12-${String(day).padStart(2,'0')}`],
    ['02:01',`loen sõite kuupäevaga 2026-12-${String(on.has('date')?day-1:day).padStart(2,'0')}`],['02:01',`loetud ${n} sõitu`]]
  for(const f of facts)if(on.has(f.key)&&f.key!=='twice')lines.push(...f.lines(g,n,k))
  lines.push(['02:04',`saadetud ${sent} arvet`])
  if(on.has('twice'))lines.push(...facts[0].lines(g,n).slice(0,2),['02:07',`saadetud ${sent} arvet`])
  lines.push(['02:11','töö lõppes'])
  lines.sort((a,b)=>a[0]<b[0]?-1:a[0]>b[0]?1:0)
  const text=f=>typeof f.claim==='function'?f.claim(k):f.claim
  const claims=[...facts.filter(f=>on.has(f.key)).map(f=>[text(f),true]),
    ...g.some([...facts.filter(f=>!on.has(f.key)).map(f=>[text(f),false]),...never.map(c=>[c,false])],want-on.size)]
  return {title:`${mod}: öise töö analüüs`,story:`${client} küsib, mis öösel juhtus. Loe ${mod} logi ja märgi kõik järeldused, mis sellest välja tulevad.`,
    log:lines.map(([t,m])=>t+'  '+m).join('\n'),findings:g.shuffle(claims),on:[...on]}
}

const kinds={
  fix(d,g,L){
    const n=L?4:3,cases=d.cases,calls=cases.map(a=>call(d.fn,a)),want=cases.map(a=>lit(d.ref(...structuredClone(a))))
    const out=line=>run((d.prelude||'')+d.code.replace('___',()=>line),calls)
    const right=out(d.right)
    if(right.join()!==want.join())return null
    const wrong=d.wrongs.filter((w,i,a)=>a.indexOf(w)===i&&w!==d.right).map(w=>[w,out(w)]).filter(([,o])=>o.some((v,i)=>v!==want[i]))
    if(wrong.length<n-1)return null
    const options=g.shuffle([[d.right,right],...g.some(wrong,n-1)])
    return {kind:'fix',title:d.title,story:d.story,legend:'Vali õige rida',code:d.code,
      data:(d.prelude?'Abifunktsioonid:\n'+d.prelude+'\n':'')+'Testid:\n'+calls.map((c,i)=>c+' → '+want[i]).join('\n'),options:options.map(o=>o[0]),mono:true,answer:options.findIndex(o=>o[0]===d.right),
      results:options.map(([,o])=>calls.map((c,i)=>({ok:o[i]===want[i],text:c+' → '+said(o[i])+(o[i]===want[i]?'':' · peaks olema '+want[i])})))}
  },
  bug(d,g,L){
    const allowed=d.bugs,pick=g.pick(allowed),[at,text,why]=pick
    const code=l=>(d.prelude||'')+l.join('\n'),calls=d.cases.map(a=>call(d.fn,a)),want=d.cases.map(a=>lit(d.ref(...structuredClone(a))))
    const good=run(code(d.lines),calls),bad=d.lines.map((l,i)=>i===at?text:l),got=run(code(bad),calls)
    if(good.join()!==want.join())return null
    const fail=got.findIndex((v,i)=>v!==want[i])
    if(fail<0)return null
    const lines=bad.map((l,i)=>[i,l]).filter(([,l])=>l.trim().length>2)
    const others=g.some(lines.filter(([i])=>i!==at),Math.min(L>=2?4:3,lines.length)-1)
    const options=[[at,text],...others].sort((a,b)=>a[0]-b[0])
    const answer=options.findIndex(o=>o[0]===at)
    return {kind:'bug',title:'Leia viga',story:lead(g,d.spec)+'\nTest: '+calls[fail]+' peaks andma '+want[fail]+', aga annab '+said(got[fail])+'.',legend:'Millisel real on viga?',
      data:d.prelude?'Abifunktsioonid:\n'+d.prelude:undefined,right:d.lines.join('\n'),
      code:bad.map((l,i)=>String(i+1).padStart(2)+'  '+l).join('\n'),options:options.map(([i,l])=>'Rida '+(i+1)+': '+l.trim()),mono:true,answer,
      results:options.map(([i])=>i===at?[{ok:true,text:'Õige: real '+(at+1)+' '+why}]:[{ok:false,text:'Rida '+(i+1)+' on korras'},{ok:false,text:'Viga oli real '+(at+1)+': '+why}])}
  },
  output(d,g,L){
    const n=L?4:3,truth=printed(d.code)
    const wrong=d.wrongs.map(String).filter((w,i,a)=>w&&a.indexOf(w)===i&&w!==truth)
    if(!truth||wrong.length<n-1)return null
    const options=g.shuffle([truth,...g.some(wrong,n-1)])
    return {kind:'output',title:'Mida see kood prindib?',story:intro(g)+'enne koodi ülevaatust tahab kolleeg teada, mida see jupp konsooli prindib.',legend:'Mida kood prindib?',
      code:d.code,options,mono:true,answer:options.indexOf(truth),results:options.map(o=>[{ok:o===truth,text:'Kood prindib: '+truth}])}
  },
  regex(d,g,L){
    const n=L?4:3,test=src=>{const re=new RegExp(src);return [...d.pos.map(s=>re.test(s)),...d.neg.map(s=>!re.test(s))]}
    if(!test(d.right).every(Boolean))return null
    if(new Set([...d.pos,...d.neg]).size!==d.pos.length+d.neg.length)return null
    const wrong=d.wrongs.filter(w=>!test(w).every(Boolean))
    if(wrong.length<n-1)return null
    const options=g.shuffle([d.right,...g.some(wrong,n-1)]),samples=[...d.pos.map(s=>[s,true]),...d.neg.map(s=>[s,false])]
    return {kind:'regex',title:'Regulaaravaldis',story:`${g.pick(clients)} tahab sisestust kontrollida. ${d.what}`,legend:'Milline muster sobib?',
      data:'Peab sobima:\n'+d.pos.map(s=>'  '+s).join('\n')+'\nEi tohi sobida:\n'+d.neg.map(s=>'  '+s).join('\n'),
      options:options.map(o=>'/'+o+'/'),mono:true,answer:options.indexOf(d.right),
      results:options.map(o=>{const r=test(o),bad=samples.filter((_,i)=>!r[i])
        return bad.length?bad.map(([s,m])=>({ok:false,text:"'"+s+"' "+(m?'peaks sobima':'ei tohiks sobida')})):[{ok:true,text:'Kõik näited klapivad'}]})}
  },
  sql(d,g,L,s){
    const n=L>=2?4:3,db=new DatabaseSync(':memory:')
    try{
      db.exec('CREATE TABLE kliendid(id INTEGER PRIMARY KEY, nimi TEXT, linn TEXT, vanus INTEGER); CREATE TABLE tellimused(id INTEGER PRIMARY KEY, klient_id INTEGER, summa INTEGER)')
      const k=db.prepare('INSERT INTO kliendid VALUES (?,?,?,?)'),t=db.prepare('INSERT INTO tellimused VALUES (?,?,?)')
      for(const r of s.kliendid)k.run(r.id,r.nimi,r.linn,r.vanus)
      for(const r of s.tellimused)t.run(r.id,r.klient_id,r.summa)
      const ask=o=>{try{return {rows:db.prepare(d.query.replace('___',()=>o)).all().map(r=>({...r}))}}catch(e){return {error:String(e.message).slice(0,80)}}}
      const key=r=>r.error?'!':JSON.stringify(r.rows.map(x=>JSON.stringify(Object.values(x))).sort())
      const right=ask(d.right)
      if(right.error||!right.rows.length)return null
      const wrong=d.wrongs.map(w=>[w,ask(w)]).filter(([,r])=>key(r)!==key(right))
      if(wrong.length<n-1)return null
      const options=g.shuffle([[d.right,right],...g.some(wrong,n-1)])
      return {kind:'sql',title:'SQL-päring',story:`${g.pick(clients)} andmebaas. ${d.what}`,legend:'Mis tuleb ___ asemele?',code:d.query,
        shop:s,data:table('kliendid',s.kliendid)+'\n\n'+table('tellimused',s.tellimused)+'\n\nOodatud tulemus:\n'+table('',right.rows),
        options:options.map(o=>o[0]),mono:true,answer:options.findIndex(o=>o[0]===d.right),
        results:options.map(([,r])=>key(r)===key(right)?[{ok:true,text:'Tulemus klapib'}]:[{ok:false,text:r.error?'Päring annab vea: '+r.error:'Tulemus on teine:\n'+table('',r.rows)}])}
    }finally{db.close()}
  },
  log(d){
    const answer=d.findings.flatMap(([,ok],i)=>ok?[i]:[])
    if(!answer.length||answer.length===d.findings.length||new Set(d.findings.map(f=>f[0])).size!==d.findings.length)return null
    return {kind:'log',title:d.title,story:d.story,legend:'Mida logi näitab?',data:d.log,findings:d.findings.map(f=>f[0]),many:true,answer,on:d.on,
      results:null}
  },
}
const prefix={fix:'TÕUKS',bug:'VIGA',output:'KOOD',regex:'REGEX',sql:'SQL',log:'LOGI'}
const pool=[...fixes.map(t=>({...t,kind:'fix'})),...bugs.map(t=>({...t,kind:'bug'})),...outputs.map(t=>({...t,kind:'output'})),
  ...regexes.map(t=>({...t,kind:'regex'})),...sqls.map(t=>({...t,kind:'sql'})),{min:0,kind:'log',make:makeLog},{min:2,kind:'log',make:makeLog}]
export const templates=pool.length

// The ticket for a seed at a level (index into levels): mostly templates of this level or the one below, the rest easier.
export function generate(seed,level=0){
  const L=Math.max(0,Math.min(levels.length-1,level|0))
  for(let k=0;k<40;k++){
    const g=tools(rng((seed>>>0)+k*0x9E3779B9)),ok=pool.filter(t=>t.min<=L),near=ok.filter(t=>t.min>=L-1)
    const t=g.pick(g.chance(.7)?near:ok)
    let out=null
    try{const s=t.kind==='sql'?shop(g):null;out=kinds[t.kind](t.make(g,s||L),g,L,s)}catch{out=null}
    if(out)return {...out,story:cap(out.story),id:prefix[t.kind]+'-'+(100+(seed>>>0)%9900),level:L,pay:levels[L].pay}
  }
  return null
}
// Whether a choice is the right answer, and what the desk shows after it.
export function judge(t,choice){
  if(t.many){
    if(!Array.isArray(choice))return {ok:false,results:[{ok:false,text:'Märgi vähemalt üks järeldus'}]}
    const picked=new Set(choice),right=new Set(t.answer),ok=picked.size===right.size&&[...right].every(i=>picked.has(i))
    return {ok,results:t.findings.map((f,i)=>({ok:picked.has(i)===right.has(i),
      text:right.has(i)?(picked.has(i)?f:f+' · see järeldus jäi märkimata'):(picked.has(i)?f+' · logist seda ei näe':null)})).filter(r=>r.text)}
  }
  return {ok:choice===t.answer,results:t.results[choice]||[]}
}
// What the browser may see: no answer, no seed, no results.
export const view=t=>({id:t.id,kind:t.kind,title:t.title,story:t.story,legend:t.legend,code:t.code,data:t.data,options:t.options,findings:t.findings,
  many:!!t.many,mono:!!t.mono,pay:t.pay})
