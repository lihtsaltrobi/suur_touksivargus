// B876: the shared state of the running game and the hooks feature modules
// register, so a new feature lives in its own module instead of in main.js.
// The objects main.js builds at startup (p, stats, w, net, town, scene, ui…)
// are live exports: share() fills them in, modules use them at call time,
// never at import time. Mutable state the features pass around lives on G.
import {knocked} from './fists.js'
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
  vy:0,grounded:true,air:0,wall:null,kick:0,push:null,
  // Camera tilt, the free look from a vehicle, the right offset at the crosshair, screen shake.
  pitch:.126,vehicleLook:0,aimSide:0,shake:0,
  // Weapon: chosen slot, trigger and aim buttons, zoom 0…1, heat, recoil still to settle, sight line.
  selected:0,fireHeld:false,aimHeld:false,zoom:0,heat:0,kicked:0,lastShot:-1,sight:{y:0,drop:0},
  elapsed:0,action:undefined,trained:false,leader:undefined,venueDoor:undefined,objective:undefined,minutes:0,
  keys:new Set(),actors:new Map(),parked:new Map(),blocks:new Map(),chases:new Map(),reactions:new Map(),
}
// Each list runs in ascending order; equal orders keep registration order.
const hooks={key:[],frame:[],ui:[],event:[],prompt:[],setup:[]},api={}
function add(list,order,fn){list.push({order,fn,n:list.length});list.sort((a,b)=>a.order-b.order||a.n-b.n)}
// onKey(order, e=>stop): keydown chain; return true to stop it.
export const onKey=(order,fn)=>add(hooks.key,order,fn)
// onFrame(order, dt=>{}): every animation frame.
export const onFrame=(order,fn)=>add(hooks.frame,order,fn)
// onUi(order, ()=>{}): the slower HUD tick, about 11 times a second.
export const onUi=(order,fn)=>add(hooks.ui,order,fn)
// onEvent(order, (e,by)=>stop): every room event from net; return true to stop.
export const onEvent=(order,fn)=>add(hooks.event,order,fn)
// onPrompt(order, ()=>shown): the E/F prompt chain in the city; return true once one is shown.
export const onPrompt=(order,fn)=>add(hooks.prompt,order,fn)
// onSetup(fn): once, after main.js has built the world and before the first frame.
export const onSetup=fn=>add(hooks.setup,0,fn)
// testApi({...}): entries for window.test, which exists only with ?test.
export const testApi=o=>Object.assign(api,o)
const chain=(list,...args)=>{for(const h of list)if(h.fn(...args))return true;return false}
export const runKey=e=>chain(hooks.key,e)
export const runEvent=(e,by)=>chain(hooks.event,e,by)
export const runPrompt=()=>chain(hooks.prompt)
// Shows a prompt from an onPrompt hook and stops the chain.
export const ask=(key,label,fn)=>{w.prompt(key,label,fn);return true}
export const runFrame=dt=>{for(const h of hooks.frame)h.fn(dt)}
export const runUi=()=>{for(const h of hooks.ui)h.fn()}
export const runSetup=()=>{for(const h of hooks.setup)h.fn()}
export const testObject=()=>api
// B915: a deed for the statistics and reputation (stats.js): deed('hitch') or
// deed('floored',{name}). It rides w.events, so pure modules may call it too.
export const deed=(kind,o={})=>w?.events.dispatchEvent(new CustomEvent('deed',{detail:{kind,...o}}))

// Small helpers nearly every feature needs.
export const distance=(q,u=p)=>Math.hypot(q.x-u.x,q.z-u.z)
export const floor=(x,z)=>p.room==='city'?town.height(x,z):0
export const roof=(b,x,z)=>b.roofAt?.(x,z)??b.h
// Knocked down: the fall lasts 1.65 s, a B869 knockout longer, a death (B940) until the respawn.
export const down=()=>p.dead>0||p.fall&&net.now()-p.fall<1650||knocked(p,net.now())
