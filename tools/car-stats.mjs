// B2126: does every car drive like the real one it stands for? Runs the game's own driving model (public/motion.js) for each row of
// public/car-types.js and measures 0-100 km/h, the top speed and the stop from 100 km/h; ends with 1 when one is more than 10 % off
// the real car (tools/car-real.mjs) or misses the top speed of its own row.
//   node tools/car-stats.mjs [Pemm …]
//   node tools/car-stats.mjs --list    the same for the fifty of docs/car-list.mjs that are not in the game yet
//   node tools/car-stats.mjs --fit     finds pull and grip for those fifty
// The stop is on a dry road at full pedal; the corners are the business of dev/handling-bench.mjs. Tests: tests/car-stats.test.mjs.
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {vehicles,controls} from '../public/motion.js'
import {drive} from '../public/physics.js'
import {carTypes,complete} from '../public/car-types.js'
import {real} from './car-real.mjs'
import {list,rowOf} from '../docs/car-list.mjs'

const dt=1/60,hundred=100/3.6
const fresh=(ride,speed=0)=>({ride,x:0,y:0,z:0,a:0,speed})
export const most=.1
// The real car behind a type, and those of the fifty that have no row yet.
export const realOf=type=>real[type]||list.find(c=>c.type===type)
export const waiting=()=>list.filter(c=>!carTypes.includes(c.type))
// Full gas from rest: s to 100 km/h, null for a car that does not reach it.
export function to100(type){
  const p=fresh(type)
  for(let i=0;i<60*60;i++){const was=p.speed;controls(p,1,0,false,dt);if(p.speed>=hundred)return (i+(hundred-was)/(p.speed-was))*dt}
  return null
}
// What it holds in the end, km/h.
export function topSpeed(type){const p=fresh(type);for(let i=0;i<60*150;i++)controls(p,1,0,false,dt);return p.speed*3.6}
// m from 100 km/h, or from its own top speed when that is less.
export function stop(type){const p=fresh(type,Math.min(hundred,vehicles[type].speed));for(let i=0;i<60*30&&p.speed>.05;i++)drive(p,-1,dt,[],[],{});return -p.z}
export const measure=type=>({to100:to100(type),kmh:topSpeed(type),stop:stop(type)})
// What is off by more than a tenth.
export function faults(type,want,got=measure(type)){
  const out=[]
  for(const [k,name,unit] of [['to100','0-100 km/h','s'],['kmh','top speed','km/h'],['stop','stop from 100','m']])if(want[k]&&!(Math.abs(got[k]/want[k]-1)<=most))out.push(`${name} ${got[k]?.toFixed(1)} ${unit}, the real one ${want[k]}`)
  const own=vehicles[type].speed*3.6;if(Math.abs(got.kmh/own-1)>.03)out.push(`reaches ${got.kmh.toFixed(0)} km/h, its row says ${own.toFixed(0)}`)
  return out
}
// Rows that are not in the game, driven as if they were; run gets their names.
export function lend(rows,run){
  for(const r of rows){if(vehicles[r.type])throw Error(r.type+' is in the game already');vehicles[r.type]=complete(r).drive}
  try{return run(rows.map(r=>r.type))}finally{for(const r of rows)delete vehicles[r.type]}
}
// The pull and the grip with which a car needs what the real one does; its brake follows the grip (car-types.js complete).
export function fit(row,want){
  const type=row.type,base=vehicles[type]
  const search=(lo,hi,set,up)=>{for(let i=0;i<12;i++){const mid=(lo+hi)/2;vehicles[type]=complete({...row,drive:{...row.drive,...set(mid)}}).drive;if(up())lo=mid;else hi=mid}return +((lo+hi)/2).toFixed(2)}
  const grip=search(.6,1.4,grip=>({grip}),()=>stop(type)>want.stop),pull=search(.1,1.3,pull=>({grip,pull}),()=>!(to100(type)<want.to100))
  vehicles[type]=base;return [pull,grip]
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
  const a=process.argv.slice(2),names=a.filter(n=>!n.startsWith('--')),pad=(s,n)=>String(s).padEnd(n),f=(v,n=1)=>v===null||v===undefined?'-':v.toFixed(n)
  let bad=0
  const tell=(type,want)=>{
    const got=measure(type),wrong=faults(type,want,got);bad+=wrong.length
    console.log(pad(type,12),pad(`${f(got.to100)} / ${want.to100??'-'}`,14),pad(`${f(got.kmh,0)} / ${want.kmh}`,12),pad(`${f(got.stop)} / ${want.stop??'-'}`,12),want.model+(wrong.length?'   <- '+wrong.join('; '):''))
  }
  const of=list=>names.length?list.filter(t=>names.includes(t.type||t)):list
  if(a.includes('--list')||a.includes('--fit')){
    const some=of(waiting())
    lend(some.map(rowOf),()=>{if(a.includes('--fit'))console.log('export const fitted={'+some.map(c=>c.type+':['+fit(rowOf(c),c).map(v=>String(v).replace(/^0\./,'.'))+']').join(',')+'}');else{console.log(pad('game/real',12),pad('0-100 s',14),pad('km/h',12),pad('stop m',12));for(const c of some)tell(c.type,c)}})
  }else{
    console.log(pad('game/real',12),pad('0-100 s',14),pad('km/h',12),pad('stop m',12))
    for(const t of of(carTypes))if(realOf(t))tell(t,realOf(t));else{bad++;console.log(t+' has no real car in tools/car-real.mjs or docs/car-list.mjs')}
  }
  console.log(bad?bad+' faults':'no faults');process.exit(bad?1:0)
}
