// B2418, B2435: the lists of the big map. As in GTA 6 (rob, 2.1.2027) a narrow column of signs stands at the left and the map is whole; a sign
// opens its list beside it and shuts it again. On a phone held upright the signs stand over the list, in a sheet pulled up from below. Who has such a list gives it as plain sections (story-rows.js says what is in one), so the next one
// (B2411, the sights) is one more tab() and needs nothing here:
//   tab({id, name, sign, sections: () => […], act(what, arg), line(): words beside the name while it is shut, asks(): how many wait for an
//        answer, news(): what is new, seen(): they were seen, pulse(): a text that changes when the list must be drawn anew, opened()})
// A row with a start shows it on the map: choosing one opens its card (trip.js), and a sign chosen on the map marks its row here. With the
// keys (J) and a controller (LB) one goes to the panel and back; up and down go over its rows and the map goes along.
import {onSetup,onUi,testApi,w} from './game.js'

const $=id=>document.getElementById(id),el=(tag,cls,...kids)=>{const e=document.createElement(tag);if(cls)e.className=cls;e.append(...kids.filter(k=>k!=null&&k!==''));return e}
const tabs=[],folds=new Map(),signs={next:'✦',open:'✦',done:'✓',unknown:'?'}
export const tab=o=>{o.first?tabs.unshift(o):tabs.push(o);return o}
let box=null,rail=null,head,title,line,count,row,body,atlas,on='',shape='',drawn='',next=0,sure='',sureTill=0,chosen=''
const now=()=>tabs.find(t=>t.id===on)||tabs[0]
const low=()=>innerHeight<=560&&innerWidth>=640,upright=()=>innerWidth<=760&&!low()
// The shape: shut, or open beside the map; upright one of three heights. rob, 2.1.2027: the map opens whole, the list only when asked for.
const key=()=>'kaardipaneel-'+(upright()?'pusti':low()?'kulili':'lai')
const shapes=()=>upright()?['shut','half','full']:['shut','open']
function be(s){
  const was=w.map.middle();shape=s
  for(const k of ['shut','open','half','full'])box.classList.toggle(k,k===s)
  atlas.classList.toggle('upright',upright());atlas.classList.toggle('side',s==='open');atlas.classList.toggle('sheet',s==='half'||s==='full')
  head.setAttribute('aria-expanded',s!=='shut');head.title=s==='shut'?'Ava (J)':'Pane kokku'
  w.map.keep(was);if(s!=='shut')draw(true)
}
export const shut=()=>atlas?.close()
// Opens the map with this tab, and a start chosen when one is named.
export function show(id,start){
  if(id)on=id
  if(!atlas.open)$('openMap').click()
  if(shape==='shut')be(upright()?'half':'open')
  draw(true);if(start)choose(start)
}

