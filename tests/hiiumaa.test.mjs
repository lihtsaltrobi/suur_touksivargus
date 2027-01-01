import test from 'node:test'
import assert from 'node:assert/strict'
import * as P from '../public/hiiu-place.js'
import * as Houses from '../public/hiiu-houses.js'
import * as Yards from '../public/hiiu-yards.js'
import * as Shore from '../public/hiiu-shore.js'
import * as M from '../public/hiiu-map-rules.js'
import {inside} from '../public/shapes.js'
import {still} from '../public/hushed-rules.js'
import * as S from '../public/hiiu-spit.js'
import {bareAt,bareTint,kinds} from '../public/bare-ground-rules.js'
import {groundPaint,noise} from '../public/ground-paint-rules.js'
import {Sheet} from '../public/old-farm-kit.js'

const H={...Houses,...Yards,...Shore}
const made=(h,snow)=>{const s=new Sheet();s.panes=[];s.stops=[];s.frame(0,0,0,0);H[h.draw||h.id](s,{base:.6,snow,g:()=>0,sign(){},lamp(){},flag(){}});return s}
test('B2378 every house of Hiiumaa is drawn in summer and under snow, and is solid where it looks it',()=>{
  for(const h of P.list)for(const snow of [false,true]){
    const s=made(h,snow);assert.ok(s.triangles>140&&s.triangles<60000,h.id+' '+s.triangles);assert.ok(s.at.every(Number.isFinite)&&s.colours.every(Number.isFinite),h.id)
    const hold=[...h.parts,...(h.thin||[]),...s.stops.map(([u,v,w,d])=>{const r=Math.max(w,d)/2;return [u-r,u+r,v-r,v+r]})];let out=0,n=0
    for(let i=0;i<s.at.length;i+=3){const [u,y,v]=s.at.slice(i,i+3);if(y<.9||y>1.6)continue;n++;if(!hold.some(([a,b,c,d])=>u>a-.7&&u<b+.7&&v>c-.7&&v<d+.7))out++}
    assert.ok(out/Math.max(1,n)<.06,h.id+' '+out+' of '+n)
  }
})
test('B2378 no house in another; the mapped ones under ours go, their neighbours stay',()=>{
  const square=(x,z,r)=>[[x-r,z-r],[x+r,z-r],[x+r,z+r],[x-r,z+r],[x-r,z-r]]
  for(const h of P.list){if(h.r)assert.ok(P.replaced(square(h.x,h.z,4)),h.id);for(const [a,b,c,d] of h.parts){const q=P.at(h,(a+b)/2,(c+d)/2);for(const o of P.list)if(o!==h){const [u,v]=P.local(o,q.x,q.z);assert.ok(!o.parts.some(([a,b,c,d])=>u>a&&u<b&&v>c&&v<d),h.id+' in '+o.id)}}}
  assert.ok(P.replaced(square(-112592,71283,3)),'the tower of Orjaku');assert.ok(!P.replaced(square(-109174,71836,3)));assert.ok(!P.replaced(square(0,0,9)))
})
test('B2378 the boards: short enough to read, each with its own id, not in a house',()=>{
  assert.equal(new Set(P.boards.map(b=>b.id)).size,P.boards.length)
  for(const b of P.boards){assert.ok(b.title.length<=28,b.title);assert.ok(b.text.length>60&&b.text.length<=340,b.id+' '+b.text.length);assert.doesNotMatch(b.title+b.text,/[–—]/)
    for(const h of P.list){const [u,v]=P.local(h,b.x,b.z);assert.ok(!h.parts.some(([a,c,d,e])=>u>a-.6&&u<c+.6&&v>d-.6&&v<e+.6),b.id+' in '+h.id)}}
})
test('B2378 the spit: the trail free to its very end, junipers thick by the road and none at the tip',()=>{
  assert.ok(S.length>2400&&S.junipers.length>1200);for(const l of [S.junipers,S.rocks])for(const [x,z] of l)assert.ok(S.trail.near(x,z).d>=2)
  const at=([x,z])=>S.trail.near(x,z).at;assert.ok(S.junipers.filter(q=>at(q)<1000).length>S.junipers.filter(q=>at(q)>1600).length*3);assert.ok(S.junipers.every(q=>at(q)<2260))
  assert.ok(S.trail.near(S.cairn.x,S.cairn.z).d>S.cairn.r+1);const last=S.trail.boards.at(-1);assert.ok(S.length-last.on<60)
  for(const snow of [false,true]){const s=new Sheet();S.juniper(s,0,0,0,2,1,snow);S.rock(s,0,0,0,1,snow);S.pebble(s,0,0,0,.2);S.tuft(s,0,0,0,.8);S.pile(s,0,0,0,S.cairn,snow);assert.ok(s.at.every(Number.isFinite))}
})
test('B2378 bare ground: only the tiles it reaches are painted so, both sides of a seam alike',()=>{
  assert.equal(bareAt(P.bare,0,0),null);const a=bareAt(P.bare,-110850,74850);assert.ok(a?.some(p=>p.kind==='shingle'))
  for(const p of P.bare)assert.ok(kinds[p.kind]&&p.half>0&&p.line.every(q=>q.every(Number.isFinite)))
  const list=[{kind:'gravel',half:20,soft:3,line:[[-60,0],[60,0]]}],W=groundPaint(null,-300,-150,[],null,null,null,bareAt(list,-300,-150)),E=groundPaint(null,0,-150,[],null,null,null,bareAt(list,0,-150)),N=W.size
  for(let j=0;j<N;j++)for(let k=0;k<3;k++)assert.ok(Math.abs(W.data[(j*N+N-1)*4+k]-E.data[j*N*4+k])<=1,'row '+j)
  const mid=(N>>1)*N*4;assert.ok(Math.abs(E.data[mid]-kinds.gravel.base[0])<25);assert.ok(E.data[4]<E.data[5],'grass far from it')
  assert.deepEqual(bareTint(list,0,90,[10,20,30],noise),[10,20,30])
})
test('B2378 the map of the harbour: every sight is on the painted land and the sheet, no name over another',()=>{
  const boxes=[];for(const [x,z,name,what,side] of M.sights){
    assert.ok(M.land.some(l=>inside({line:l},x,z,0))||M.land.some(l=>l.some(([u,v])=>Math.hypot(u-x,v-z)<900)),name+' is at sea');assert.ok(what.length>8&&'rltb'.includes(side))
    const [u,v]=M.on(x,z);assert.ok(u>.02&&u<.98&&v>.04&&v<.96,name);const X=u*1280,Y=v*1280*M.high,wide=name.length*16.5,dx={r:30,l:-30-wide,t:-wide/2,b:-wide/2}[side],dy={r:0,l:0,t:-35,b:36}[side];boxes.push([X+dx,Y+dy-15,X+dx+wide,Y+dy+15,name],[X-19,Y-19,X+19,Y+19,name])
  }
  for(const a of boxes){assert.ok(a[0]>0&&a[2]<1280,a[4]+' off the sheet');for(const b of boxes)assert.ok(a[4]===b[4]||a[2]<=b[0]||b[2]<=a[0]||a[3]<=b[1]||b[3]<=a[1],a[4]+' over '+b[4])}
  const [hx,hz]=M.here;assert.ok(Math.hypot(hx-P.plan.x,hz-P.plan.z)<5)
})
test('B2378 the memorial at Tahkuna: nothing of ours near it, and its bell only in a strong wind',()=>{
  const q=P.houses.malestus,far=(x,z)=>Math.hypot(x-q.x,z-q.z)>100
  assert.ok(P.boards.every(b=>far(b.x,b.z))&&P.list.every(h=>h===q||far(h.x,h.z))&&far(P.flock.x,P.flock.z));assert.ok(P.marks.every(m=>!/estonia|mälestus/i.test(m[4])&&Math.hypot(m[0]-q.x,m[1]-q.z)>40))
  assert.ok(still(q.x,q.z)&&still(q.x+90,q.z)&&!still(q.x+200,q.z))
  for(let k=0;k<400;k++)assert.equal(Shore.toll(k,.6),null)
  const n=w=>Array.from({length:600},(_,k)=>Shore.toll(k,w)).filter(Boolean).length;assert.ok(n(1)>60&&n(1.6)>n(1)&&n(1.6)<480);for(let k=0;k<300;k++){const t=Shore.toll(k,1.5);if(t)assert.ok(t.after<Shore.SLOT&&t.loud<=1)}
})
test('B2378 the doors of the museums, the library and the restaurant are in the houses made for them',()=>{
  const d=P.doorOf({name:'Soera talumuuseum',x:-107881,z:51782});assert.ok(Math.hypot(d.x-P.houses.rehi.x,d.z-P.houses.rehi.z)<10)
  assert.ok(P.doorOf({name:'Vaemla villavabrik',x:-109390,z:67248}));assert.equal(P.doorOf({name:'Vaemla villavabrik',x:0,z:0}),null);assert.equal(P.doorOf({x:-109390,z:67248}),null)
})
