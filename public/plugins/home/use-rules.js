// B2077: what one can do with the things at home, for the page (use.js) and the server (server/home-use.mjs): which thing does
// what, where one sits, lies or stands at it, and the one state everybody in the same home shares. Pure, so node tests check it.
//
// The state of a home while somebody is in it, never saved:
//   users {id: {k, n, at}}      who sits, lies or plays where: k the thing's key, n which of its places
//   on    {k: {v, at}}          what is switched: v 0 is off; at: since when, on the server's clock
//   music {v, k, at} or null    the one music of the home and the player it comes from
//   darts {k: {who, name, shots: [[x, y, points]…], best: [{name, n}…]}}
import {catalog} from './items.js'

// What a thing does. Furniture from before B2075 has no `use` in items.js: it goes by its model.
const byPiece={sofa:'sit',armchair:'sit',chair:'sit',bed:'lie',tv:'watch',lamp:'light'}
export const useOf=t=>t==='saun'?'sauna':Object.hasOwn(catalog,t)?catalog[t].use||byPiece[catalog[t].piece||t]||'':''
export const modelOf=t=>catalog[t]?.piece||t
// A thing goes by what and where it is: moved elsewhere it is another one, so nobody hangs in the air where it was.
const cm=v=>Math.round((v||0)*100)||0
export const keyOf=o=>o.t+'@'+cm(o.x)+','+cm(o.z)+','+(cm(o.y)+(o.f||0)*400) // B2074: f, the floor it is on
export function parse(k){
  const m=typeof k==='string'&&k.length<60&&/^([a-z][a-z0-9-]{0,23})@(-?\d{1,4}),(-?\d{1,4}),(\d{1,4})$/i.exec(k)
  return m&&useOf(m[1])?{t:m[1],use:useOf(m[1])}:null
}
// The keys of a layout, as it is kept in the page or as it goes over the net (layout.js wire).
export function keysOf(layout){
  const out=new Set()
  for(const o of layout?.items||[])if(o?.t)out.add(keyOf(o))
  for(const o of layout?.more?.i||[])if(Array.isArray(o))out.add(keyOf({t:o[0],x:o[1],z:o[2],y:o[5],f:o[7]}))
  return out
}

