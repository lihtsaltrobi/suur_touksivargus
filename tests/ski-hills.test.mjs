import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {areas,along,glide,fresh,liftAt} from '../public/ski.js'
import {kickers,raised,point} from '../public/ski-kickers.js'
import {hills,bumps,groves,courses,onPiste,gateSize,start,step,result,levelOf,pisteName} from '../public/ski-park.js'
import {kindOf,typeOf,nodesOf,cable,onLoop,loop,riding,chairY,speedAt,types} from '../public/ski-lift-rules.js'
import {terrain} from '../public/streets.js'

const dem=JSON.parse(gunzipSync(readFileSync(new URL('../server/slopes.json.gz',import.meta.url)))).grids
const bare=(x,z)=>{const i=Math.round(x/300),j=Math.round(z/300);return terrain({x:i*300,z:j*300,grid:dem[i+','+j]},x,z)}
const all=[...kickers,...bumps],ground=(x,z)=>bare(x,z)+raised(all,x,z)
const cables=areas.flatMap(a=>a.lifts.filter(q=>kindOf(q)!=='carpet').map(q=>({a,q,name:a.name+' '+q.id})))

test('each hill has a character of its own: a cafe, signs, skiers, and only what the data says',()=>{
  assert.deepEqual(Object.keys(hills),areas.map(a=>a.name))
  assert.equal(new Set(Object.values(hills).map(h=>h.accent)).size,5);assert.equal(new Set(Object.values(hills).map(h=>h.cafe.name)).size,5)
  for(const a of areas)for(const i of a.pistes.keys()){assert.ok(pisteName(a,i));assert.equal(levelOf(a,i).length,2)}
  const kinds=a=>Object.keys(hills[a]).filter(k=>['moguls','waves','boxes','slalom','trees','arches'].includes(k)).sort().join()
  assert.equal(new Set(areas.map(a=>kinds(a.name))).size,5)
})

test('bumps, tree runs, arches and the slalom lie on their piste, clear of the lifts and of each other',()=>{
  const spots=[...bumps.map(b=>({...b,name:b.kind,from:b.at})),...groves.map(g=>({...g,name:'trees'})),...courses.map(c=>({...c,name:'slalom'})),
    ...kickers.map(k=>({...k,name:'kicker',from:k.at,fixed:true})),
    ...areas.flatMap(area=>(hills[area.name].arches||[]).map(([piste,at,aside])=>({area,piste,from:at-1,long:2,aside,wide:3,name:'arch'})))]
  for(const s of spots){
    const q=s.area.pistes[s.piste],name=[s.area.name,s.piste,s.name,s.from].join(' ')
    assert.ok(s.from>5&&s.from+s.long<q.length-6,name+' along')
    // Bumps are straight; trees, gates and arches follow the bends.
    const straight=s.rise||s.fixed,at0=onPiste(s.area,s.piste,s.from,s.aside)
    for(let f=0;f<=1;f+=.125)for(const v of [-s.wide/2,s.wide/2]){
      const p=straight?at0:onPiste(s.area,s.piste,s.from+f*s.long,s.aside),u=straight?f*s.long:0
      const x=p.x-Math.sin(p.a)*u+Math.cos(p.a)*v,z=p.z-Math.cos(p.a)*u-Math.sin(p.a)*v
      assert.ok(along(q.line,x,z).d<q.width/2+.3,name+' off the piste by '+(along(q.line,x,z).d-q.width/2).toFixed(1))
      for(const l of s.area.lifts){
        // The way up is on the line, the way down and the pylons to its right.
        const {d,at}=along(l.line,x,z),p=liftAt(l.line,at),side=(x-p.x)*Math.cos(p.a)-(z-p.z)*Math.sin(p.a),r=kindOf(l)==='carpet'?0:2*typeOf(l).radius
        assert.ok(d>3.2&&!(side>0&&side<r+2&&d<r+2),name+' by a lift '+d.toFixed(1)+' m, side '+side.toFixed(1))
      }
    }
    for(const o of spots)if(o!==s&&o.area===s.area&&o.piste===s.piste&&o.from<s.from+s.long+2&&s.from<o.from+o.long+2)
      assert.ok(Math.abs(o.aside-s.aside)>=(o.wide+s.wide)/2,name+' beside '+o.name+' '+o.from)
  }
})

test('the bumps are ground: down over each of them without a fall, on skis and a board',()=>{
  for(const b of bumps)for(const type of ['Ski','Board'])for(const v0 of [3,9]){
    const p=onPiste(b.area,b.piste,b.at-14,b.aside),s={x:p.x,y:ground(p.x,p.z),z:p.z,a:b.a,speed:v0,...fresh()},name=[b.area.name,b.piste,b.kind,b.at,type,v0].join(' ')
    let high=0,done=false
    for(let t=0;t<30&&!done;t+=1/60){
      const u=(s.x-b.x)*b.dx+(s.z-b.z)*b.dz,[x,z]=[b.x+b.dx*(u+9),b.z+b.dz*(u+9)],off=Math.atan2(s.x-x,s.z-z)-s.a
      const r=glide(s,{steer:Math.max(-1,Math.min(1,3*(off-2*Math.PI*Math.round(off/2/Math.PI)))),push:1},1/60,ground,undefined,true,type)
      assert.equal(r.crash,0,name+' fell');high=Math.max(high,s.y-ground(s.x,s.z));done=u>b.long+8
      assert.ok(s.y>=ground(s.x,s.z)-1e-6,name+' under the snow')
    }
    assert.ok(done,name+' stuck');assert.ok(high<4.5,name+' high '+high)
  }
  // From the side of a box, too: over it or along it, never held.
  for(const b of bumps.filter(b=>b.kind==='box')){
    const s={x:b.x+b.dx*6-b.dz*5,z:b.z+b.dz*6+b.dx*5,a:Math.atan2(-b.dz,b.dx),speed:4,...fresh()};s.y=ground(s.x,s.z)
    const at=[s.x,s.z];for(let i=0;i<600;i++)glide(s,{push:1,steer:i>200?1:0},1/60,ground);assert.ok(Math.hypot(s.x-at[0],s.z-at[1])>2.5)
  }
})

