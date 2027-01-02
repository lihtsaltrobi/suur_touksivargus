// B876: the shared state of the running game and the hooks feature modules
// register, so a new feature lives in its own module instead of in main.js.
// The objects main.js builds at startup (p, stats, w, net, town, scene, ui…)
// are live exports: share() fills them in, modules use them at call time,
// never at import time. Mutable state the features pass around lives on G.
import {DirectionKeys} from './direction-keys.js'
import {knocked} from './fists.js'
import {usual} from './slices-rules.js'
import {judge,sides,TIMED,EVERY} from './turn-rules.js'
import {seldom,pause,paced,watch} from './rest-rules.js'
export {seldom,afar,inTime} from './rest-rules.js'
import {showsCity,asOutdoors} from './live-room.js'
export let p,stats,w,net,town,spawn,scene,camera,renderer,canvas,outside,plugins,ui,wreck,
  bubbles,drawTags,damageMarks,comments,skids,cab,help,jobs,fares,phoneApp,seats,slope,acts,talk,thrown,copter,pad,touch,cover,witness
export function share(o){
  ({p=p,stats=stats,w=w,net=net,town=town,spawn=spawn,scene=scene,camera=camera,renderer=renderer,canvas=canvas,
    outside=outside,plugins=plugins,ui=ui,wreck=wreck,bubbles=bubbles,drawTags=drawTags,damageMarks=damageMarks,
    comments=comments,skids=skids,cab=cab,help=help,jobs=jobs,fares=fares,phoneApp=phoneApp,seats=seats,slope=slope,
    acts=acts,talk=talk,thrown=thrown,copter=copter,pad=pad,touch=touch,cover=cover,witness=witness}=o)
}
export const G={
  walls:[],props:[],rides:[],officers:[],rideId:'',bodies:[],rescue:null,passenger:null,
  // Body: vertical speed, footing, time in the air, the wall ahead, the wall-jump kick, a shove.
  vy:0,grounded:true,air:0,hit:0,wall:null,kick:0,push:null,
  // Camera tilt, the free look from a vehicle, the right offset at the crosshair, screen shake.
  pitch:.126,vehicleLook:0,aimSide:0,shake:0,
  // Weapon: chosen slot, trigger and aim buttons, zoom 0…1, heat, recoil still to settle, sight line.
  selected:0,fireHeld:false,aimHeld:false,zoom:0,heat:0,kicked:0,lastShot:-1,sight:{y:0,drop:0},
  elapsed:0,action:undefined,indoor:null,trained:false,leader:undefined,venueDoor:undefined,objective:undefined,minutes:0,
  // B2290: the line of the task (goal-lines.js). id: what it is about, a key of `about` in goal-rules.js; every module says its line
  // through this, so that a press on it can tell what it is. What a nearer matter takes the place of waits as `under` in ☰.
  goalId:'',under:'',underId:'',
  goal(id,text){
    if(!text)return
    if(G.objective&&G.goalId!==id){G.under=G.objective;G.underId=G.goalId}
    G.objective=text;G.goalId=id
  },
  promptAt:0, // B1837: when the prompts are looked for again (main.js, ms); 0 on the next frame
  quality:0, // B1475: the sharpness tier (quality.js, 0 the full picture), for the street crowd's cap (throng.js)
  keys:new DirectionKeys(),actors:new Map(),parked:new Map(),blocks:new Map(),chases:new Map(),reactions:new Map(),
  rolled:new Map(), // B1809: the cars rolling on without a driver (rollaway.js), by the id of who jumped out ('me' too): {o,r}
}
// B1982: the players by the names their figures have in G.actors ('me' and the ids), and all of them in one list: some thirty
// hooks ask in every picture, and each made a list or a map of its own. everybody()'s list is filled anew by each call:
// go through it at once and keep it not.
let lastAt=0
export function playerOf(id){
  if(id==='me')return p
  const list=w.others,n=list.length
  if(lastAt>=n)lastAt=0
  // The figures stand in about the order of the players: the next one is mostly the one asked for next.
  for(let k=0;k<n;k++){const q=list[lastAt];if(q.id===id)return q;if(++lastAt===n)lastAt=0}
}
const all=[]
export function everybody(){
  const list=w.others,n=list?list.length:0
  all.length=n+1;all[0]=p
  for(let i=0;i<n;i++)all[i+1]=list[i]
  return all
}
// Each list runs in ascending order; equal orders keep registration order.
const hooks={key:[],frame:[],ui:[],afterUi:[],event:[],prompt:[],setup:[],drawn:[]},api={}
// B1372: where a hook was registered (file:line), read once so an error can name it.
const where=()=>(new Error().stack||'').split('\n').find(l=>/\.m?js/.test(l)&&!/\/game\.js/.test(l))?.trim().replace(/^at\s+/,'').replace(/^.*\//,'').replace(/\)$/,'')||'?'
// at: the registering file:line, also for named handlers, so tests can check the chain order (B1379).
function add(list,order,fn,how){const at=where(),h={turn:how?.turn||false,split:how?.split||false,between:how?.between,side:list.length&1,left:false,owed:0,cost:0,order,fn,n:list.length,src:fn.name?fn.name+' '+at:at,at,fails:0,errors:0,quiet:0,off:false,i:-1};list.push(h);list.sort((a,b)=>a.order-b.order||a.n-b.n);if(list===hooks.frame)row=null;return h}
// onKey(order, e=>stop): keydown chain; return true to stop it.
export const onKey=(order,fn)=>add(hooks.key,order,fn)
// onFrame(order, dt=>{}): every animation frame. B1982: {turn:true} (or a function that says
// whether now): where the computer cannot hold sixty pictures a second
// (turn-rules.js) every second one is enough, with the time of both: for what looks, counts, fades or decides, and sets
// nothing near the camera in its place. between: dt=>{} runs in the pictures between.
// B1982: one that finds it has nothing to do where the player is returns `seldom` (rest-rules.js), afar(metres, reach) or inTime(seconds),
// and is then left out for some ten pictures: until the room, the minigame or the ride changes, a key is pressed, the player is put elsewhere,
// or somebody calls the wake() that onFrame gives back.
const here=()=>({w,p}) // B2074: live-room.js
export const onFrame=(order,fn,how)=>{const h=add(hooks.frame,order,fn,how);if(showsCity(h.at,order))h.fn=asOutdoors(fn,here);return ()=>{const i=h.i;if(row&&i>=0&&row[i]===h)naps[i]=0}}
// onUi(order, ()=>{}): the slower HUD tick, about 11 times a second.
export const onUi=(order,fn)=>add(hooks.ui,order,fn)
// B1339: expensive map drawing runs once on the frame after the HUD.
// A frame step is at most 75 ms, shorter than the HUD interval of 90 ms.
export const afterUi=(order,fn)=>add(hooks.afterUi,order,fn)
// B1307: onDrawn(order, ()=>{}): right after the city is drawn to the screen, while that frame can still be read.
export const onDrawn=(order,fn)=>add(hooks.drawn,order,fn)
// onEvent(order, (e,by)=>stop): every room event from net; return true to stop.
export const onEvent=(order,fn)=>add(hooks.event,order,fn)
// onPrompt(order, ()=>shown): the E/F prompt chain in the city; return true once one is shown.
export const onPrompt=(order,fn)=>add(hooks.prompt,order,fn)
// onSetup(fn): once, after main.js has built the world and before the first frame.
export const onSetup=fn=>add(hooks.setup,0,fn)
// testApi({...}): entries for window.test, which exists only with ?test.
export const testApi=o=>Object.assign(api,o)
// B1372: a hook that throws is skipped for that call, so one broken feature can't
// stop the frame loop or swallow every key. Its first error is logged, then at most
// one line per 5 s; after LIMIT throws in a row it is switched off with one warning.
export const LIMIT=60
const health={failed:0,disabled:0}
function fail(h,e){
  if(!h.errors++)health.failed++
  const t=performance.now()
  if(t>=h.quiet){h.quiet=t+5000;console.error(`hook ${h.order} (${h.src}) threw${h.errors>1?` (${h.errors} times)`:''}:`,e)}
  if(++h.fails>=LIMIT){h.off=true;health.disabled++;console.warn(`hook ${h.order} (${h.src}) disabled after ${LIMIT} errors in a row`)}
}
// Fixed arity and index loops: no allocation per frame. A throw counts as "not handled".
function call(h,a,b){try{const r=h.fn(a,b);h.fails=0;return r}catch(e){fail(h,e);return false}}
const chain=(list,a,b)=>{for(let i=0;i<list.length;i++){const h=list[i];if(!h.off&&call(h,a,b))return true}return false}
// B1982: one try round them all, gone on with after the one that threw: some 400 hooks run in every frame.
function each(list,a){
  for(let i=0;i<list.length;i++)try{
    for(;i<list.length;i++){const h=list[i];if(!h.off){h.fn(a);if(h.fails)h.fails=0}}
  }catch(e){fail(list[i],e)}
}
// B1982: the hooks of a frame, those with a turn only in theirs. What a hook has not been told of yet is owed to it.
const taking=judge(),beat={n:0,on:false,forced:null,saves:0,timing:0,step:0,took:[0,0]}
const cost=(h,t)=>{const took=Math.min(8,performance.now()-t);h.cost+=(took-h.cost)*(h.cost?.15:1)}
// What the way through them all needs lies side by side: some 400 objects from all over the memory cost more than most hooks.
// naps: pictures a hook is still left out for; fns: those that are simply called, null where there is more to it.
let row=null,naps=null,fns=null
const moved=watch()
function lay(){
  row=hooks.frame.slice();naps=new Uint8Array(row.length)
  fns=row.map((h,i)=>{h.i=i;return h.turn||h.split||h.off||h.fails?null:h.fn})
}
function frames(dt){
  if(!row)lay()
  const list=row,nap=naps,plain=fns,on=beat.on,side=beat.n&1,timed=beat.timing>0,n=list.length
  if(moved(p,w?.game,G,town?.changes))nap.fill(0)
  paced(dt)
  for(let i=0;i<n;i++)try{
    for(;i<n;i++){
      if(nap[i]){nap[i]--;continue}
      const f=plain[i]
      if(f){if(f(dt)===seldom)nap[i]=pause(i);continue}
      const h=list[i];if(h.off)continue
      let r
      if(!h.turn){
        if(timed&&h.split){const t=performance.now();r=h.fn(dt);cost(h,t)}else r=h.fn(dt)
      }
      else{
        h.owed+=dt
        if(on&&h.side!==side&&!h.left&&(h.turn===true||h.turn())){h.left=true;h.between?.(dt);continue} // left: never two in a row, whichever side it is given
        const all=h.owed;h.owed=0;h.left=false
        if(timed){const t=performance.now();r=h.fn(all);cost(h,t)}
        else r=h.fn(all)
      }
      if(r===seldom)nap[i]=pause(i)
      if(h.fails){h.fails=0;if(!h.turn&&!h.split)plain[i]=h.fn}
    }
  }catch(e){plain[i]=null;fail(list[i],e)}
}
// Before the hooks: whether they take turns in this picture, and which picture has which of them.
function deal(dt){
  beat.n++
  const slow=taking.step(G.slow&&G.slow!==1?taking.pace:dt*1000,G.worked||0,beat.on?beat.saves:0),was=beat.on
  beat.on=beat.forced??slow
  if(!beat.on){beat.step=0;return}
  if(!was)beat.step=0
  const k=beat.step++%EVERY
  beat.timing=Math.max(0,TIMED-k)
  if(k!==TIMED)return
  const list=hooks.frame.filter(h=>h.turn&&!h.off),takes=list.map(h=>h.cost)
  sides(takes).forEach((s,i)=>{list[i].side=s});beat.saves=takes.reduce((a,b)=>a+b,0)/2+hooks.frame.reduce((a,h)=>a+(h.split&&!h.off?h.cost:0),0)
}
export const turning=()=>beat.on // whether they do now
testApi({turns:{get on(){return beat.on},get pace(){return taking.pace},get saves(){return beat.saves},get took(){return beat.took},force(on){beat.forced=on??null},
  list:()=>hooks.frame.filter(h=>h.turn||h.split).map(({at,order,side,cost})=>({at,order,side,cost}))}})
testApi({hooks:{get failed(){return health.failed},get disabled(){return health.disabled},get resting(){return naps?naps.reduce((n,k)=>n+(k>0),0):0}, // left out of the next picture
  rests:()=>row?.map((h,i)=>({at:h.at,order:h.order,left:naps[i]}))??[],
  chain:kind=>hooks[kind].map(({order,at,fn})=>({order,at,fn}))}})
export const runKey=e=>{G.promptAt=0;if(!e?.repeat)naps?.fill(0);return chain(hooks.key,e)}
export const runEvent=(e,by)=>chain(hooks.event,e,by)
// B1982: some 160 questions, all in one picture a dozen times a second: 1.3 ms of it on a console, now and then 5. So a round may be asked in
// `parts`, one a picture. anew: from the first one, whatever was under way. True once the round is over: one has answered, or none has.
let askedTo=0
export const asking=()=>askedTo>0
export function runPrompt(parts=1,anew=false){
  const list=hooks.prompt,n=list.length;let i=anew?0:askedTo
  for(const end=parts>1?Math.min(n,i+Math.ceil(n/parts)):n;i<end;i++){const h=list[i];if(!h.off&&call(h)){askedTo=0;return true}}
  askedTo=i<n?i:0;return !askedTo
}
// Shows a prompt from an onPrompt hook and stops the chain. brief (B1759): it would stand there for the whole ride, so the
// HUD fades it after a few seconds (hud-rules.js hints); the key works on.
export const ask=(key,label,fn,brief)=>{w.prompt(key,label,fn,brief);return true}
// B2457: does what the hint on the screen says; done hears its words (tried.js).
export const hinted={done:null}
export function doHint(){const a=G.action;if(!a)return;hinted.done?.(a.label);return a.fn()}
let pendingUi=false
export const mapDue=()=>pendingUi // B1982: the small map is drawn at the end of this frame
let mapTakes
export const mapCost=()=>pendingUi?mapTakes||0:0 // ms it will take of it
export function runFrame(dt){
  deal(dt)
  const t=performance.now();frames(dt);beat.took[beat.n&1]=performance.now()-t
  G.keys.endFrame()
  if(pendingUi){const t=performance.now();pendingUi=false;each(hooks.afterUi);mapTakes=usual(mapTakes,performance.now()-t)}
}
// B1982: the same, without turns, as far as over(ms) allows, which says whether that much more is too much: false while hooks are left for
// the next call. A long hook (the town's traffic, the small map) is not begun late in a frame it would run out of: what it
// usually takes is asked for first. What was pressed since it began stays for the next frame, whose hooks have not seen it.
const long=1.5
let reached=-1,pressed=[]
export function runSome(dt,over){ // over(need,now): now: performance.now(), where it is at hand
  const list=hooks.frame
  let t=performance.now() // B1982: read once between two hooks: the end of the one is the beginning of the next
  if(reached<0){reached=0;pressed=[...G.keys.taps||[]]}
  while(reached<list.length){
    const h=list[reached]
    if(!h.off){
      if(h.takes>long&&over(h.takes,t))return false
      const all=h.owed+dt;h.owed=0;call(h,all);const end=performance.now();h.takes=usual(h.takes,end-t);t=end
    }
    if(++reached<list.length&&over(0,t))return false
  }
  if(pendingUi&&mapTakes>long&&over(mapTakes))return false
  reached=-1
  for(const k of pressed)G.keys.taps?.delete(k)
  if(pendingUi){const t=performance.now();pendingUi=false;each(hooks.afterUi);mapTakes=usual(mapTakes,performance.now()-t)}
  return true
}
export function runUi(){
  each(hooks.ui)
  pendingUi=true
}
export const runSetup=()=>each(hooks.setup)
export const runDrawn=()=>each(hooks.drawn)
export const testObject=()=>api
// B915: a deed for the statistics and reputation (stats.js): deed('hitch') or
// deed('floored',{name}). It rides w.events, so pure modules may call it too.
export const deed=(kind,o={})=>w?.events.dispatchEvent(new CustomEvent('deed',{detail:{kind,...o}}))

// Small helpers nearly every feature needs.
export const distance=(q,u=p)=>Math.hypot(q.x-u.x,q.z-u.z)
// y: the height it stands at now, so a deck overhead is not stepped onto (B1419).
// B1529: in a room standing in its house (interiors.js) its own floor, and the ramp up to it at the door.
export const floor=(x,z,y)=>p.room==='city'?G.indoor?.floor(x,z)??town.height(x,z,y):w.game?.floor?.(x,z,y??p.y)??0
// B1732: the ground under somebody who mostly stands still (o: any object of theirs), asked for again only when they or
// the ground have moved (town.ground counts that): the same answer as town.height(x,z).
const stood=new WeakMap()
export function groundUnder(o,x,z){
  let q=stood.get(o)
  if(!q)stood.set(o,q={x:NaN,z:NaN,ground:-1,y:0})
  if(q.x!==x||q.z!==z||q.ground!==town.ground){q.y=town.height(x,z);q.x=x;q.z=z;q.ground=town.ground}
  return q.y
}
export const roof=(b,x,z)=>b.roofAt?.(x,z)??b.h
// Knocked down: the fall lasts 1.65 s, a B869 knockout longer, a death (B940) until the respawn.
export const down=()=>p.dead>0||p.fall&&net.now()-p.fall<1650||knocked(p,net.now())
