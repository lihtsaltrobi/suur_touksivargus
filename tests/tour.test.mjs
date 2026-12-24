// B1979: what dev/tour.mjs goes through and how it judges what it hears (tour-rules.mjs), and its other day (clock-shift.mjs).
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {towns} from '../public/car-mix-rules.js'
import {open} from '../public/market-rules.js'
import {parts,pick,merged,sample,quick,days,judge,tally,failed,summary,tileOf,STOPS} from '../dev/tour-rules.mjs'

const spots=JSON.parse(readFileSync(new URL('../dev/spots.json',import.meta.url),'utf8')).spots
const kinds=Object.fromEntries(['bridges','landmarks','places'].map(k=>[k,Array.from({length:99},(_,i)=>[k+' '+i+' · x',i*400,k.length*4000])]))
test('the parts have every town and named spot, one stop to a tile, about a minute each',()=>{
  const all=parts({spots,kinds}),names=all.map(p=>p.name)
  assert.equal(new Set(names).size,names.length)
  for(const p of all){assert.ok(p.stops?.length<=STOPS||p.rooms||p.missions,p.name);assert.ok(p.clock&&p.weather);for(const s of p.stops||[])assert.ok(Number.isFinite(s.x)&&Number.isFinite(s.z),p.name+' '+s.name)}
  const been=new Set(all.flatMap(p=>p.stops||[]).map(s=>tileOf(s.x,s.z).join()))
  for(const [name,x,z] of towns)assert.ok(been.has(tileOf(x,z).join()),name)
  for(const s of spots){const [x,z]=s.player||s.look||[s.cam[0],s.cam[2]];assert.ok(been.has(tileOf(x,z).join()),s.name)}
  for(const season of ['winter','spring','summer','autumn'])assert.ok(all.some(p=>p.season===season))
  for(const weather of ['clear','rain','snow'])assert.ok(all.some(p=>p.weather===weather))
  assert.ok(all.some(p=>+p.clock.slice(0,2)>20)&&all.some(p=>+p.clock.slice(0,2)===13))
  assert.deepEqual(pick(all,['aeg']).length,days.length);assert.equal(pick(all,['linnad-1']).length,1);assert.equal(pick(all).length,all.length);assert.equal(pick(all,['pole']).length,0)
  assert.equal(quick[0].name,'Raekoja plats')
})
test('a market day, New Year and the summer are among the days',()=>{
  assert.ok(open(Date.parse(days.find(d=>d.name==='turg-oo').at)));assert.ok(!open(Date.parse(days.find(d=>d.name==='jaanioo').at)))
  assert.ok(days.some(d=>new Date(d.at).toLocaleString('sv',{timeZone:'Europe/Tallinn'}).startsWith('2026-12-31 23:58')))
  assert.deepEqual(merged([{name:'a',x:1,z:1},{name:'b',x:9,z:9},{name:'c',x:400,z:0}]).map(s=>[s.name,s.also]),[['a',1],['c',undefined]])
  assert.deepEqual(sample([1,2,3,4,5,6],3),[2,4,6]);assert.deepEqual(sample([1],3),[1])
})
test('an error fails the check, a warning is listed, what only the web has is no fault',()=>{
  assert.equal(judge({kind:'page',text:'x'}),'error');assert.equal(judge({kind:'error',text:'tile part "müüja" left out at 1,2'}),'error')
  assert.equal(judge({kind:'warning',text:'tile TypeError'}),'error');assert.equal(judge({kind:'warning',text:'muu'}),'warn')
  assert.equal(judge({kind:'request',status:404,path:'/streets/1/2'}),null);assert.equal(judge({kind:'request',status:404,path:'/models/x.glb'}),'error');assert.equal(judge({kind:'request',status:500,path:'/tile/1/2'}),'error')
  assert.equal(judge({kind:'error',text:'Failed to load resource: 404'}),null)
  const rows=[];tally(rows,'error','a  b','koht');tally(rows,'error','a b','koht');tally(rows,'warn','c','koht')
  assert.deepEqual(rows.map(r=>r.n),[2,1])
  const ok={name:'x',rows:[rows[1]],stops:[{ms:900,build:50}],took:1000},bad={name:'y',rows,stops:[],took:1}
  assert.equal(failed([ok]),false);assert.equal(failed([ok,bad]),true);assert.equal(failed([{...ok,crash:'x'}]),true)
  const text=summary([ok,bad]);assert.match(text,/VIGA {3}y · koht ×2: a b/);assert.ok(text.indexOf('VIGA')<text.indexOf('hoiatus x'))
})
test('another day: Date starts at the given moment and runs on, Date.UTC and given dates are as they were',()=>{
  const out=execFileSync(process.execPath,['--import',new URL('../dev/clock-shift.mjs',import.meta.url).href,'-e',
    'console.log(new Date().toISOString().slice(0,16),new Date(Date.now()).toISOString().slice(0,16),new Date(0).toISOString(),Date.UTC(1970,0,2),new Date() instanceof Date,typeof Date())'],{env:{...process.env,CLOCK_AT:'2026-12-31T21:58:00Z'},cwd:fileURLToPath(new URL('..',import.meta.url))}).toString().trim()
  assert.equal(out,'2026-12-31T21:58 2026-12-31T21:58 1970-01-01T00:00:00.000Z 86400000 true string')
})
