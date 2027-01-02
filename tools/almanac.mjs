// B2457: writes docs/almanahh.md, what there is to do in the game and where its code is, for a person and for an AI that should not
// read the whole repository first. Everything comes from the game's own tables (public/almanac.js), the places from the rules, their
// settlement and county from server/areas.json.gz.
//
//   node tools/almanac.mjs           writes it
//   node tools/almanac.mjs --check   says whether it is up to date
//
// tests/almanac.test.mjs runs the check, so a new mission, job, room or phone page shows up here or the test says what to do.
import {readFileSync,writeFileSync,readdirSync,existsSync} from 'node:fs'
import '../tests/page-stub.mjs'
import {areas as parts,pages as named,work} from './almanac-work.mjs'
import {areasAt} from '../server/areas.mjs'

const {all,groups,keys,keyOf,said}=await import('../public/almanac.js')
const {things}=await import('../public/almanac-list.js')
const {missions}=await import('../public/missions.js')
const {local}=await import('../public/city.js')
const {labelsAt}=await import('../public/areas.js')
const {groups:phone}=await import('../public/phone-groups-rules.js')
const root=new URL('../',import.meta.url),read=f=>readFileSync(new URL(f,root),'utf8')
export const target=new URL('docs/almanahh.md',root)

// ---- Places in words: "Kärdla, Hiiu (-113657, 48790)".
const places=new Map()
const name=(x,z)=>{
  for(const r of [0,1,2,4,8,16])for(let k=0;k<(r?12:1);k++){ // on the water or a pier: the nearest shore
    const u=x+Math.sin(k*Math.PI/6)*r*250,v=z+Math.cos(k*Math.PI/6)*r*250,l=labelsAt(areasAt(Math.round(u/300),Math.round(v/300)),u,v)
    if(l[1])return (r>3?'mere ääres, lähim ':'')+l[1].replace(/ linn$/,'')+(l[0]&&l[1]!=='Tallinn'?', '+l[0].replace(' maakond','maa'):'')
  }
  return 'merel'
}
const where=q=>{const k=Math.round(q.x)+', '+Math.round(q.z);if(!places.has(k))places.set(k,name(q.x,q.z)+' ('+k+')');return places.get(k)}
const rooms={}
for(const id of readdirSync(new URL('public/plugins',root))){const m=(await import('../public/plugins/'+id+'/index.js')).manifest;rooms[id]={...local(...m.at),label:m.name}}
const most=3
function at(e){
  const list=e.plugin?[rooms[e.plugin]]:[].concat(e.at||[])
  if(!list.length||!list[0])return ''
  const seen=new Set(),own=list.filter(q=>{const k=Math.round(q.x/40)+' '+Math.round(q.z/40);return !seen.has(k)&&seen.add(k)})
  const say=q=>{const w=where(q);return (q.label&&(own.length>1||q.label!==e.title)&&!w.startsWith(q.label+',')&&!w.startsWith(q.label+' (')?q.label+', ':'')+w}
  return 'Kus: '+own.slice(0,most).map(say).join('; ')+(own.length>most?' ja veel '+(own.length-most):'')+'.'
}

// ---- The files and docs of an entry. Without a doc of its own, the README has a paragraph that begins with the row's number.
const readme=read('README.md').split('\n').map(l=>l.slice(0,170))
const row=files=>{
  for(const f of files.slice(0,2)){
    const n=read('public/'+f).slice(0,1200).match(/\bB\d{3,4}\b/)?.[0]
    if(n&&readme.some(l=>l.includes('('+n)))return n
  }
  return ''
}
const sources=readdirSync(new URL('public',root))
// The other files that begin with the same word, as one: hike-*.js.
function rest(files){const stem=files[0].replace(/(-rules)?\.js$/,''),l=sources.filter(f=>f.startsWith(stem+'-')&&f.endsWith('.js')&&!files.includes(f));return l.length?' ja '+(l.length>1?stem+'-*.js':l[0]):''}
const code=(files,docs,doc)=>'Kood: '+files.join(' ')+rest(files)+(docs.length?'. Loe: '+docs.join(' '):doc&&row(files)?'. Loe: README '+row(files):'')+'.'
const stop=s=>/[.!?]$/.test(s)?s:s+'.'
const steps=e=>e.steps.map(s=>stop(said(s,e.mode))).join(' ')
function entry(e){
  const thing=e.kind==='try'&&things.find(t=>t.id===e.id),w=work[e.id]
  const files=thing?thing.files:w?w[0].split(' '):e.plugin?['plugins/'+e.plugin+'/index.js']:[],docs=thing?thing.docs.map(d=>d.slice(5)):w?w[1].split(' ').filter(d=>d!=='jobs').map(d=>d+'.md'):[]
  return '- **'+e.title+'.** '+(thing?'':stop(e.line)+' ')+[at(e),(e.plugin&&!thing?'':steps(e)),w?.[2]&&'Klahv: '+w[2]+'.',e.needs&&'Vaja: '+e.needs+'.',e.pay&&'Tasu: '+e.pay+'.'].filter(Boolean).join(' ')+'\n  '+code(files,docs,!!thing)
}
const mission=e=>'- **'+e.title+'** ('+[e.minutes+' min',(e.people[0]===e.people[1]?e.people[0]:e.people.join('–'))+' mängijat',e.pay.replace('esimesel korral igaühele ','').replace('edaspidi','hiljem').replace('omanikule ','')].join(', ')+'). '+stop(e.line)+' '+at(e)+(e.needs?' '+stop(e.needs[0].toUpperCase()+e.needs.slice(1)):'')+' Kood: missions/'+e.id.slice(8)+'.js.'

