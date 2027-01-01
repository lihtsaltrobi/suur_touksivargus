// B1798: Vilks, the phone's short-video app. One clip fills the glass and loops; the next one slides up at a swipe, the
// wheel or the arrow keys, a tap stops it. The clips are small scenes the game draws itself (vilks-art.js): the house's are
// scripts (vilks-clips.js), a player's the numbers of what they did (vilks-tape.js). While the app is not on the glass there
// is no timer, no hook and no drawing: show(false) stops the loop, throws the scene away and takes the picture off.
import {R,says,kinds,capText,count,keyOf,own,feed,state,validSay} from './vilks-rules.js'
import {clips,clipBy,makers} from './vilks-clips.js'
import {tape as mine,listeners} from './vilks-tape.js'
import {el,mount,button,iconButton,actions,input,heading,note,row,list,avatar,empty} from './phone-ui.js'
import {toast} from './hud.js'
import * as sound from './sound.js'
import {onKey,onSetup,testApi,net,phoneApp,deed} from './game.js'

let box,art=null,on=false,raf=0,line=[],at=0,now=null,paused=false,t=0,last=0,drawnAt=0,wanted='',sheet='',turning=null,seenFor=0,waiting=false,said=null,posting=false,drafted=false
let data={list:[],house:{},liked:[],today:null},talk={id:'',list:[]}
const seen=new Set(),tapes=new Map(),ui={},still=matchMedia('(prefers-reduced-motion:reduce)'),rate=1000/30
const players=()=>data.list.map(c=>c.id)
const send=o=>net.online?net.send({vilks:o}):toast('Pole ühendust')
// Everything the overlay says about one clip.
export function about(id){
  if(id==='draft'){const d=mine.draft;return {id,name:'Sina',cap:'',sound:'Eelvaade: '+kinds[d?.kind]?.name,likes:0,talk:0,draft:true}}
  const k=keyOf(id)
  if(k?.own){const c=clipBy(k.id),[l=0,n=0]=data.house[id]||[];return {id,name:makers[c.by],cap:c.cap,sound:c.sound.replace('♪ ',''),likes:c.likes+l,talk:first(c.id).length+n,house:true}}
  const c=data.list.find(q=>q.id===id);return c&&{...c,sound:'Päris heli · '+c.name,views:c.views}
}
// What the house's own makers say under a clip of the house: two or three of the ready comments, always the same.
function first(id){
  let h=7;for(const c of id)h=(h*31+c.charCodeAt(0))%9973
  const names=Object.values(makers);return Array.from({length:2+h%2},(_,i)=>({name:names[(h+i*5)%names.length],say:(h*3+i*7)%says.length}))
}

