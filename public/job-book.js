// B1881: the phone's „Tööotsad“: what one can do for money near by (by distance only), the main missions, and the side
// missions one has already come upon. Picking one leads there: the map's own destination (trip.js) and one short sentence
// on the screen, step by step, until the work is paid, given up or cancelled. One at a time. The entries are in
// job-list.js, the rules in job-registry.js; the book pays nothing itself. The list is worked out only while the app is
// open, the step twice a second while something is on.
import {about} from './goal-rules.js'
import {follow} from './mission-starts.js'
import {offer as padRow} from './pad-extras.js'
import {mount,card,row,facts,button,actions,note,heading,list,empty} from './phone-ui.js'
import {job,jobs,track,tracker,rows,placeOf,payOf,rumour,discovered,first,plain,lead,gap,fresh,revive} from './job-registry.js'
import './job-list.js'
import {onEarned} from './earn.js'
import {farText} from './distance-rules.js'
import {local} from './city.js'
import {revive as stats} from './stats-rules.js'
import * as named from './name-store.js'
import {toast} from './hud.js'
import {blip} from './sound.js'
import {now as season} from './season.js'
import {loading} from './loading.js'
import {G,onSetup,onFrame,onUi,testApi,p,w,net,ui,cab,plugins,phoneApp,inTime} from './game.js'
import {show as onScreen,shown} from './screen.js'

const store='tooraamat',few=6
let state=fresh(),owner,box=null,line=null,on=null,opened='',more=false,sig='',offer=null,offerAt=0,wait=0,look=0,since=0,drawAt=0
function load(){
  const name=p.name||''
  if(owner===name&&!named.stale(store))return
  owner=name;state=named.load(store,name,revive,fresh)
}
const save=()=>named.save(store,owner,state)
const here=()=>p.room==='city'?p:w.back||p
const place=id=>{const m=plugins.find(g=>g.id===id)?.manifest;return m?{...local(...m.at),label:m.name}:null}

// B2024: on the map a side mission has no name until one has been there; one begun has been.
for(const j of jobs())if(j.kind==='side')follow(j.id,{found(){load();return state.found.includes(j.id)}})
track('jaakeegel',{note:()=>season.season==='winter'?'':'ainult talvel'}) // B892: the pond is frozen in winter only

// ---- The guidance. on: {def, i, text, of, mine (our destination), pin (a moving one), muted, there (since when)}
function release(){
  if(on?.mine)w.trip?.letGo(on.mine)
  if(on?.pin&&w.destination===on.pin)w.destination=null
  if(on)on.mine=on.pin=null
}
function finish(text){
  release();on=null;show();draw(true);if(text)toast(text)
}
export function cancel(){
  if(!on)return false
  const t=tracker(on.def.id);finish('Tööots lõpetatud');t.stop?.();return true
}
export function pick(id){
  const def=job(id);if(!def)return false
  load();if(on)cancel()
  const t=tracker(id),why=t.note?.()
  if(why){toast(def.title+' · '+why);return false}
  if(t.start&&!t.start())return false
  closeOffer()
  on={def,i:-1,text:'',of:def.steps.length,mine:null,pin:null,muted:false,there:0}
  // Picking is the player's own word: it takes the place of an older destination. One set later is left alone.
  if(w.trip?.goal&&!w.taxi?.phase)w.trip.clear()
  guide();draw(true);return true
}
function current(){
  const {def}=on,t=tracker(def.id)
  if(t.step)return t.step()
  return plain(def,p,placeOf(def,p,place),on.i===1)
}
// Twice a second, in the city: the step, its sentence and the way to it.
function guide(){
  if(!on||w.game||p.room!=='city')return
  const t=tracker(on.def.id);t.tick?.()
  const s=current()
  if(!s)return finish()
  const text=s.text||on.def.steps[Math.min(s.i,on.def.steps.length-1)]
  if(s.i!==on.i){if(on.i>=0)blip();on.muted=false;on.there=G.elapsed}
  if(s.i!==on.i||text!==on.text||s.of&&s.of!==on.of){on.i=s.i;on.text=text;if(s.of)on.of=s.of;show();draw(true)}
  way(s)
  // Where the book only leads to the place, it is done a little after one got there.
  if(!t.step&&on.i===on.def.steps.length-1&&G.elapsed-on.there>25)finish()
}
function way({at,move}){
  // A thing that moves is the yellow mark other work uses, and only while no other work has it.
  if(on.pin&&(!move||!at)){if(w.destination===on.pin)w.destination=null;on.pin=null}
  if(move&&at&&(!w.destination||w.destination===on.pin))w.destination=on.pin={x:at.x,z:at.z,label:on.def.title}
  const trip=w.trip,to=move?null:at
  if(!trip||w.taxi?.phase||w.taxi?.riding)return
  const what=lead({mine:on.mine,goal:trip.goal,muted:on.muted,at:to,d:to?gap(to,p):Infinity})
  if(what==='clear'){trip.letGo(on.mine);on.mine=null}
  else if(what==='mute'){on.mine=null;on.muted=true}
  else if(what==='yield'||what==='arrived')on.mine=null
  else if(what==='set'){trip.swap(on.mine,{kind:'job',name:to.label||on.def.title,x:to.x,z:to.z,reach:12});on.mine=trip.goal}
}
onEarned((n,why)=>{
  if(!on?.def.earns.includes(why))return
  finish();setTimeout(()=>toast('Tööots tehtud! Uued leiad telefonist: Tööotsad'),300) // after the work's own word about the pay
})