// ---- The places at a thing: u to its right, v to its front, y how high the seat is, way: where one looks (0 to its front,
// half a turn towards the thing), pose: poses below.
const row=(us,v,y,pose='sit',way=0)=>us.map(u=>({u,v,y,way,pose})),back=Math.PI
const round=(n,r,v,y,pose)=>Array.from({length:n},(_,i)=>{const a=(i+.5)*2*Math.PI/n;return {u:Math.sin(a)*r,v:v+Math.cos(a)*r,y,way:a+Math.PI,pose}})
const places={
  sofa:row([-.42,.42],.08,.47),armchair:row([0],.08,.47),chair:row([0],.02,.5),
  barstool:row([0],.02,.83),beanbag:row([0],.1,.36,'lounge'),rocker:row([0],.02,.47),cornersofa:row([-.78,0,.7],.02,.46),officechair:row([0],.02,.5),bosschair:row([0],.04,.5),
  swingbench:row([-.34,.34],.02,.52),
  bed:row([-.34,.34],.08,.42,'lie'),singlebed:row([0],.08,.4,'lie'),bunk:[...row([0],.08,.46,'lie'),...row([0],.08,1.3,'lie')],taxibed:row([0],.04,.42,'lie'),canopybed:row([-.42,.42],.04,.55,'lie'),
  hammock:[{u:.05,v:0,y:.38,way:Math.PI/2,pose:'lie'}],lounger:row([0],.1,.3,'lounge'),
  bathtub:[{u:-.16,v:0,y:.2,way:Math.PI/2,pose:'bath'}],goldtub:[{u:-.1,v:0,y:.24,way:Math.PI/2,pose:'bath'}],shower:row([0],.02,.1,'wash'),hottub:round(4,.46,-.21,.42,'bath'),
  piano:row([0],.3,.45,'keys',back),kannel:row([0],.62,0,'strum',back),arcade:row([0],.78,0,'play',back),
  villageswing:row([-.42,.42],0,.34,'ride')
}
export const placesOf=t=>places[modelOf(t)]||[]
export const seated=new Set(['sit','lie','bath','sauna','play','keys','swing'])
// How a body is held: lean: how far it is laid back, thigh and shin: the legs from hanging down and from the thigh, arm.
export const poses={
  sit:{lean:0,thigh:1.53,shin:-1.52,arm:.5},lie:{lean:Math.PI/2,thigh:Math.PI/2,shin:0,arm:.08},lounge:{lean:.62,thigh:1.62,shin:-.32,arm:.3},bath:{lean:.42,thigh:1.35,shin:-.75,arm:.75},
  keys:{lean:0,thigh:1.5,shin:-1.45,arm:.95},sauna:{lean:-.12,thigh:1.53,shin:-1.52,arm:.6}
}
export const hip=.91,rise=.18 // where the legs begin on a figure, and how far that is over the seat
// The sauna of a floor plan is a thing too: four on its upper bench.
export function saunaOf(zone){
  const x0=zone.x-zone.w/2,n=Math.max(1,Math.min(4,Math.floor((zone.d-.3)/.62)))
  return {t:'saun',x:zone.x,z:zone.z,zone,f:zone.f||0,up:zone.y||0,spots:Array.from({length:n},(_,i)=>({x:x0+.38,z:zone.z+(i-(n-1)/2)*.62,y:.94+(zone.y||0),a:-Math.PI/2,pose:'sauna'}))}
}
export const saunaPlaces=4
// Where a place of an item is in the room; turn: the item's angle, up: how high it stands.
export function standAt(item,turn,up,spot){
  const c=Math.cos(turn),s=Math.sin(turn)
  return {x:item.x+spot.u*c+spot.v*s,z:item.z-spot.u*s+spot.v*c,y:(spot.pose==='strum'||spot.pose==='dart'?item.up||0:up)+spot.y,a:turn+spot.way+Math.PI,pose:spot.pose}
}
// Darts are thrown from the line, or from as far as the room lets one: the first of these that is free.
export const dartLines=[2.37,2.1,1.8,1.5,1.25]
export const dartSpot=v=>({u:0,v,y:0,way:back,pose:'dart'})

// ---- Switches. What each has: the words for its states, the first is off.
export const channels=['','Tõuksi Tõde uudised','Mullijaht','Vilksi parimad']
export const tunes=['','Chill house','Hard rock','Klassika','Akordionivalss','Viiulitants']
const steps={music:tunes.length,watch:channels.length,light:2,fire:2,pull:2,neon:2}
export const stepsOf=t=>t==='neon'?2:t==='kannel'||t==='piano'?0:steps[useOf(t)]||0
// A neon sign shines until somebody turns it off; all else is off until somebody turns it on.
export const first=t=>t==='neon'?1:0
export const valueOf=(state,k,t)=>state?.on[k]?.v??first(t)

