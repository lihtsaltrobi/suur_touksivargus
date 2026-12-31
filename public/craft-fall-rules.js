// B2332: a helicopter or a plane that crashed: what the page that flew it tells of it, and its body for the compiled physics. Pure: craft-fall.js.
import {airLook,frames,plane,jet} from './plane-rules.js'

const round=(n,k=100)=>Math.round(n*k)/k,num=(n,most)=>Number.isFinite(n)&&Math.abs(n)<=most
// s: LIES seconds it lies there, then it is taken away, unless somebody stands by it (NEAR m) until LAST.
export const LIES=45,LAST=120,NEAR=40
// What goes with the wreck event: k its mark (plane-rules.js; 0 a helicopter), t and c the make and colour of one of somebody's own, i its key in the
// city's state, a the heading, p and r pitch and roll, v how it went, w how it turned.
export const told=({k=0,t,c,i,a,p=0,r=0,v,w=0})=>({k,...t&&{t,c},...i&&{i},a:round(a),p:round(p),r:round(r),v:v.map(n=>round(n)),w:round(w)})
export const valid=f=>!!f&&typeof f==='object'&&(f.k===0||f.k===1||f.k===2||!!airLook(f.k))&&num(f.a,100)&&num(f.p,2)&&num(f.r,2)&&num(f.w,6)&&
  Array.isArray(f.v)&&f.v.length===3&&f.v.every(n=>num(n,160))&&(f.t===undefined||typeof f.t==='string'&&/^[a-z0-9]{2,8}$/.test(f.t)&&Number.isInteger(f.c)&&f.c>=0&&f.c<=0xffffff)&&
  (f.i===undefined||typeof f.i==='string'&&f.i.length<60&&f.i.startsWith('craft:'))
const pairs=(...l)=>l.flatMap(([x,y,z])=>x?[[-x,y,z],[x,y,z]]:[[0,y,z]])
const shape=(com,size,high,kg,points)=>({com,size,high,kg,half:[size[0]/2,high/2,size[1]/2],points:points.map(([x,y,z])=>[x,y-com,z])})
// The points it can touch with, its nose at −z and its wheels or skids at 0; size and high: the hull one walks into.
const helicopter=shape(1.15,[2,5.2],2.5,1100,pairs([1.05,0,-1.5],[1.05,0,1.5],[.85,2.35,-1.2],[.85,2.35,1.1],[.5,1,-2.5],[0,1.5,5.2],[0,2.7,5.3],[.6,1.7,4.9]))
function winged({wing,wingY=.95,half=.6,long=3.7},kg){
  const top=wingY+half*1.1
  return shape(Math.max(.9,wingY*.8),[half*2,long*1.7],Math.max(1.5,top),kg,pairs([half*1.5,0,long*.12],[0,0,-long*.6],[half*.9,wingY*.45,-long*.85],[half*.9,wingY*.45,long*.5],[wing,wingY,0],[half*.8,top,-long*.4],[half*.8,top,long*.4],[long*.32,wingY,long*.95],[0,top+long*.28,long*.98]))
}
const forms=new Map()
export function formOf(k){
  let f=forms.get(k);if(f)return f
  const air=airLook(k)
  f=k===0?helicopter:air?winged(frames[air.kind],{small:1600,prop:18000,jet:42000,freighter:45000}[air.kind]):winged(k===2?jet:plane,k===2?5200:900)
  forms.set(k,f);return f
}
// Turned by its heading, pitch and roll, in that order (three.js 'YXZ').
export function turnOf(a,p,r){
  const [sy,cy,sx,cx,sz,cz]=[a,p,r].flatMap(n=>[Math.sin(n/2),Math.cos(n/2)])
  return [cy*sx*cz+sy*cx*sz,sy*cx*cz-cy*sx*sz,cy*cx*sz-sy*sx*cz,cy*cx*cz+sy*sx*sz]
}
// A wreck slides no faster than this over the ground (m/s): a jet's own speed would carry it through a street and a half.
export const FAST=38
export function slowed([x,y,z]){const s=Math.hypot(x,z),k=s>FAST?FAST/s:1;return [x*k,Math.max(-FAST,Math.min(12,y)),z*k]}