// ---- The phone: every page and where it is in the code.
const pages=Object.fromEntries(Object.entries(named).map(([id,[f]])=>[id,f]))
for(const f of readdirSync(new URL('public',root)))if(f.endsWith('.js'))for(const m of read('public/'+f).matchAll(/addApp\('([\w-]+)'/g))pages[m[1]]??=f
const page=g=>'- **'+g.name+'**: '+g.apps.map(([id,word])=>[].concat(id).map((n,i)=>(named[n]?.[1]||word)+(pages[n]?' ('+pages[n]+')':'')).join(', ')).join(', ')

const device=(m,k)=>'| '+k+' | '+(modes[m]||m)+' | '+keyOf(k,m,'pad')+' / '+keyOf(k,m,'pad',false)+' | '+keyOf(k,m,'touch')+' |'
const modes={foot:'jalgsi',drive:'roolis',seat:'sõitjana',horse:'hobusel',ski:'suuskadel',boat:'paadis',sub:'allveelaevas',plane:'lennukis',heli:'kopteris',jet:'jetpackiga',skate:'Rulahoovis'}
const head=`# Almanahh: mida mängus teha saab ja kus see koodis on

Selle faili kirjutab \`node tools/almanac.mjs\` mängu enda tabelitest. Ära muuda seda käsitsi.

**Kuidas kasutada.** Otsi märksõna (näiteks „praam“ või „takso“). Iga rida ütleb, kus asi on, kuidas alustada ja millistest failidest see koosneb. Sulgudes on mängu koordinaadid x, z meetrites: x kasvab itta, z lõunasse, 0, 0 on kontor Toompuiesteel Tallinnas. Failid on kaustas \`public/\`, kui kausta pole öeldud; juhendid on kaustas \`docs/\`. „README B1234“ tähendab: otsi failist README.md seda numbrit. Kui on vaja rohkem, loe ainult nimetatud faile. Muudatuse tegemise reeglid on failis [contributing.md](contributing.md), AI töökord failis [ai-workflow.md](ai-workflow.md).

**Kohale jõudmine.** Ava kaart (M), vali koht ja pane siht. Kaugele viivad takso (telefon, O), rong, kaugbuss ja praam; K kerib sõidu ajal kohale. Mängus on sama nimekiri telefonis: Proovi › Mida proovida. Tasulised tööd on seal: Töö › Tööotsad.

**Klahvid eri seadmetes.** Allpool on arvuti klahvid. E teeb seda, mida kollane vihje pakub: puldil X / □, puuteekraanil kollane nupp. Muud, mis seadmeti erinevad:

| Klahv | Kus | Pult (Xbox / PlayStation) | Puuteekraan |
| --- | --- | --- | --- |
`
const heads={tood:'Kõik tööd on ka telefonis: Töö › Tööotsad › Juhata mind. Loe: jobs.md.',mangud:'Kui juhist pole, mine ukse juurde ja vajuta E. Loe: jobs.md.'}
export function write(){
  const list=all(),out=[head+keys().filter(([,k])=>k!=='E'&&k!=='4').map(([m,k])=>device(m,k)).join('\n')]
  for(const [id,title] of groups){
    const l=list.filter(e=>e.group===id);if(!l.length)continue
    const story=l.filter(e=>e.minutes),rest=l.filter(e=>!e.minutes)
    out.push('## '+title,...heads[id]?[heads[id]]:[],...story.length?['Alusta kaardilt (M, Missioonid) või alguskohast. Juhised annab mäng ise. Loe: missions.md, series.md, waste-story.md; mootor: mission.js mission-rules.js.',story.map(mission).join('\n')]:[],...rest.length?[rest.map(entry).join('\n')]:[])
  }
  out.push('## Telefon','Telefon avaneb klahviga O. Plaadi sees on lehed, iga lehe taga fail, mis selle joonistab. Osad: phone-ui.js, kohad: phone-groups-rules.js. Loe: phone.md.',phone.map(page).join('\n'))
  out.push('## Kus mis koodis on','Iga mängulisa on üks moodul, mis haagib end faili game.js konksudele; kogu loetelu on failis features.js. Puhtad reeglid on failides *-rules.js ja neid saab Node’is importida; testid on `tests/<nimi>.test.mjs`.',
    '| Mis | Kust alustada | Juhendid (docs/) |\n| --- | --- | --- |\n'+parts.map(([a,f,d])=>'| '+a+' | '+f.split(' ').join(', ')+' | '+d.split(' ').map(q=>q+'.md').join(', ')+' |').join('\n'))
  return out.join('\n\n')+'\n'
}
export const upToDate=()=>existsSync(target)&&readFileSync(target,'utf8').replace(/\r\n/g,'\n')===write()
export {rooms}
if(process.argv[1]?.replace(/\\/g,'/').endsWith('tools/almanac.mjs')){
  if(process.argv.includes('--check')){const ok=upToDate();console.log(ok?'docs/almanahh.md is up to date':'docs/almanahh.md is old: run node tools/almanac.mjs');process.exit(ok?0:1)}
  const text=write();writeFileSync(target,text);console.log('docs/almanahh.md',Math.round(Buffer.byteLength(text)/1024)+' kB',text.split('\n').length+' lines');process.exit(0)
}