// ---- What is on it.
function button(text,fn,cls,k){const b=el('button',cls,text);b.type='button';b.onclick=fn;b.dataset.key=k;return b}
function act(t,r,[text,what,arg,kind],i){
  const k=r.key+'/'+i,asks=kind==='sure'&&sure===k&&performance.now()<sureTill
  return button(asks?'Vajuta uuesti':text,()=>{
    if(kind==='sure'&&!asks){sure=k;sureTill=performance.now()+4000;return draw(true)}
    sure='';t.act(what,arg);draw(true)
  },kind==='go'?'go':'',k)
}
function one(t,r){
  const words=el('span','words',el('b','',r.name),r.word&&el('em','',r.word),r.sub&&el('small','',r.sub))
  // B2435: a place the way is set to, and a line that shows or hides something on the map.
  if(r.at||r.turn){
    const b=button('',()=>r.turn?r.turn():lead(r.at),'row '+(r.turn?'switch':'place'),r.key);b.append(el('i','',r.sign),words);if(r.at)spots.set(b,r.at)
    if(r.turn){b.setAttribute('role','switch');b.setAttribute('aria-checked',r.on)}else if(r.at.name===w.trip.goal?.name&&r.at.x===w.trip.goal.x)b.setAttribute('aria-current','true')
    return b
  }
  if(r.start){
    const b=button('',()=>choose(r.start,true),'row '+r.mark,'s/'+r.start);b.append(el('i','',signs[r.mark]||'·'),words);b.dataset.start=r.start
    if(r.start===chosen)b.setAttribute('aria-current','true')
    return b
  }
  return el('div','row said '+(r.mark||''),r.mark?el('i','',signs[r.mark]):null,words,...(r.lines||[]).map(s=>el('p','',s)),r.acts?.length?el('div','acts',...r.acts.map((a,i)=>act(t,r,a,i))):null)
}
function section(t,s){
  const fold=s.done||s.open===false||folds.has(s.key),open=folds.get(s.key)??!fold,name=[el('span','',s.title),s.extra&&el('small','',s.extra)]
  const h=fold?button('',()=>{folds.set(s.key,!open);draw(true)},'name','f/'+s.key):el('div','name');h.append(...name.filter(Boolean))
  if(fold)h.setAttribute('aria-expanded',open)
  const bar=s.part===undefined?null:el('div','part',el('i'));if(bar)bar.firstChild.style.width=s.part*100+'%'
  return [s.group&&el('h3','',s.group),el('section','',s.title?h:null,...open?[s.line&&el('p','',s.line),bar,...s.rows.map(r=>one(t,r)),s.note&&el('p','note',s.note)]:[])]
}
function draw(force){
  if(!box||!atlas.open||shape==='shut')return tell()
  const t=now(),k=t.pulse?.()+chosen+(sure&&performance.now()>=sureTill?'':sure);if(!force&&k===drawn)return
  drawn=k
  // The list drawn anew keeps its place and the focus.
  const a=document.activeElement,had=body.contains(a)?a.dataset.key:null,y=body.scrollTop
  body.replaceChildren(...t.sections().flatMap(s=>section(t,s)).filter(Boolean));body.scrollTop=y
  if(had)([...body.querySelectorAll('button')].find(b=>b.dataset.key===had)||body.querySelector('button'))?.focus({preventScroll:true})
  row.hidden=!upright();if(!row.hidden)signsOf(row)
  tell()
}
// The signs of the lists: the column at the left, or the row over the sheet of a phone.
function signsOf(to){
  if(to.children.length!==tabs.length)to.replaceChildren(...tabs.map(q=>{
    const b=button('',()=>turnTo(q.id,to===rail),'','t/'+q.id),d=el('em','dot');d.hidden=true;b.append(el('i','',q.sign||'✦'),d);b.title=q.name;b.setAttribute('aria-label',q.name);b.setAttribute('role','tab');return b}))
  tabs.forEach((q,i)=>{const b=to.children[i],mine=q===now()&&shape!=='shut';if(b.getAttribute('aria-selected')!==String(mine))b.setAttribute('aria-selected',mine);b.querySelector('.dot').hidden=!(q.asks?.()||q.news?.().length)})
}
function turnTo(id,again){
  if(again&&shape!=='shut'&&now().id===id)return be('shut')
  on=id;now().opened?.();if(shape==='shut')be(upright()?'half':'open');else{draw(true);be(shape)}
}
function lead(s){w.trip.lead(s);if(upright())be('shut');else draw(true)}
// The name, what is beside it while it is shut, and the marks on the map's buttons outside.
const put=(e,t)=>{if(e.textContent!==t)e.textContent=t}
function tell(){
  const asks=tabs.reduce((n,t)=>n+(t.asks?.()||0),0),news=!asks&&tabs.some(t=>t.news?.().length)
  if(atlas.open){signsOf(rail);put(title,upright()&&shape==='shut'?'Nimekirjad':now().name);put(line,shape!=='shut'||upright()?'':tabs.map(t=>t.line?.()).find(Boolean)||'');put(count,asks?String(asks):'');count.hidden=!asks&&(!news||shape!=='shut')}
  for(const id of ['mapButton','openMap']){const d=$(id).querySelector('.dot');if(d){const text=id==='mapButton'&&asks?String(asks):'';put(d,text);if(d.hidden!==!(asks||news))d.hidden=!(asks||news)}}
}
export const changed=()=>draw(true)

