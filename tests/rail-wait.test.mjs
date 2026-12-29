// B2161: the skipped wait on a platform: which train it is, that one can still get on, and when the trains fall back.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {lines,trip,start,running,point} from '../public/transit.js'
import {stops,platformNear} from '../public/rail-stops.js'
import {trainsFrom} from '../public/station-rules.js'
import {awaited,waitFor,hint,said,none,goalOn,quiet,LEFT,OPEN} from '../public/rail-wait-rules.js'
import {leave,stopExit} from '../public/busride-rules.js'
import {trainSets} from '../public/trainride-rules.js'
import {streetMark,streetKey} from '../public/pad-street-rules.js'
import {B} from '../public/pad-buttons.js'

const routes=lines(JSON.parse(readFileSync(new URL('../server/trains.json',import.meta.url))).routes),now=1.8e9
// The train of line r that stands at its stop i at a time.
const there=(r,i,at)=>{for(const k of running(r,at)){const s=trip(r,at-start(r,k));if(s?.state==='wait'&&s.next-1===i)return s}}
const each=(from,step=977)=>Array.from({length:Math.ceil(3600/step)},(_,n)=>now+n*step)

test('at every station the next train is found and stands there with open doors and time to get on after the skip',()=>{
  for(const s of stops)for(const t of each()){
    const q=awaited(routes,s.label,t),what=s.label+' at '+(t-now);assert.ok(q,what)
    const after=t+waitFor(q,t),v=there(q.r,q.i,after);assert.ok(v,what)
    assert.ok(q.leaves-after>=LEFT-OPEN&&v.wait>=LEFT-OPEN,what+' '+v.wait);assert.ok(waitFor(q,t)<=3600+60,what)
    // Nothing that one could have caught was passed over.
    assert.ok(!trainsFrom(routes,s.label,t,9).some(o=>o.leaves<q.leaves&&o.leaves-Math.max(t,o.at)>=LEFT),what)
    assert.equal(leave({state:'wait',wait:v.wait,next:v.next,boarded:v.next,dest:null,off:false,k:{rail:true},r:q.r}),'','one stays on')
  }
})
test('the train to a chosen station goes there, or to where one changes for it',()=>{
  for(const [from,to,change] of [['Kiltsi','Tartu',''],['Kiltsi','Narva','Tapa'],['Peedu','Valga',''],['Taevaskoja','Tartu',''],['Turba','Rahumäe',''],['Balti jaam','Sonda','']])for(const t of each()){
    const q=awaited(routes,from,t,to);assert.ok(q,from+' → '+to)
    const goal=goalOn(q.r,q.i+1,{to,change:q.change});assert.ok(goal>q.i,from+' → '+to)
    assert.equal(q.r.names[goal],q.change||to);if(change)assert.equal(q.change,change,from+' → '+to+' over '+q.change);else if(!q.change)assert.ok(q.r.names.indexOf(to)>q.i)
    assert.ok(there(q.r,q.i,t+waitFor(q,t)))
  }
  // The row of a line in the window: the next of that line, whatever comes before it.
  for(const r of routes.filter(r=>r.names.includes('Keila')&&r.names.at(-1)!=='Keila'))assert.equal(awaited(routes,'Keila',now,'',r).r,r)
  // Another line's train that comes sooner is let go.
  const other=each('',211).filter(t=>awaited(routes,'Kiltsi',t).r!==awaited(routes,'Kiltsi',t,'Tartu').r);assert.ok(other.length>0)
})
test('no train there: it is said so and nothing is skipped',()=>{
  assert.equal(awaited(routes,'Nowhere',now),null);assert.equal(awaited(routes,'Kiltsi',now,'Nowhere'),null)
  const one=routes.filter(r=>r.ref==='L2'&&r.to==='Kloogaranna');assert.equal(awaited(one,'Kloogaranna',now),null,'the end of the line')
  assert.match(none(''),/ei lähe täna enam ühtegi rongi/);assert.match(none('Narva'),/Narva/)
  assert.equal(goalOn(routes[0],1,null),null)
})
test('the player is put down on that platform, not on the track',()=>{
  for(const s of stops){
    const q=awaited(routes,s.label,now),e=stopExit(q.r,q.i,trainSets[q.r.mode].length,0),near=platformNear(e.x,e.z,65);assert.equal(near?.label,s.label)
    let least=Infinity;for(let d=q.r.stops[q.i]-80;d<=q.r.stops[q.i];d+=.5){const c=point(q.r,d);least=Math.min(least,Math.hypot(c.x-e.x,c.z-e.z))}
    assert.ok(least>2.3,s.label+' '+least)
  }
})
test('the trains fall back into the shared timetable only while none is in sight',()=>{
  const s=stops.find(s=>s.label==='Kiltsi'),q=awaited(routes,'Kiltsi',now)
  assert.equal(quiet(routes,s.x,s.z,q.at+5),false);let calm=0;for(const t of each('',60))if(quiet(routes,s.x,s.z,t))calm++;assert.ok(calm>20,String(calm))
})
test('the words, and the key on a phone and a controller',()=>{
  const q=awaited(routes,'Kiltsi',now,'Tartu');assert.equal(hint(q),'Oota rongini · '+q.r.ref+' → '+q.r.to)
  assert.match(said(q,1500),/^Ootasid 13 h 20 min · .*perroonil, väljub kell \d\d[:.]\d\d$/);assert.doesNotMatch(said(q,20),/Ootasid/)
  assert.equal(streetKey(B.square,'foot',{act:'K'}),'KeyK')
  assert.notEqual(streetMark('foot','K',{act:'K'}),streetMark('foot','K'));assert.equal(streetMark('foot','K',{act:'K'}),streetMark('foot','E'))
})