// ---- The loop: only while the app is on the glass.
function tick(time){
  raf=on?requestAnimationFrame(tick):0
  if(!on||!now)return
  const dt=Math.min(.1,(time-last)/1000);last=time
  if(paused||document.hidden)return
  t+=dt;seenFor+=dt
  if(t>=now.secs){t%=now.secs}
  if(time-drawnAt<rate-4)return
  drawnAt=Math.max(time-rate,drawnAt+rate);art.draw(t);words()
  if(seenFor>3&&!seen.has(wanted)){seen.add(wanted);const a=about(wanted);if(a&&!a.house&&!a.mine&&!a.draft&&net.online)net.send({vilks:{seen:wanted}})}
}
function words(){
  const s=state(now.said,t).text
  if(s!==said){said=s;ui.say.textContent=s;ui.say.hidden=!s}
}
function fit(){
  const r=box.clientWidth,h=box.clientHeight;if(!r||!h)return
  const k=Math.min(1.5,Math.max(1,devicePixelRatio||1)) // the glass is about 354 × 640 px
  art.size(Math.round(r*k),Math.round(h*k))
}
// Puts the clip `id` on the glass. way: 1 it comes from below, -1 from above, 0 at once.
function put(id,way=0){
  const a=about(id);if(!a)return next(1)
  wanted=id;mine.held=id==='draft';t=0;seenFor=0;paused=false;said=null;closeSheet();overlay()
  const k=keyOf(id),c=id==='draft'?{tape:mine.draft}:k.own?{script:clipBy(k.id)}:tapes.has(id)?{tape:tapes.get(id)}:null
  if(way&&now&&!still.matches){ // the last picture goes on up while the new one follows it
    const s=ui.still;s.width=ui.live.width;s.height=ui.live.height;art.draw(tOld);s.getContext('2d').drawImage(ui.live,0,0);s.hidden=false
  }
  waiting=!c
  if(!c){if(net.online)net.send({vilks:{get:id}});ui.say.textContent='Laen…';ui.say.hidden=false;now=null;art.clear();ui.live.hidden=true}
  else{
    try{now=art.load(c)}catch(e){console.error('vilks',id,e);now=null;return}
    ui.live.hidden=false;fit();art.draw(0);words()
  }
  if(way&&!still.matches){
    const o={duration:240,easing:'cubic-bezier(.2,.8,.25,1)'},from=way>0?'100%':'-100%',to=way>0?'-100%':'100%'
    turning?.cancel();turning=ui.live.animate([{transform:'translateY('+from+')'},{transform:'none'}],o)
    ui.still.animate([{transform:'none'},{transform:'translateY('+to+')'}],{...o,fill:'forwards'});turning.onfinish=()=>{ui.still.hidden=true;turning=null}
  }
  ahead()
}
let tOld=0
// The numbers of the next player's clip are asked for beforehand.
function ahead(){
  const id=line[(at+1)%line.length],k=id&&keyOf(id)
  if(k&&!k.own&&!tapes.has(id)&&net.online)net.send({vilks:{get:id}})
}
export function next(way){
  if(!on||!line.length||wanted==='draft'&&!way)return
  tOld=t;at=(at+way+line.length)%line.length;put(line[at],way)
}
function pause(v=!paused){if(!now)return;paused=v;ui.pause.hidden=!v;last=performance.now()}

// ---- What lies over the picture.
function overlay(){
  const a=about(wanted);if(!a)return
  ui.pause.hidden=true
  const liked=data.liked.includes(wanted)
  ui.like.setAttribute('aria-pressed',liked);ui.like.title=liked?'Meeldib':'Meeldib?'
  ui.likes.textContent=count(a.likes);ui.talks.textContent=count(a.talk)
  ui.who.replaceChildren(avatar(a.name.replace(/_/g,' ')));ui.name.textContent='@'+a.name;ui.cap.textContent=a.cap;ui.sound.textContent=a.sound
  ui.views.textContent=a.house||a.draft?'':a.views+(a.views===1?' vaatamine':' vaatamist');ui.views.hidden=!!(a.house||a.draft)
  ui.drop.hidden=!a.mine;ui.side.hidden=!!a.draft;ui.low.hidden=!!a.draft;ui.draft.hidden=!a.draft
  ui.offer.hidden=!mine.draft||!!a.draft;box.classList.toggle('draft',!!a.draft)
}
function closeSheet(){sheet='';if(ui.sheet)ui.sheet.hidden=true}
function openSheet(name){
  if(sheet===name)return closeSheet()
  sheet=name;ui.sheet.hidden=false;drawSheet()
}
function drawSheet(){
  const a=about(wanted);if(!sheet||!a)return
  const head=(text,extra)=>{const h=heading(text,extra);h.append(iconButton('close','Sulge',closeSheet));return h}
  if(sheet==='talk'){
    const theirs=talk.id===wanted?talk.list:[],all=[...theirs,...a.house?first(keyOf(wanted).id):[]]
    ui.sheet.replaceChildren(head('Kommentaarid',String(all.length)),all.length?list(...all.map(c=>row({lead:avatar(c.name.replace(/_/g,' ')),title:c.name,sub:validSay(c.say)?says[c.say]:''}))):empty('messages','Veel vaikus','Vajuta allpool mõnda lauset, siis on see siin.'),
      heading('Vali kommentaar'),el('div','tk-says',...choices(wanted).map(n=>button(says[n],()=>send({say:{id:wanted,n}}),'sm'))))
  }else if(sheet==='send'){
    const online=net.players.filter(q=>q.id!==net.id&&q.name)
    ui.sheet.replaceChildren(head('Saada sõbrale'),online.length?list(...online.map(q=>row({lead:avatar(q.name),title:q.name,value:button('Saada',()=>send({send:{id:wanted,to:q.id}}),'sm','send')}))):empty('friends','Kedagi teist pole praegu mängus','Siia tulevad mängijad, kes on linnas. Siis vajuta nime taga „Saada“.'))
  }
  ui.sheet.scrollTop=0
}
// Eight of the ready comments, others under every clip.
function choices(id){let h=3;for(const c of id)h=(h*33+c.charCodeAt(0))%997;return Array.from({length:8},(_,i)=>(h+i*5)%says.length).filter((n,i,a)=>a.indexOf(n)===i)}
function like(){
  if(about(wanted)?.mine)return toast('Enda klippi ei saa meeldida')
  const v=!data.liked.includes(wanted);if(!net.online)return toast('Pole ühendust')
  data.liked=v?[...data.liked,wanted]:data.liked.filter(k=>k!==wanted);send({like:wanted,on:v})
  ui.like.setAttribute('aria-pressed',v)
  if(v&&!still.matches)ui.like.animate([{scale:.7},{scale:1.35},{scale:1}],{duration:260})
}

