// B915: the player's statistics and reputation. Deeds arrive on w.events
// (deed() in game.js); the book is kept per identity on the server (B1622, name-store.js) and
// the score travels in the snapshot as p.rep, so others see the label.
import {fresh,revive,saved,travel,record,rank,counted,signed,fame} from './stats-rules.js'
import {cover as rules} from './cover-rules.js'
import {validView,title as streetTitle} from './enn-rules.js'
import {toast} from './hud.js'
import {G,onSetup,onKey,onUi,testApi,p,w,net,cover} from './game.js'
import {releaseMouse} from './input.js'
import * as named from './name-store.js'
import {ways,far} from './travel-rules.js'
import {effects} from './fame-effects.js' // B2119
import {words,validTime,dateOf} from './playtime-rules.js' // B2346
import {toggle} from './window-ui.js'
import {sides,acts,said} from './fame-rules.js' // B2118: what the server says of the reputation (net.maine)

const store='tulemused'
let book=fresh(),owner
// Loads the book of the current name once it is known (join sets p.name late).
function load(){
  const name=p.name||''
  if(owner===name&&!named.stale(store))return
  owner=name
  const now=book.now
  book=named.load(store,name,revive,fresh) // B1622: the server's copy per identity (progress.js)
  book.now=now // B2222: the way gone since the page was opened stays, whoever wrote the book last
  p.rep=book.score
}
function save(){
  named.save(store,owner,saved(book))
}
export function note(kind,o){
  load()
  const r=record(book,kind,o,net.now())
  if(Object.hasOwn(said,kind))net.send?.({maine:{did:kind}})
  p.rep=book.score;save()
  // B878 tie-in: the same attacker's third knockout gives the longer protection.
  if(r.repeat&&kind==='down'){cover.repeated=true;toast(o.name+' ründab korduvalt · pikem kaitse '+rules.repeat/1000+' s')}
  if(r.repeat&&kind==='floored')toast('Korduv rünnak · maine langeb')
  if(r.first)toast(r.first+' · sinust räägitakse') // B1782
  if(panelOpen())draw()
  return r
}
// B2222: adds the way gone (travel.js); what is left in gone is less than a metre.
export function travelled(gone){
  load()
  if(!travel(book,gone))return
  save()
  if(panelOpen())draw()
}
const labels={npc:'Jalakäijad pikali',police:'Politseinikud pikali',given:'Mängijad pikali',taken:'Sind lõid pikali',crashes:'Avariid',wrecks:'Lõhutud sõidukid',arrests:'Vahistamised',jobs:'Tehtud tööd',careful:'Viisakad sõidud',taara:'Taara Pudeli-Ennule',kevadtuled:'Kevadtuled Stroomi rannas',kaarsild:'Üle Kaarsilla kaare'}
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
const panel=()=>document.getElementById('panel')
const panelOpen=()=>panel()?.open&&panel().querySelector('#tulemused')
function draw(){
  const [,label,color]=rank(book.score),now=net.now()
  const rows=counted.map(k=>'<tr><td>'+labels[k]+'</td><td>'+(book.session[k]||0)+'</td><td>'+(book.all[k]||0)+'</td></tr>').join('')
  const names=[...new Set([...Object.keys(book.lost),...Object.keys(book.beat)])]
  const recent=key=>(book.times[key]||[]).filter(t=>now-t<fame.window).length
  const foes=names.map(n=>{
    const lost=book.lost[n]||[0,0],beat=book.beat[n]||[0,0],hot=recent('lost:'+n)>=fame.repeat
    return '<tr'+(hot?' class=hot':'')+'><td>'+esc(n)+(hot?' · korduv ründaja':'')+'</td><td>'+lost[0]+' / '+lost[1]+'</td><td>'+beat[0]+' / '+beat[1]+'</td></tr>'
  }).join('')
  const log=book.log.map(e=>'<li class='+(e.d<0?'bad':'ok')+'>'+signed(e.d)+' · '+esc(e.why)+(e.n>1?' ×'+e.n:'')+'</li>').join('')||'<li>Muutusi veel pole</li>'
  panel().win.title(p.name||'Mängija')
  panel().querySelector('section').innerHTML='<div id=tulemused>'+time()+
    (net.maine?five(net.maine)+moves(net.maine):'<p class=rank><b style="color:'+color+'">'+label+'</b> <span>maine '+signed(book.score)+'</span></p>')+
    (cover.on?'<p>'+esc(cover.status())+'</p>':'')+street()+
    '<h3>Mis mainet muutis</h3><ul class=log>'+(net.maine?changes(net.maine):log)+'</ul>'+
    '<table><tr><th></th><th>Seanss</th><th>Kokku</th></tr>'+rows+'</table>'+distances()+
    (foes?'<h3>Vastased</h3><table class=foes><tr><th></th><th>Lõi sind</th><th>Lõid teda</th></tr>'+foes+'</table>':'')+
    '<p class=hint>Töö ja abi tõstavad mainet, kuriteod langetavad seda ühes suunas ja võivad tõsta teises. Sama tegu annab iga korraga vähem ja vana ununeb. Kui sama mängija lööb sind '+fame.repeat+' korda '+fame.window/60000+' minuti jooksul pikali, saad pikema kaitse.</p></div>'
  if(aeg?.mode==='choice')panel().querySelector('#tulemused .time+.hint')?.after(toggle('Teised näevad minu aega',!!aeg.open,on=>net.send({aeg:{show:on}})))
}
// B2346: how long one has played, as the server counts it (playtime-rules.js); asked for when the panel opens.
let aeg=null
function time(){
  if(!net.online&&!aeg)return ''
  const row=(name,ms)=>'<tr><td>'+name+'</td><td>'+(aeg?words(ms):'…')+'</td></tr>'
  return '<table class=time>'+row('Mängitud täna',aeg?.today)+row('Mängitud sel nädalal',aeg?.week)+row('Mängitud kokku',aeg?.all)+'</table>'+
    '<p class=hint>'+(aeg?'Loetud alates '+dateOf(aeg.from)+'. ':'')+'Aeg seisab, kui sa kolm minutit midagi ei tee.</p>'
}
// B2118: the five directions: a bar from the middle to either side, the number, who sees one so and what made it.
function five({s={},why={}}){
  return '<div class=maine>'+sides.map(([k,name,who])=>{
    const v=s[k]||0,because=(why[k]||[]).map(([a,n])=>'<span class='+(n<0?'bad':'ok')+'>'+(n<0?'−':'+')+'\u00a0'+esc(acts[a]?.why||'')+'</span>').join(' · ')
    return '<div class=side><b>'+name+'</b><small>'+who+'</small><span class=n>'+signed(v)+'</span>'+
      '<div class="bar'+(k==='fame'?' one':'')+'"><u class='+(v<0?'bad':'ok')+' style="'+(k==='fame'?'left:0;width:'+v+'%':(v<0?'right':'left')+':50%;width:'+Math.abs(v)/2+'%')+'"></u></div>'+(because?'<p>'+because+'</p>':'')+'</div>'
  }).join('')+'</div>'
}
// B2119: what the name changes in the world where one stands, and whether the word of a deed has yet to get here.
function moves({s={},near}){
  const l=effects(near||s)
  return '<h3>Mida see muudab</h3><ul class=log>'+(l.length?l.map(([k,text,good])=>'<li class='+(good?'ok':'bad')+'>'+esc(text[0].toUpperCase()+text.slice(1))+'</li>').join(''):'<li>Praegu veel mitte midagi. Tugevam maine mõjutab hindu, politseid ja inimesi</li>')+(near?'<li>Siinkandis ei ole viimased uudised sinust veel kohal</li>':'')+'</ul>'
}
const changes=({log=[]})=>log.map(e=>'<li>'+esc(acts[e.k]?.why||'')+' · '+sides.filter(([k])=>e.d?.[k]).map(([k,name])=>'<span class='+(e.d[k]<0?'bad':'ok')+'>'+name+' '+signed(e.d[k])+'</span>').join(' · ')+'</li>').join('')||'<li>Muutusi veel pole</li>'
// B2222: the way gone by each kind of moving, only the kinds one has used, and all of it together.
function distances(){
  const used=ways.filter(([k])=>book.far[k]),sum=o=>ways.reduce((n,[k])=>n+(o[k]||0),0)
  const row=(name,a,b,cls='')=>'<tr'+cls+'><td>'+name+'</td><td>'+far(a)+'</td><td>'+far(b)+'</td></tr>'
  return '<h3>Läbitud maa</h3>'+(used.length?'<table class=far><tr><th></th><th>Seanss</th><th>Kokku</th></tr>'+used.map(([k,name])=>row(name,book.now[k]||0,book.far[k])).join('')+
    (used.length>1?row('Kõik kokku',sum(book.now),sum(book.far),' class=sum'):'')+'</table>':'')+
    '<p class=hint>Lugemine algas 30.12.2026, varasem maa ei ole siin kirjas.</p>'
}
// B1590: the street rep the server keeps for this identity (server/rep.mjs), with its title.
function street(){
  const v=validView(net.taara)
  if(!v)return ''
  const t=streetTitle(v.rep)
  return '<p class=street>Tänavarepp <b>'+v.rep+'</b>'+(t?' · <b>'+t+'</b>':'')+(v.given?' <span>· Pudeli-Ennule '+v.bottles+' pudelit, '+v.given+' korda</span>':'')+'</p>'
}
export function open(){
  load()
  const d=panel()
  if(panelOpen())return d.close()
  document.getElementById('atlas')?.close()
  if(d.open)d.close()
  draw();d.showModal();releaseMouse()
  net.send?.({aeg:{view:true}})
}
onSetup(()=>{
  net.onTime=o=>{if(!validTime(o))return;aeg=o;if(panelOpen())draw()}
  const was=net.onMaine;net.onMaine=m=>{was?.(m);if(panelOpen())draw()} // the app Maine and the prices listen too (repute.js)
  w.events.addEventListener('deed',e=>{const {kind,...o}=e.detail;note(kind,o)})
  document.getElementById('statsButton').onclick=open
})
// I: the panel, also from the ☰ menu's Statistika (B1574).
onKey(15,e=>{if(e.code==='KeyI'){open();return true}})
onUi(450,()=>load())
// wake(): the ambulance leaves on the next frame, so a slow test browser need not wait 5 s of frames.
testApi({stats:{get book(){return book},open,note,rank,street,wake(){if(G.rescue)G.rescue.since=-1e9}}})
