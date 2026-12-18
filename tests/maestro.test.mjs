// B1516: Maestro Mart round the ruupor on Rakvere keskväljak (public/maestro-rules.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {lonLat,ruupor,radius,speed,lap,day,out,reach,along,at,catchUp,conducting,beat,pieces,publicDomain,programme,cycle,playing,current,due,loudness,verdicts,complaint,rest} from '../public/maestro-rules.js'
import {project} from '../public/projection.js'
import {hospitals} from '../public/hospital-rules.js'

test('B1516: the ruupor is the sculpture on Rakvere keskväljak, in the Rakvere of the map',()=>{
  // OSM node 1300472222, inside the square's outline (relation 15870078: 59.34785–59.34869 N, 26.36090–26.36256 E).
  assert.ok(lonLat[1]>59.34785&&lonLat[1]<59.34869&&lonLat[0]>26.3609&&lonLat[0]<26.36256)
  assert.deepEqual([ruupor.x,ruupor.z],project(lonLat))
  // Rakvere's own health centre is a kilometre or so away on the same map.
  const centre=hospitals.find(h=>h.name==='Rakvere tervisekeskus')
  assert.ok(Math.hypot(centre.x-ruupor.x,centre.z-ruupor.z)<1500)
})
test('B1516: he rides a closed circle round the ruupor, the way he faces',()=>{
  const C=2*Math.PI*radius
  for(let s=0;s<C;s+=.7){
    const q=along(s)
    assert.ok(Math.abs(Math.hypot(q.x-ruupor.x,q.z-ruupor.z)-radius)<1e-6)
    // The figures face their own -z: a step ahead lies along (-sin a, -cos a).
    const n=along(s+.05),fx=-Math.sin(q.a),fz=-Math.cos(q.a)
    assert.ok(((n.x-q.x)*fx+(n.z-q.z)*fz)/.05>.99,'faces the way at '+s)
  }
  const a=along(1),b=along(1+C)
  assert.ok(Math.abs(a.x-b.x)<1e-6&&Math.abs(a.z-b.z)<1e-6&&b.laps===a.laps+1)
  // Anticlockwise from above (x east, z south): south of the ruupor he rides east.
  const s=along(0),e=along(.1);assert.ok(s.z>ruupor.z&&e.x>s.x)
  // Clear of the square's trees (15 m) and houses (32 m), and a leisurely pace.
  assert.ok(radius<12&&speed>2.5&&speed<4.5&&Math.abs(lap-C/speed)<1e-9)
})
test('B1516: the same spot for every player on the shared clock; a held browser catches up',()=>{
  const t=1766050000.25
  assert.deepEqual(at(t),at(t))
  assert.ok(Math.abs(at(t+lap).x-at(t).x)<1e-4&&Math.abs(at(t+lap).z-at(t).z)<1e-4)
  const step=Math.hypot(at(t+1).x-at(t).x,at(t+1).z-at(t).z);assert.ok(step<speed&&step>speed*.95)
  // Held 3 s (a talk) he stays put, then makes the 10.2 m up in a few seconds.
  let lag=0;for(let i=0;i<30;i++)lag=catchUp(lag,.1,true)
  assert.ok(Math.abs(lag-3*speed)<1e-9);assert.ok(Math.hypot(at(t+3,lag).x-at(t).x,at(t+3,lag).z-at(t).z)<1e-4)
  let s=0;while(lag>0){lag=catchUp(lag,.1);s+=.1}
  assert.ok(s>3&&s<7,'caught up in '+s.toFixed(1)+' s');assert.equal(catchUp(0,1),0)
  // Held for most of a lap he is nearly round again: he eases off a little instead of chasing a whole lap.
  const C=2*Math.PI*radius,ahead=catchUp(C-3,0)
  assert.ok(Math.abs(ahead+3)<1e-9);assert.ok(Math.hypot(at(t,C-3).x-at(t,ahead).x,at(t,C-3).z-at(t,ahead).z)<1e-6)
  assert.ok(catchUp(ahead,1)>ahead&&catchUp(ahead,1)<=0)
})
test('B1516: out from 9 to 21 city time, gone at night',()=>{
  assert.deepEqual(day,{from:540,to:1260})
  for(const [m,on] of [[0,false],[539,false],[540,true],[720,true],[1259,true],[1260,false],[1439,false]])assert.equal(out(m),on,String(m))
})
test('B1516: built and heard only near the ruupor, loud to about 60 m',()=>{
  assert.ok(reach.build<=200&&reach.drop>reach.build&&reach.hear<=80&&reach.quiet>reach.hear)
  assert.equal(loudness(0),1);assert.ok(loudness(10)>loudness(30)&&loudness(30)>loudness(60))
  assert.ok(loudness(60)>.03,'still heard at 60 m');assert.equal(loudness(reach.hear+5),0);assert.ok(loudness(reach.hear)<.005)
})
test('B1516: the conducting hand comes and goes',()=>{
  assert.equal(conducting(0),0);assert.equal(conducting(3),1);assert.equal(conducting(beat.lasts+1),0)
  for(let t=0;t<40;t+=.05)assert.ok(conducting(t)>=0&&conducting(t)<=1)
})
test('B1516: both pieces are in the public domain: the composers died more than 70 years ago',()=>{
  assert.deepEqual(Object.keys(pieces).sort(),['beethoven','grieg'])
  for(const q of Object.values(pieces)){
    assert.ok(publicDomain(q,2026)&&2026-q.died>100,q.composer)
    assert.match(q.line,new RegExp(q.composer.split(' ').pop()))
  }
  assert.equal(publicDomain({died:1960},2026),false)
})
test('B1516: the notes are well formed: real pitches, every part of a tune as long as the tune',()=>{
  const voices=new Set(['violin','bass','choir','drums'])
  let pitched=0
  for(const q of programme){
    if(!q.tune){assert.equal(q.piece,null);assert.equal(q.seconds,rest);continue}
    assert.ok(q.piece in pieces&&q.tune.bpm>=60&&q.tune.bpm<=220)
    assert.ok(Math.abs(q.seconds-q.tune.beats*60/q.tune.bpm)<1e-9)
    for(const n of q.tune.notes){
      assert.ok(voices.has(n.voice),n.voice);assert.ok(n.at>=0&&n.len>0&&n.at+n.len<=q.tune.beats+1e-9)
      assert.ok(n.level>0&&n.level<=.5)
      if(n.voice==='drums')assert.ok(['kick','tom'].includes(n.n))
      else{assert.ok(Number.isInteger(n.n)&&n.n>=23&&n.n<=96,String(n.n));pitched++}
    }
  }
  assert.ok(pitched>500)
  // The Mountain King opens on B, C#, D, E, F#; the Ode on F#, F#, G, A.
  const first=(piece,voice='violin')=>programme.find(q=>q.piece===piece).tune.notes.filter(n=>n.voice===voice).slice(0,5).map(n=>n.n%12)
  assert.deepEqual(first('grieg'),[11,1,2,4,6]);assert.deepEqual(first('beethoven').slice(0,4),[6,6,7,9])
  // The Mountain King speeds up round by round.
  const bpms=programme.filter(q=>q.piece==='grieg').map(q=>q.tune.bpm);assert.ok(bpms.slice(0,5).every((b,i)=>!i||b>bpms[i-1]))
})
test('B1516: one programme on the shared clock: the parts follow on, the notes come once each',()=>{
  programme.forEach((q,i)=>assert.equal(q.start,i?programme[i-1].start+programme[i-1].seconds:0))
  assert.ok(cycle>90&&cycle<240)
  assert.equal(playing(0).piece,'grieg');assert.equal(playing(cycle+1).piece,'grieg')
  const r=programme.find(q=>!q.piece);assert.equal(playing(r.start+1).piece,null);assert.equal(current(r.start+1),'beethoven')
  // Booked in quarter seconds or at once, a whole cycle holds the same notes.
  const t0=1766050000-1766050000%cycle,all=due(t0,t0+cycle)
  let parts=[];for(let t=t0;t<t0+cycle;t+=.25)parts.push(...due(t,Math.min(t+.25,t0+cycle)))
  assert.equal(parts.length,all.length);assert.equal(all.length,programme.reduce((n,q)=>n+(q.tune?.notes.length||0),0))
  assert.ok(all.every((n,i)=>n.when>=t0&&n.when<t0+cycle&&(!i||n.when>=all[i-1].when-1e-6)))
})
test('B1516: the talk and the complaint',()=>{
  assert.equal(verdicts.length,3);for(const [label,stars,reply] of verdicts)assert.ok(label&&stars>=1&&stars<=5&&reply)
  for(let n=-2;n<6;n++)assert.match(complaint(n),/^Barbar!/)
})