// ---- One's own clip: seen before it is posted.
function draftUi(){
  const cap=input({maxLength:R.caption,placeholder:'Pealkiri'},'Klipi pealkiri');cap.onkeydown=e=>{e.stopPropagation();if(e.key==='Enter')go.click();if(e.key==='Escape')cap.blur()}
  const ideas=el('div','tk-says'),n=note(''),go=button('Postita klipp',()=>{
    const d=mine.draft;if(!d||posting)return
    if(!net.online)return n.textContent='Pole ühendust'
    const {look,profile,at,...o}=d;posting=true;go.disabled=true;send({post:{...o,cap:capText(cap.value)}})
  },'go','send'),away=button('Viska ära',()=>{mine.draft=null;phoneApp.mark('vilks',0);put(line[at]??own(clips[0].id))})
  ui.draft=el('div','tk-draft',el('b','','Sinu klipp'),ideas,cap,actions(away,go),n);ui.draft.hidden=true
  Object.assign(ui,{caption:cap,ideas,go,note:n})
}
function preview(){
  const d=mine.draft;if(!d)return
  if(!drafted||ui.draftOf!==d){ui.draftOf=d;drafted=true;ui.caption.value=kinds[d.kind].caps[0];ui.note.textContent='';ui.go.disabled=false;posting=false
    ui.ideas.replaceChildren(...kinds[d.kind].caps.map(c=>button(c,()=>{ui.caption.value=c},'sm')))}
  tOld=t;put('draft')
}