// ---- The line on the screen: the step, or the first offer.
function show(){
  if(!line)return
  const o=!on&&offer,text=on?on.text:o?o.text:''
  line.hidden=!text||!!w.game
  if(!text)return
  const [b,span,go,off]=line.children
  b.textContent=on?on.def.title:'Proovi tööd'
  span.textContent=text;go.hidden=!o
  off.setAttribute('aria-label',on?'Lõpeta tööots':'Sulge pakkumine');off.title=on?'Lõpeta tööots':'Sulge'
}
function closeOffer(){if(!offer)return;offer=null;phoneApp?.mark('jobs',0);show()}
// Once, to a player who has done nothing yet: the nearest simple work, when nothing else is going on.
export function makeOffer(){
  load()
  const r=first(here());if(!r||on)return false
  state={...state,offered:true};save()
  offer={id:r.def.id,text:r.def.line.split('. ')[0].replace(/\.$/,'')+' · '+(r.d<25?'siinsamas':farText(here(),r.at))+' · '+r.pay};offerAt=G.elapsed
  phoneApp?.mark('jobs',1);show();return true
}
const asked=()=>{try{return location.search!=='?test'||sessionStorage.getItem('jobs-test')==='1'}catch{return false}}
function newcomer(){
  if(state.offered||on||!asked())return
  if(loading()||w.game||p.room!=='city'||p.ride||p.seat||ui.modal||G.objective||cab.riding||document.body.classList.contains('cutscene')){since=G.elapsed;return}
  if(G.elapsed-since<12)return
  const book=named.load('tulemused',p.name||'',stats,()=>null),done=book&&Object.values(book.all||{}).some(n=>n>0)
  if(done||state.found.length){state={...state,offered:true};save();return}
  makeOffer()
}