// ---- Choosing. by: the keys or a controller chose it, so the focus goes on to the card.
function choose(start,pressed){
  const a=document.activeElement,byKey=pressed&&a?.dataset.start===start&&(document.body.classList.contains('padmenu')||a.matches(':focus-visible'))
  w.trip.start(start,byKey)
}
// A start was chosen, here or on the map, or its card shut.
function told(start,focus){
  const was=chosen;chosen=start||''
  if(!box||!atlas.open)return
  if(chosen&&shape!=='shut'){let s=null;for(const q of now().sections())if(q.rows.some(r=>r.start===chosen))s=q;if(s&&(s.done||s.open===false)&&!folds.has(s.key))folds.set(s.key,true)}
  atlas.classList.toggle('told',!!chosen);draw(true)
  const b=body.querySelector('[data-start="'+(chosen||was)+'"]')
  if(b)b.scrollIntoView({block:'nearest'})
  if(!chosen&&focus)(shape==='shut'||!b?$('big'):b).focus({preventScroll:true})
}
const stops=()=>[...body.querySelectorAll('button')]
const column=()=>[...(upright()?row:rail).querySelectorAll('button')]
function enter(){
  if(shape==='shut')be(upright()?'half':'open')
  const b=body.querySelector('[aria-current]')||body.querySelector('.row.next')||stops()[0]||head;b.focus();b.scrollIntoView({block:'nearest'});follow(b)
}
const spots=new WeakMap()
const follow=b=>{const s=spots.get(b);if(b.dataset.start)w.trip.peek(b.dataset.start);else if(s)w.map.see(s,Math.max(.6,w.map.at().zoom))}
function side(){const a=document.activeElement;box.contains(a)||rail.contains(a)||$('tripCard').contains(a)?$('big').focus({preventScroll:true}):enter()}
// An arrow or the stick, inside the panel or the card: true when it was for them. pad: from the map itself any but down is the way here.
function step(dir,pad){
  const a=document.activeElement,card=$('tripCard'),up=dir==='up'||dir==='down',go=b=>{if(b){b.focus();b.scrollIntoView({block:'nearest'});follow(b)}return true}
  if(card.contains(a)){
    const l=[...card.querySelectorAll('button')],i=l.indexOf(a)+(dir==='left'?-1:1)
    if(up||i<0)return shape==='shut'?false:go(body.querySelector('[aria-current]')||stops()[0])
    l[Math.min(i,l.length-1)].focus();return true
  }
  // B2435: on the signs: along them the list changes at once; the other way is into it, or to the map.
  if(rail.contains(a)||row.contains(a)){
    const l=column(),i=l.indexOf(a),along=upright()?dir==='left'||dir==='right':up,on_=dir==='down'||dir==='right'
    if(along){const b=l[Math.max(0,Math.min(l.length-1,i+(on_?1:-1)))];b.focus();turnTo(tabs[l.indexOf(b)].id);column()[l.indexOf(b)].focus();return true}
    if(!on_)return true
    return go(stops()[0]||head)
  }
  if(box.contains(a)){
    const l=stops(),i=l.indexOf(a)
    if(upright()?dir==='up'&&i<=0:dir==='left'&&!a.previousElementSibling?.matches('.acts button')){column()[tabs.indexOf(now())]?.focus();return true}
    if(up)return go(l[Math.max(0,Math.min(l.length-1,i+(dir==='down'?1:-1)))])
    const beside=a.parentElement.matches('.acts')&&a[dir==='right'?'nextElementSibling':'previousElementSibling']
    if(beside)return go(beside)
    if(dir==='right')(card.hidden?$('big'):card.querySelector('button')).focus({preventScroll:true})
    return true
  }
  // B2423: up and right too: only down goes to the filters, which lie below. They were met first, and a mission was ten presses away.
  if(pad&&dir!=='down'&&shape!=='shut'&&(a===$('big')||a===document.body||a===atlas)){enter();return true}
  return false
}

