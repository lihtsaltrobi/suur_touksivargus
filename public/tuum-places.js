// tuum-places.js (B2296, docs/tuum.md): with ?tuum=1 the position, quaternion and scale of every thing keep their numbers in one long
// row of memory, ten to a thing, instead of on the objects themselves. For the game they are the same Vector3 and Quaternion. While a
// thing is in no scene its ten numbers lie on a loose page; tuum-scene.js moves them into the core's memory when it comes into the scene,
// so the core sees at once where everything is and nobody has to go through the objects to ask.
// They must be there from the thing's birth: an object changed into this later is many times slower for V8 to read (docs/tuum.md). three.js
// sets matrixAutoUpdate in Object3D's constructor right after it has made the places, before anybody can hold on to them: that is the hook.
// Imported first of all (art.js), so that nothing is made before it.
// Copying one with {...o.position} does not work here, x, y and z are not its own: write {x:p.x,y:p.y,z:p.z}, or xyz(p) of this file.
import {Object3D,Quaternion,Vector3} from './vendor/three.module.min.js'
import {wanted} from './tuum.js'

export const TEN=10,PAGE=256*TEN // small pages: one thing that stays keeps its whole page alive
let page=new Float64Array(PAGE),free=0
export const loose=()=>{if(free===PAGE){page=new Float64Array(PAGE);free=0}free+=TEN;return free-TEN}
export const loosePage=()=>page

class Place{
  constructor(f,at){this.f=f;this.at=at}
  get x(){return this.f[this.at]}set x(v){this.f[this.at]=v}
  get y(){return this.f[this.at+1]}set y(v){this.f[this.at+1]=v}
  get z(){return this.f[this.at+2]}set z(v){this.f[this.at+2]=v}
  toJSON(){return {x:this.x,y:this.y,z:this.z}}
}
class Turn{
  constructor(f,at,twin){this.f=f;this.at=at;this.twin=twin}
  get _x(){return this.f[this.at]}set _x(v){this.f[this.at]=v}
  get _y(){return this.f[this.at+1]}set _y(v){this.f[this.at+1]=v}
  get _z(){return this.f[this.at+2]}set _z(v){this.f[this.at+2]=v}
  get _w(){return this.f[this.at+3]}set _w(v){this.f[this.at+3]=v}
  _onChangeCallback(){this.twin.setFromQuaternion(this,undefined,false)}
}
// (A copy of one is a plain one: clone() asks for the constructor.)
Object.setPrototypeOf(Place.prototype,Vector3.prototype);Place.prototype.constructor=Vector3
Object.setPrototypeOf(Turn.prototype,Quaternion.prototype);Turn.prototype.constructor=Quaternion;Turn.prototype.isQuaternion=true // (three.js puts that one on each)

export const xyz=p=>({x:p.x,y:p.y,z:p.z})
export const placed=o=>o.position instanceof Place
function give(o){
  const at=loose(),f=page,r=o.rotation
  f[at+6]=f[at+7]=f[at+8]=f[at+9]=1
  o.position=new Place(f,at);o.scale=new Place(f,at+7)
  r.twin=o.quaternion=new Turn(f,at+3,r)
}
// The thing's ten numbers go on in row `at` of f.
export function move(o,f,at){
  const {position:p,quaternion:q,scale:s}=o,from=p.f,a=p.at
  for(let i=0;i<TEN;i++)f[at+i]=from[a+i]
  p.f=q.f=s.f=f;p.at=at;q.at=at+3;s.at=at+7
}
// told(o): one that is in the core's scene (row) was set free to move, or kept. Put here by tuum-scene.js.
export const hooks={told:null}
let on=false
export function install(){
  if(on)return;on=true
  Object.defineProperty(Object3D.prototype,'matrixAutoUpdate',{configurable:true,
    get(){return this.auto_},
    set(v){
      if(this.auto_===undefined){give(this);this.auto_=v;this.row=-1;return}
      if(v===this.auto_)return
      this.auto_=v;if(this.row>=0)hooks.told?.(this)
    }})
}
export const installed=()=>on
if(typeof location==='object'&&wanted())install()
// A look for copies by {...place}: with ?tuum=1&copies=1 (or the setting tuumCopies) every place tells, once for each line of the game, who read its own fields all at
// a time. For a check only: it makes every thing slow.
if(on&&(new URLSearchParams(location.search).get('copies')??localStorage.getItem('tuumCopies'))==='1'){
  const told=globalThis.__copies=new Set()
  const mark=p=>Object.defineProperty(p,'copied',{enumerable:true,configurable:true,get(){
    const at=(new Error().stack||'').split('\n').slice(2,4).map(l=>l.trim().replace(/^at /,'').replace(/https?:\/\/[^/]+\//,'')).join(' < ')
    if(!told.has(at)){told.add(at);console.warn('B2296: a place copied by its fields:',at)}
    return 1
  }})
  const {set,get}=Object.getOwnPropertyDescriptor(Object3D.prototype,'matrixAutoUpdate')
  Object.defineProperty(Object3D.prototype,'matrixAutoUpdate',{configurable:true,get,set(v){const born=this.auto_===undefined;set.call(this,v);if(born){mark(this.position);mark(this.scale);mark(this.quaternion)}}})
}