// ---- What the server says.
function got(m){
  if(m.feed)take(m.feed)
  if(m.tape){
    if(m.tape.gone){if(wanted===m.tape.id&&on)next(1)}
    else{tapes.set(m.tape.id,m.tape);if(tapes.size>12)tapes.delete(tapes.keys().next().value);if(on&&waiting&&wanted===m.tape.id)put(wanted)}
  }
  if(m.like!==undefined&&!m.on)data.liked=data.liked.filter(k=>k!==m.like)
  if(m.n){const c=data.list.find(q=>q.id===m.n.id);if(c)Object.assign(c,{likes:m.n.likes,talk:m.n.talk,views:m.n.views});else data.house[m.n.id]=[m.n.likes,m.n.talk]}
  if(m.talk){talk=m.talk;if(on&&sheet==='talk')drawSheet()}
  if(m.sent){toast('Klipp saadetud: '+m.sent.name);if(on)closeSheet()}
  if(m.got){gift={id:m.got.id,by:m.got.by};phoneApp.mark('vilks',1);sound.ping();toast(m.got.by+' saatis sulle klipi. Vaata: telefon (O), äpp Vilks');if(on){send({feed:true})}}
  if(m.posted){mine.draft=null;posting=false;drafted=false;toast('Klipp on üleval!');if(on){line=[m.posted,...line.filter(k=>k!==m.posted)];at=0;put(m.posted)}}
  if(m.gone&&on){line=line.filter(k=>k!==m.gone);at%=line.length;if(wanted===m.gone)put(line[at])}
  if(m.paid){for(let i=0;i<m.paid.fame;i++)deed('clip');const bits=[m.paid.money&&'+€'+m.paid.money,m.paid.fame&&'+'+m.paid.fame+' mainet'].filter(Boolean);if(bits.length)toast('Sinu klippi vaadatakse: '+bits.join(' · '))}
  if(m.error){if(m.post===false){posting=false;ui.go.disabled=false;ui.note.textContent=m.error}else toast(m.error)}
  if(on)overlay()
}
let gift=null
function take(f){
  data={list:f.list||[],house:f.house||{},liked:f.liked||[],today:f.today||null}
  if(!on)return
  // The players' clips go in among those still to come; what is on the glass stays.
  const have=new Set(line),fresh=feed(players(),seen).filter(k=>!have.has(k)&&!keyOf(k).own)
  line=line.filter(k=>keyOf(k).own||players().includes(k)||k===wanted)
  fresh.forEach((k,i)=>line.splice(Math.min(line.length,at+1+i*2),0,k))
  if(gift){const id=gift.id;gift=null;if(keyOf(id)?.own||players().includes(id)){line=line.filter(k=>k!==id);line.splice(at+1,0,id);tOld=t;at++;put(id,1)}}
  ahead()
}
async function show(v){
  if(v===on&&v)return
  on=v
  if(!v){
    mine.held=false;if(raf)cancelAnimationFrame(raf);raf=0;now=null;wanted='';waiting=false;turning?.cancel();turning=null
    if(ui.live){ui.still.hidden=true;ui.still.width=ui.still.height=1;ui.live.hidden=true}
    closeSheet();art?.clear();return
  }
  phoneApp.mark('vilks',0)
  if(!line.length){line=feed(players(),seen);at=0}
  else{at=(at+1)%line.length} // open again: something new
  ui.say.textContent='Vilks ärkab…';ui.say.hidden=compiled // the first time its stage has to be fetched
  try{
    art??=await import('./vilks-art.js')
    if(!on)return
    if(!await art.open(ui.live)){ui.say.textContent='See brauser ei jaksa praegu klippe näidata.';ui.say.hidden=false;return}
    if(!on)return
    if(!compiled){ // the first clip waits for its shaders without holding up the city
      if(mine.draft)preview();else put(line[at])
      const c=now,id=wanted;now=null;ui.live.hidden=true;await art.compile();compiled=true
      if(!on)return
      if(c&&!now&&wanted===id){now=c;ui.live.hidden=false;said=null} // unless another was swiped to meanwhile
    }else if(mine.draft)preview();else put(line[at])
  }catch(e){console.error('vilks',e);return}
  last=performance.now();drawnAt=0;if(!raf)raf=requestAnimationFrame(tick)
  if(net.online)send({feed:true})
}
let compiled=false