test('the cable of each lift hangs clear of the snow and low at the stations; pylons stand between the two ways',()=>{
  for(const {q,name} of cables){
    const t=typeOf(q),n=nodesOf(q);assert.ok(n?.length>3,name);assert.ok(Math.abs(n.at(-1)[0]-q.length)<.02)
    for(let d=0;d<=q.length;d+=3)for(const side of [0,2*t.radius]){
      const p=liftAt(q.line,d),x=p.x+Math.cos(p.a)*side,z=p.z-Math.sin(p.a)*side,over=cable(q,d)-bare(x,z)
      const least=d<9||d>q.length-9?t.low-.6:Math.min(t.clear,t.low)-.35
      assert.ok(over>least&&over<10.5,name+' at '+d+': '+over.toFixed(1))
    }
    for(let d=2;d<q.length;d+=2)assert.ok(Math.abs(cable(q,d)-cable(q,d-2))<1.9,name+' steep at '+d)
  }
})

test('chairs and bars go round without a jump, face the way they go, and carry their rider the whole way',()=>{
  for(const {a,q,name} of cables){
    const all=loop(q),o={},p={};onLoop(q,0,p);let bends=0
    for(let s=.5;s<=all;s+=.5){
      onLoop(q,s,o);const gone=Math.hypot(o.x-p.x,o.z-p.z)
      if(!(gone>.2&&gone<.8))bends++ // the outer way round a bend of the line is a little longer or shorter
      assert.ok(gone<2.5,name+' jumps '+gone+' at '+s)
      Object.assign(p,o)
    }
    assert.ok(bends<12,name+' '+bends)
    // Faces up the line on the way up and down it on the way down.
    const up=onLoop(q,q.length/2,{}),down=onLoop(q,q.length*1.5+Math.PI*typeOf(q).radius,{});assert.ok(up.up&&!down.up&&Math.cos(up.a-down.a)<-.99)
    for(const d of [1,q.length/2,q.length-1]){
      const at=liftAt(q.line,d),me={x:at.x,z:at.z,a:at.a,speed:5,y:kindOf(q)==='chair'?chairY(q,d):bare(at.x,at.z)}
      assert.equal(riding(a,me,bare)?.q,q,name+' at '+d);assert.equal(riding(a,{...me,a:me.a+2},bare),null);assert.equal(riding(a,{...me,speed:0},bare),null)
      if(kindOf(q)==='chair')assert.equal(riding(a,{...me,y:me.y-6},bare),null)
    }
    // The ride: slow out of the station and into the other, half a minute at most.
    let d=0,t=0;while(d<q.length&&t<60){d+=speedAt(q,d)/60;t+=1/60}
    assert.ok(t<28,name+' '+t.toFixed(1)+' s')
  }
  const q=cables.find(c=>kindOf(c.q)==='chair').q
  // Feet just over the snow where riders get on and off.
  for(const d of [0,q.length]){const p=liftAt(q.line,d),over=chairY(q,d)-bare(p.x,p.z);assert.ok(over>-.1&&over<.9,'feet '+over)}
  assert.ok(types.chair.seat<types.chair.low)
})

test('the slalom: the first gate starts the clock, the last stops it, a missed gate costs two seconds',()=>{
  for(const c of courses){
    const run=miss=>{
      const r=start();let done=null,t=0
      const pts=[[c.gates[0].x-c.gates[0].dx*5,c.gates[0].z-c.gates[0].dz*5],...c.gates.map((g,i)=>miss.includes(i)?[g.x-g.dz*5+g.dx*.1,g.z+g.dx*5+g.dz*.1]:[g.x+g.dx*.1,g.z+g.dz*.1])]
      for(let i=1;i<pts.length;i++)for(let k=1;k<=10;k++){
        const at=f=>({x:pts[i-1][0]+(pts[i][0]-pts[i-1][0])*f,z:pts[i-1][1]+(pts[i][1]-pts[i-1][1])*f})
        done=step(r,c,at((k-1)/10),at(k/10),.1)||done;t+=.1
      }
      return {done,t}
    }
    const clean=run([]);assert.equal(clean.done?.missed,0);assert.equal(clean.done.of,c.gates.length);assert.ok(Math.abs(clean.done.time-clean.t+1)<.2)
    const two=run([3,4]);assert.equal(two.done.missed,2);assert.ok(Math.abs(two.done.time-clean.done.time-4)<.3)
    assert.equal(run([0]).done,null,'not started past the first gate')
    for(let i=1;i<c.gates.length;i++)assert.ok(Math.abs(Math.hypot(c.gates[i].x-c.gates[i-1].x,c.gates[i].z-c.gates[i-1].z)-gateSize.every)<3.5)
  }
  assert.deepEqual(result({time:21.42,missed:0,of:13},null),['Slaalom · 21,4 s','Kõik 13 väravat puhtalt']);assert.match(result({time:20,missed:1,of:13},21)[1],/^1 värav vahele · \+2 s · uus rekord$/)
})