// ---- The sheet is pulled by its head; a press goes up one and down again.
function pull(){
  let from=0,at=0,moved=0,t0=0
  const tall=()=>box.getBoundingClientRect().height
  head.onpointerdown=e=>{if(!upright()||e.button)return;from=tall();at=e.clientY;moved=0;t0=performance.now();head.setPointerCapture(e.pointerId)}
  head.onpointermove=e=>{if(!from)return;moved=e.clientY-at;if(Math.abs(moved)>8){if(!box.classList.contains('pulled')){if(shape==='shut')draw0();box.classList.add('pulled')}box.style.height=Math.max(56,Math.min(innerHeight-64,from-moved))+'px'}}
  const end=e=>{
    if(!from)return;const h=tall(),fast=moved/(performance.now()-t0||1);from=0;box.style.height='';box.classList.remove('pulled')
    if(Math.abs(moved)<=8||e.type==='pointercancel')return
    skip=true;setTimeout(()=>{skip=false},60)
    const places=[['shut',56],['half',innerHeight*.52],['full',innerHeight-64]],near=places.map(([s,v])=>[Math.abs(v-h),s]).sort((a,b)=>a[0]-b[0])[0][1],i=shapes().indexOf(shape)
    be(Math.abs(fast)>.5?shapes()[Math.max(0,Math.min(2,i+(fast<0?1:-1)))]:near)
  }
  let skip=false
  head.onpointerup=end;head.onpointercancel=end
  head.onclick=()=>{if(!skip)be(shape==='shut'?upright()?'half':'open':shape==='full'?'half':'shut')}
}
// Something to see while a shut sheet is being pulled up.
function draw0(){const s=shape;shape='half';draw(true);shape=s}

onSetup(()=>{
  atlas=$('atlas')
  head=el('button','');head.type='button';head.id='mapSideHead';head.setAttribute('aria-controls','mapSideBody')
  title=el('b');line=el('span');count=el('strong');count.hidden=true;head.append(title,line,count)
  row=el('div');row.id='mapSideTabs';row.setAttribute('role','tablist');row.hidden=true
  body=el('div');body.id='mapSideBody'
  box=el('div','shut',head,row,body);box.id='mapSide';box.lang='et';box.setAttribute('role','region');box.setAttribute('aria-label','Nimekiri kaardi kõrval')
  rail=el('div');rail.id='mapRail';rail.lang='et';rail.setAttribute('role','tablist');rail.setAttribute('aria-label','Mida kaardil otsida')
  $('big').after(rail,box);pull()
  w.map.side=side;w.map.step=step;w.map.back=()=>{
    if(chosen){w.trip.untell(true);return true}
    if(!document.body.classList.contains('padmenu')||w.map.free())return false
    $('big').focus({preventScroll:true});return true // B2428: ○ from the panel, the bar or the search is back to the map
  }
  let was=''
  w.map.opening=()=>{
    if(w.trip&&!w.trip.toldOf.includes(told))w.trip.toldOf.push(told) // the trip comes later than this
    was=key();be('shut');for(const t of tabs)t.opened?.();draw(true);signsOf(rail)
  }
  addEventListener('resize',()=>{if(atlas.open&&key()!==was){was=key();be('shut')}})
  atlas.addEventListener('close',()=>{for(const t of tabs)t.seen?.();body.replaceChildren();drawn='';tell()})
})
onUi(620.7,()=>{const t=performance.now();if(t<next||!box)return;next=t+1000;if(sure&&t>=sureTill)sure='';draw();if(!atlas.open)tell()})
testApi({mapPanel:{show,get shape(){return shape},be,get chosen(){return chosen},text:()=>body?.innerText||'',tabs}})