onSetup(()=>{
  ({box}=mount('vilks','Vilks'))
  phoneApp.addApp('vilks',{title:'Vilks',el:box,show})
  const live=el('canvas','tk-live'),old=el('canvas','tk-still');old.hidden=live.hidden=true
  const small=()=>el('small','');Object.assign(ui,{live,still:old,say:el('p','tk-say'),pause:el('span','tk-pause'),likes:small(),talks:small(),who:el('span','tk-who'),name:el('b'),cap:el('p'),sound:small(),views:small()})
  ui.like=iconButton('heart','Meeldib?',like);ui.like.setAttribute('aria-pressed',false)
  ui.drop=iconButton('close','Kustuta minu klipp',()=>{if(ui.sure!==wanted){ui.sure=wanted;toast('Kustutamiseks vajuta uuesti');return}send({drop:wanted})});ui.drop.hidden=true
  ui.side=el('div','tk-side',ui.who,el('div','',ui.like,ui.likes),el('div','',iconButton('messages','Kommentaarid',()=>{openSheet('talk');if(sheet)send({talk:wanted})}),ui.talks),el('div','',iconButton('send','Saada sõbrale',()=>openSheet('send')),el('small','','Saada')),el('div','',ui.drop))
  ui.low=el('div','tk-low',ui.name,ui.cap,el('span','tk-sound',ui.sound),ui.views)
  ui.offer=el('div','tk-offer',button('Postita klipp',preview,'go','play'));ui.offer.hidden=true
  ui.sheet=el('div','tk-sheet');ui.sheet.hidden=true;ui.pause.hidden=true;draftUi()
  const glass=el('div','tk-glass',live,old,ui.say,ui.pause);glass.setAttribute('role','img');glass.setAttribute('aria-label','Klipp')
  box.append(glass,ui.low,ui.side,ui.offer,ui.draft,ui.sheet)
  // A swipe or a tap on the picture; the wheel one clip a push.
  let down=null,wheeled=0
  glass.addEventListener('pointerdown',e=>{down={y:e.clientY,x:e.clientX,id:e.pointerId};try{glass.setPointerCapture(e.pointerId)}catch{}})
  glass.addEventListener('pointerup',e=>{if(!down||e.pointerId!==down.id)return;const dy=e.clientY-down.y,dx=e.clientX-down.x;down=null
    if(sheet)return closeSheet()
    if(wanted==='draft')return pause()
    if(Math.abs(dy)>40&&Math.abs(dy)>Math.abs(dx))next(dy<0?1:-1);else if(Math.hypot(dx,dy)<12)pause()})
  glass.addEventListener('pointercancel',()=>{down=null})
  box.addEventListener('wheel',e=>{if(sheet&&ui.sheet.contains(e.target))return;e.preventDefault();const n=performance.now();if(wanted==='draft'||Math.abs(e.deltaY)<8||n-wheeled<420)return;wheeled=n;closeSheet();next(e.deltaY>0?1:-1)},{passive:false})
  box.addEventListener('keydown',e=>{if(keys(e)){e.preventDefault();e.stopPropagation()}})
  listeners.push(()=>{drafted=false;if(on&&wanted!=='draft')overlay()})
  net.onVilks=got
})
// Arrows up and down and the space bar; W, A, S, D and the arrows left and right walk on (docs/phone.md).
function keys(e){
  if(!on||!phoneApp.open||phoneApp.app!=='vilks'||/^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName))return false
  if(e.code==='ArrowDown'||e.code==='ArrowUp'){if(!e.repeat&&wanted!=='draft'){closeSheet();next(e.code==='ArrowDown'?1:-1)}return true}
  if(e.code==='Space'&&e.target?.tagName!=='BUTTON'){if(!e.repeat)pause();return true}
  if(e.code==='Escape'&&sheet){closeSheet();return true}
  return false
}
onKey(9.7,e=>{if(!keys(e))return false;e.preventDefault();return true})
testApi({vilks:{get on(){return on},get wanted(){return wanted},get line(){return line},get data(){return data},get t(){return t},get paused(){return paused},get running(){return !!raf},get said(){return said},
  facts:()=>art?.facts()||null,next,pause,preview,about,
  // One clip held at one moment, for looking at it.
  hold(id,s){const i=line.indexOf(id);if(i>=0)at=i;put(id);t=s;paused=true;art.draw(s);words();return now?.secs},send}})
