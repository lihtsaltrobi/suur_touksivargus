// B876: the shared state of the running game and the hooks feature modules
// register, so a new feature lives in its own module instead of in main.js.
// The objects main.js builds at startup (p, stats, w, net, town, scene, ui…)
// are live exports: share() fills them in, modules use them at call time,
// never at import time. Mutable state the features pass around lives on G.
import {DirectionKeys} from './direction-keys.js'
import {knocked} from './fists.js'
import {usual} from './slices-rules.js'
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
  promptAt:0, // B1837: when the prompts are looked for again (main.js, ms); 0 on the next frame
  quality:0, // B1475: the sharpness tier (quality.js, 0 the full picture), for the street crowd's cap (throng.js)
  keys:new DirectionKeys(),actors:new Map(),parked:new Map(),blocks:new Map(),chases:new Map(),reactions:new Map(),
  rolled:new Map(), // B1809: the cars rolling on without a driver (rollaway.js), by the id of who jumped out ('me' too): {o,r}
}
// Each list runs in ascending order; equal orders keep registration order.
const hooks={key:[],frame:[],ui:[],afterUi:[],event:[],prompt:[],setup:[],drawn:[]},api={}
// B1372: where a hook was registered (file:line), read once so an error can name it.
const where=()=>(new Error().stack||'').split('\n').find(l=>/\.m?js/.test(l)&&!/\/game\.js/.test(l))?.trim().replace(/^at\s+/,'').replace(/^.*\//,'').replace(/\)$/,'')||'?'
// at: the registering file:line, also for named handlers, so tests can check the chain order (B1379).
function add(list,order,fn){const at=where();list.push({order,fn,n:list.length,src:fn.name?fn.name+' '+at:at,at,fails:0,errors:0,quiet:0,off:false});list.sort((a,b)=>a.order-b.order||a.n-b.n)}
// onKey(order, e=>stop): keydown chain; return true to stop it.
export const onKey=(order,fn)=>add(hooks.key,order,fn)
// onFrame(order, dt=>{}): every animation frame.
export const onFrame=(order,fn)=>add(hooks.frame,order,fn)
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
testApi({hooks:{get failed(){return health.failed},get disabled(){return health.disabled},
  chain:kind=>hooks[kind].map(({order,at,fn})=>({order,at,fn}))}})
export const runKey=e=>{G.promptAt=0;return chain(hooks.key,e)}
export const runEvent=(e,by)=>chain(hooks.event,e,by)
export const runPrompt=()=>chain(hooks.prompt)
// Shows a prompt from an onPrompt hook and stops the chain. brief (B1759): it would stand there for the whole ride, so the
// HUD fades it after a few seconds (hud-rules.js hints); the key works on.
export const ask=(key,label,fn,brief)=>{w.prompt(key,label,fn,brief);return true}
let pendingUi=false
export const mapDue=()=>pendingUi // B1982: the small map is drawn at the end of this frame
export function runFrame(dt){
  each(hooks.frame,dt)
  G.keys.endFrame()
  if(pendingUi){pendingUi=false;each(hooks.afterUi)}
}
// B1982: the same, as far as over(ms) allows, which says whether that much more is too much: false while hooks are left for
// the next call. A long hook (the town's traffic, the small map) is not begun late in a frame it would run out of: what it
// usually takes is asked for first. What was pressed since it began stays for the next frame, whose hooks have not seen it.
const long=1.5
let reached=-1,pressed=[],mapTakes
export function runSome(dt,over){ // over(need,now): now: performance.now(), where it is at hand
  const list=hooks.frame
  let t=performance.now() // B1982: read once between two hooks: the end of the one is the beginning of the next
  if(reached<0){reached=0;pressed=[...G.keys.taps||[]]}
  while(reached<list.length){
    const h=list[reached]
    if(!h.off){
      if(h.takes>long&&over(h.takes,t))return false
      call(h,dt);const end=performance.now();h.takes=usual(h.takes,end-t);t=end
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
