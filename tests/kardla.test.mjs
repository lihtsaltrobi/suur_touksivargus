import test from 'node:test'
import assert from 'node:assert/strict'
import * as P from '../public/kardla-place.js'
import * as H from '../public/kardla-houses.js'
import * as C from '../public/kardla-town.js'
import * as S from '../public/kardla-shore.js'
import * as M from '../public/kardla-market-rules.js'
import * as K from '../public/town-kit.js'
import {Sheet} from '../public/old-farm-kit.js'
import {shopOf} from '../public/shop-rules.js'
import {yachts} from '../public/ships-rules.js'

const draw={...H,...C,...S}
const made=(h,snow)=>{const s=new Sheet();s.panes=[];s.stops=[];const env={base:.6,snow,g:()=>0,sign(){},lamp(){}};s.frame(0,0,0,0);h.mole?S.mole(...h.mole)(s,env):draw[h.id](s,env);return s}
test('B2378 every place of Kärdla is drawn, in summer and under snow, near its own ground',()=>{
  let all=0;for(const h of P.list)for(const snow of [false,true]){
    const s=made(h,snow);if(!snow)all+=s.triangles
    assert.ok(s.triangles>50,h.id);assert.ok(s.at.every(Number.isFinite),h.id)
    const far=s.at.reduce((m,v)=>Math.max(m,Math.abs(v)),0);assert.ok(far<85,h.id+' '+far)
  }
  assert.ok(all<160000,'triangles '+all)
})
test('B2378 what is drawn as a wall is solid: nothing of a house stands out of its solids at breast height',()=>{
  for(const h of P.list){
    if(!h.r&&!h.parts.length)continue
    const s=made(h,false),hold=[...h.parts,...(h.thin||[]),...s.stops.map(([u,v,w,d])=>{const r=Math.max(w,d)/2;return [u-r,u+r,v-r,v+r]})];let out=0,n=0
    for(let i=0;i<s.at.length;i+=3){const [u,y,v]=s.at.slice(i,i+3);if(y<.9||y>1.6)continue;n++;if(!hold.some(([a,b,c,d])=>u>a-.7&&u<b+.7&&v>c-.7&&v<d+.7))out++}
    assert.ok(out/Math.max(1,n)<.06,h.id+' '+out+' of '+n)
  }
})
test('B2378 the mapped houses under ours go, their neighbours stay',()=>{
  const square=(x,z,r)=>[[x-r,z-r],[x+r,z-r],[x+r,z+r],[x-r,z+r],[x-r,z-r]]
  for(const h of P.list)assert.equal(P.replaced(square(h.x,h.z,4)),h.r>0||P.list.some(o=>o.r&&Math.hypot(o.x-h.x,o.z-h.z)<o.r),h.id)
  assert.equal(P.replaced(square(-113781,48615,10)),false,'the culture centre');assert.equal(P.replaced(square(0,0,20)),false)
})
test('B2378 no house stands in another, no tree in a wall',()=>{
  const inside=(h,x,z,m)=>{const [u,v]=P.local(h,x,z);return h.parts.some(([a,b,c,d])=>u>a-m&&u<b+m&&v>c-m&&v<d+m)}
  for(const h of P.list)for(const [a,b,c,d] of h.parts)for(const [u,v] of [[a,c],[b,c],[b,d],[a,d],[(a+b)/2,(c+d)/2]]){const q=P.at(h,u,v);for(const o of P.list)if(o!==h)assert.ok(!inside(o,q.x,q.z,0),h.id+' in '+o.id)}
  for(const [x,z] of P.trees)for(const h of P.list)assert.ok(!inside(h,x,z,1.5),'tree '+x+','+z+' '+h.id)
})
test('B2378 doors: free ground before them, out of the house, and only for the places of the town',()=>{
  const near=(id,name)=>P.doorOf({name,x:P.houses[id].x,z:P.houses[id].z})
  for(const [id,name] of [['pikkmaja','Pikk Maja'],['vabriku6','Baabade kohvik'],['rannapaargu','Rannapaargu'],['apteek','Kärdla apteek'],['kuur','Kuur']]){
    const q=near(id,name);assert.ok(q,id);const h=P.houses[id]
    for(const m of [0,.8,1.6]){const [u,v]=P.local(h,q.x+Math.sin(q.a)*m,q.z+Math.cos(q.a)*m);assert.ok(!h.parts.some(([a,b,c,d])=>u>a&&u<b&&v>c&&v<d),id+' '+m)}
    const [u,v]=P.local(h,q.x-Math.sin(q.a)*1.6,q.z-Math.cos(q.a)*1.6);assert.ok(h.parts.some(([a,b,c,d])=>u>a&&u<b&&v>c&&v<d),id+': a wall behind it')
  }
  assert.equal(P.doorOf({name:'Pikk maja',x:0,z:0}),null);assert.equal(near('kirik','Mamma Mia'),null)
})
test('B2378 the market: three stalls with a shop of the game each, clear of the pavilions, open by day',()=>{
  for(const q of M.stalls){
    const s=shopOf('kardla'+q.id);assert.ok(s&&s.menu.length>=3&&s.line===q.line);assert.deepEqual([s.x,s.z],[q.front.x,q.front.z])
    for(const i of s.menu)assert.ok(i.price>0&&(i.heal||i.boost||i.stock),i.id);assert.equal(M.nearest(q.front),q)
    for(const h of P.list){const [u,v]=P.local(h,q.x,q.z);assert.ok(!h.parts.some(([a,b,c,d])=>u>a-2&&u<b+2&&v>c-2&&v<d+2),q.id+' '+h.id)}
  }
  assert.ok(M.open(12*60)&&!M.open(3*60)&&!M.open(22*60))
})
test('B2378 the harbour: yachts beside their piers, not on them nor on each other',()=>{
  const all=yachts('kardla','summer'),gap=(x,z,[a,b,c,d,w])=>{const l=(c-a)**2+(d-b)**2,t=Math.max(0,Math.min(1,((x-a)*(c-a)+(z-b)*(d-b))/l));return Math.hypot(x-a-t*(c-a),z-b-t*(d-b))-w/2}
  assert.ok(all.length>=20,String(all.length));for(const b of all){assert.ok(P.piers.every(q=>gap(b.x,b.z,q)>2.2),b.x+','+b.z);for(const o of all)if(o!==b)assert.ok(Math.hypot(o.x-b.x,o.z-b.z)>3.2,b.x+','+b.z)}
})
test('B2378 a wall looks outward, a window is told to who lights it',()=>{
  const s=new Sheet();s.panes=[];s.frame(0,0,0,0);const W=K.ring(-2,2,-1,1);assert.deepEqual(W.s.P(0,0,.5).map(v=>+v.toFixed(9)),[-2,0,1.5]);assert.ok(W.e.P(0,0,.5)[0]>2&&W.n.P(0,0,.5)[2]<-1&&W.w.P(0,0,.5)[0]<-2)
  K.pane(s,W.s,2,1,1,1);assert.equal(s.panes.length,1);assert.ok(Math.abs(s.panes[0][0][0])<1e-9&&s.panes[0][0][2]>1)
})