// ---- The app.
const open=()=>phoneApp?.open&&phoneApp.app==='jobs'
const key=(e,k)=>{e.dataset.key=k;return e}
function entry(r,q){
  const {def}=r,far=r.at?farText(q,r.at):''
  if(opened!==def.id)return key(row({lead:def.kind==='main'?'story':def.kind==='game'?'star':'coin',title:def.title,sub:[far,def.needs&&'vaja '+def.needs,r.note].filter(Boolean).join(' · ')||def.line,value:r.pay||null,
    fn:()=>{opened=def.id;draw(true);box.querySelector('[data-key="go:'+def.id+'"]')?.focus()}}),'row:'+def.id)
  const go=key(button('Juhata mind',()=>{if(pick(def.id))phoneApp.close()},'go','route'),'go:'+def.id);go.disabled=!!r.note
  return card(row({title:def.title,sub:def.line}),
    facts(far&&['Kaugus',far],r.at?.label&&['Koht',r.at.label],r.pay&&['Tasu',r.pay],def.needs&&['Vaja',def.needs],r.note&&['Praegu',r.note]),
    actions(go,key(button('Sulge',()=>{opened='';draw(true);box.querySelector('[data-key="row:'+def.id+'"]')?.focus()}),'shut:'+def.id)))
}
function draw(force){
  if(!box||!open())return
  load()
  const q=here(),work=rows(q,{place}).filter(r=>r.def.id!==on?.def.id),side=rows(q,{found:state.found,which:['side'],place}).filter(r=>r.def.id!==on?.def.id)
  const main=jobs().filter(j=>j.kind==='main'&&j!==on?.def).map(def=>({def,at:null,pay:payOf(def),note:tracker(def.id).note?.()||''}))
  const word=rumour(q,state.found),short=more?work:work.filter((r,i)=>i<few||r.def.id===opened)
  const now=[opened,more,on&&on.def.id+on.i+on.text,word,...[...short,...side,...main].map(r=>r.def.id+(r.at?farText(q,r.at):'')+r.note)].join('|')
  if(!force&&now===sig)return
  sig=now
  const had=document.activeElement?.dataset?.key,top=box.scrollTop,group=(name,l)=>l.length?[heading(name),...blocks(l,q)]:[]
  box.replaceChildren(...[
    on&&card(row({lead:'route',title:on.def.title,sub:on.text,value:on.of>1?(on.i+1)+'/'+on.of:null}),actions(key(button('Lõpeta',()=>cancel(),'bad'),'stop'))),
    ...(work.length?group('Lähedal',short):[empty('jobs','Lähedal pole praegu tööd','Töö tuleb siia ise, kui selle alguskoht jääb lähedale. Kaardilt leiad kohad, kuhu minna.',button('Ava kaart',()=>{phoneApp.close(false);document.getElementById('mapButton').click()},'go','route'))]),
    !more&&work.length>short.length&&key(button('Näita kõiki',()=>{more=true;draw(true)}),'more'),
    ...group('Peamissioonid',main),...group('Leitud',side),
    word&&note('Kuuldus: '+word)
  ].filter(Boolean))
  box.scrollTop=top
  if(had)box.querySelector('[data-key="'+had+'"]')?.focus()
}
// Rows that follow each other share a list; the opened one is a card between them.
function blocks(l,q){
  const out=[];let run=[]
  const flush=()=>{if(run.length)out.push(list(...run));run=[]}
  for(const r of l){const e=entry(r,q);if(r.def.id===opened){flush();out.push(e)}else run.push(e)}
  flush();return out
}
onSetup(()=>{
  line=document.createElement('div');line.id='jobStep';line.lang='et';line.hidden=true
  line.innerHTML='<b></b><span></span><button type="button" hidden>Juhata mind</button><button type="button">✕</button>'
  const [,,go,off]=line.children
  go.onclick=e=>{e.currentTarget.blur();if(offer)pick(offer.id)}
  padRow('',()=>offer&&!line.hidden&&'Juhata: '+line.children[1].textContent.split(' · ')[0],()=>offer&&pick(offer.id))
  padRow('',()=>!line.hidden&&(on?'Lõpeta töö':'Peida tööpakkumine'),()=>on?cancel():closeOffer())
  off.onclick=e=>{e.currentTarget.blur();on?cancel():closeOffer()}
  let asked='',until=0
  onScreen(line,'offer',{home:'tasks',as:()=>on?'favour':'offer',wants(){ // B2272: an offer nobody asked for stands for a while, then it waits in the menu
    if(w.game||shown('panel'))return false // not beside the instrument of what one does
    if(on)return true
    const id=offer?.id||'';if(id!==asked){asked=id;until=G.elapsed+20}
    return G.elapsed<until}})
  ;({box}=mount('jobs','Tööotsad'))
  phoneApp.addApp('jobs',{title:'Tööotsad',el:box,show:s=>{if(s){if(offer){opened=offer.id;closeOffer()}draw(true)}else{opened='';more=false}}})
})
// After trip.js (518) has moved the way along.
onFrame(519,()=>{
  const t=performance.now() // the wall clock: G.elapsed runs slower than it when frames are few
  if(t<wait)return inTime((wait-t)/1000)
  wait=t+500;load();guide()
  if(offer&&G.elapsed-offerAt>40)closeOffer()
  if(line&&(on||offer)&&line.hidden!==!!w.game)line.hidden=!!w.game
  if(++look%4)return
  newcomer()
  if(w.game||p.room!=='city'||Math.abs(p.speed||0)>5)return
  const seen=discovered(p,state.found)
  if(!seen.length)return
  state={...state,found:[...state.found,...seen]};save()
  toast('Leitud: '+seen.map(id=>job(id).title).join(', ')+' · telefonis Tööotsad')
})
onUi(311,()=>{if(open()&&G.elapsed>=drawAt){drawAt=G.elapsed+1;draw()}})
about('jobStep',{job:()=>on?.def.id||offer?.id,to:()=>on?current()?.at||on.mine||on.pin:null})
testApi({jobbook:{pick,cancel,makeOffer,rows:()=>rows(here(),{place}).map(r=>({id:r.def.id,d:Math.round(r.d),pay:r.pay,note:r.note})),
  get state(){load();return state},get on(){return on&&{id:on.def.id,i:on.i,text:on.text,mine:on.mine,muted:on.muted}},get offer(){return offer}}})