// ---- One-moment things: a sound and a line all in the room get. n (the server's draw) says which line.
export const sayings={
  toast:['Sai hüppas välja. Peaaegu lakke.','Krõbe. Naaber ka teab nüüd.','Röster mõtles pikalt, aga tasus ära.'],
  coffee:['Kohv on nii kange, et lusikas seisab püsti.','Kohv valmis. Esmaspäev võib tulla.','Üks piimaga, üks ilma, üks alles jahtub.'],
  eat:['Võttis ühe. Keegi ei lugenud.','Maitsev. Teine kord võiks küsida ka.','Kilu vaatas vastu, aga ei vaielnud.'],
  tea:['Samovar sumiseb nagu vana trammimootor.','Tee on kuum. Jutt läheb pikaks.','Kolm suhkrut ja null kahetsust.'],
  drink:['Klaas kalja. Terviseks!','Limonaad mullidega. Mullijaht oleks kade.','Vesi jääga. Tark valik.','Kali on külm, seltskond soe.'],
  feed:['Kalad tulid kõik korraga. Aardekirst jäi valveta.','Suur kollane sai jälle kõige rohkem.','Helbed kadusid kolme sekundiga.'],
  pet:['Nurr. Või oli see külmkapp?','Pehme. Väga pehme.','Vaatab otsa, nagu teaks midagi.'],
  clock:['Kuku!','Kägu tuli, vaatas ringi ja läks tagasi.','Kuku! Kell käib viis minutit ees, nagu alati.'],
  press:['Midagi ei juhtunud. Vist.','Kuskil Lasnamäel kustus üks tuli.','Printer ütles: paber on otsas.','Palun ära vajuta uuesti.','Lift tuli üles. Tühjalt.'],
  open:['Seifis on kviitung seifi ostu kohta.','Kood oli uksel. Sees on teine kood.','Tühi, aga väga turvaliselt.'],
  wash:['Läks sisse kaks sokki, välja tuli üks.','Tsentrifuug! Hoia tassist kinni.','Pesu puhas. Sokk kadunud.'],
  mirror:['Täna on hea päev. Peegel kinnitab.','Peegel ei valeta. Lambid natuke.','Soeng peab, nägu ka.'],
  cook:['Vorst on ühelt poolt valmis.','Šašlõkk särises ja naaber tuli rõdule.','Suits läks õiges suunas.'],
  harvest:['Üks tomat, päikesest soe.','Kurk krõmpsus nii, et kõik kuulsid.','Tomat jäi särgile.'],
  bell:['Tilin-tilin! Tõuks on seinal, aga hing sõidab.','Kell töötab. Aku ei tööta.'],
  leil:['Tsss! Leil tuli.','Üks kulp veel ja aitab. Või kaks.','Kes lavalt alla tuleb, see peseb nõud.']
}
const pokes=new Set(['toast','coffee','eat','tea','drink','feed','pet','clock','press','open','wash','mirror','cook','harvest','bell'])
export const pokeOf=t=>{const u=useOf(t);return u==='sauna'?'leil':pokes.has(u)?u:''}
export const lineOf=(k,n)=>{const l=sayings[pokeOf(parse(k)?.t)]||[''];return l[(n>>>0)%l.length]}
export const words={toast:'Rösti saia',coffee:'Tee kohvi',eat:'Võta üks',tea:'Vala teed',drink:'Võta juua',feed:'Toida kalu',pet:'Tee pai',clock:'Kuula käokella',press:'Vajuta',open:'Ava seif',wash:'Pane pesu käima',mirror:'Vaata peeglisse',
  cook:'Pööra liha',harvest:'Korja küps',bell:'Helista kella'}
export const takes={sit:'Istu',lie:'Heida pikali',bath:'Mine sisse',sauna:'Istu lavale',play:'Mängi',keys:'Mängi klaverit',strum:'Mängi kannelt',dart:'Viska nooli',ride:'Astu kiigele',wash:'Mine duši alla'}
export const takeWord=t=>modelOf(t)==='dartboard'?takes.dart:takes[placesOf(t)[0]?.pose==='lounge'?'lie':placesOf(t)[0]?.pose]||takes.sit

// ---- Darts: x, y from the middle of the board, 1 is the outer edge of the double ring.
export const sectors=[20,1,18,4,13,6,10,15,2,17,3,19,7,16,8,11,14,9,12,5]
export function points(x,y){
  const r=Math.hypot(x,y)
  if(r>1)return 0
  if(r<=.0374)return 50
  if(r<=.0935)return 25
  const n=sectors[((Math.round(Math.atan2(x,y)/(Math.PI/10))%20)+20)%20]
  return n*(r>.953?2:r>.582&&r<.629?3:1)
}
// Where the hand points at t seconds: it sways over the board and passes its middle now and then.
export const aim=t=>({x:.62*Math.sin(t*1.7)*Math.cos(t*.43)+.06*Math.sin(t*7.1),y:.62*Math.sin(t*1.27+1)*Math.cos(t*.31)+.06*Math.sin(t*6.3+2)})
export const board={r:.26,y:.45,z:.026,shots:3,best:5}

// ---- What a neon sign says. As the other texts players write (server/state.mjs playerName), and only signs the tubes have.
export const neonMost=14
export const neonText=s=>typeof s==='string'?[...s.normalize('NFC').replace(/\p{C}/gu,' ').replace(/[^\p{Script=Latin}\p{N} .,!?&+'’:;()\-–♥★]/gu,'').replace(/\s+/g,' ').trim()].slice(0,neonMost).join('').trim():''

// ---- The state and what may be done to it.
export const empty=()=>({users:{},on:{},music:null,darts:{}})
export const mostOn=80,mostBoards=8
const capacity=t=>t==='saun'?saunaPlaces:modelOf(t)==='dartboard'?1:placesOf(t).length
// who: {id, name}. Answers {ok}, {why} (a word for the player) or {poke}; the state is changed in place.
export function act(state,who,o,now,rand=Math.random){
  if(!o||typeof o!=='object')return {}
  const mine=state.users[who.id]
  if(o.free===true){if(!mine)return {};gone(state,who.id);return {ok:true}}
  if(o.take&&typeof o.take==='object'){
    const {k,n}=o.take,q=parse(k)
    if(!q||!Number.isInteger(n)||n<0||n>=capacity(q.t))return {why:'Siia ei saa'}
    for(const [id,u] of Object.entries(state.users))if(id!==String(who.id)&&u.k===k&&u.n===n)return {why:q.use==='dart'?'Praegu viskab keegi teine':'See koht on juba võetud'}
    if(q.use==='dart'&&!state.darts[k]&&Object.keys(state.darts).length>=mostBoards)return {why:'Siia ei saa'}
    gone(state,who.id);state.users[who.id]={k,n,at:now}
    if(q.use==='dart'){const d=state.darts[k]||={best:[]};Object.assign(d,{who:who.id,name:who.name||'',shots:[]})}
    return {ok:true}
  }
  if(o.set&&typeof o.set==='object'){
    const {k,v}=o.set,q=parse(k),n=q?stepsOf(q.t):0
    if(!n||!Number.isInteger(v)||v<0||v>=n)return {}
    if(q.use==='music'){state.music=v?{v,k,at:now}:null;return {ok:true}}
    if(!(k in state.on)&&Object.keys(state.on).length>=mostOn)return {}
    state.on[k]={v,at:now};return {ok:true}
  }
  if(typeof o.poke==='string'){
    const q=parse(o.poke);if(!q||!pokeOf(q.t))return {}
    return {poke:{k:o.poke,by:who.id,n:Math.floor(rand()*1000)}}
  }
  if(o.dart&&typeof o.dart==='object'){
    const {x,y}=o.dart,d=mine&&parse(mine.k)?.use==='dart'?state.darts[mine.k]:null
    if(!d||!Number.isFinite(x)||!Number.isFinite(y)||Math.abs(x)>2||Math.abs(y)>2)return {}
    if(d.shots.length>=board.shots)d.shots=[]
    const X=Math.round(x*1000)/1000,Y=Math.round(y*1000)/1000;d.shots.push([X,Y,points(X,Y)])
    if(d.shots.length===board.shots){
      const n=d.shots.reduce((s,q)=>s+q[2],0),name=who.name||'Külaline',was=d.best.find(b=>b.name===name)
      if(!was)d.best.push({name,n});else if(n>was.n)was.n=n
      d.best.sort((a,b)=>b.n-a.n);d.best.length=Math.min(d.best.length,board.best)
    }
    return {ok:true}
  }
  return {}
}
// Somebody has left the thing, or the home.
export function gone(state,id){
  const u=state.users[id];if(!u)return false
  delete state.users[id];const d=state.darts[u.k];if(d&&String(d.who)===String(id))d.who=null
  return true
}
// The furniture has changed: what is not there any more serves nobody. keys: keysOf. Answers whether anything went.
export function prune(state,keys){
  const there=k=>k.startsWith('saun@')||keys.has(k);let did=false
  for(const [id,u] of Object.entries(state.users))if(!there(u.k)){gone(state,id);did=true}
  for(const list of [state.on,state.darts])for(const k of Object.keys(list))if(!there(k)){delete list[k];did=true}
  if(state.music&&!there(state.music.k)){state.music=null;did=true}
  return did
}
export const idle=s=>!Object.keys(s.users).length&&!Object.keys(s.on).length&&!s.music&&!Object.keys(s.darts).length

// ---- The cups on a trophy shelf: what its owner has reached on the leaderboards (scores-rules.js), the best places first.
export const metals=['kuld','hõbe','pronks','sinine']
export const metal=rank=>rank===1?0:rank<=3?1:rank<=10?2:3
export const mostCups=15
