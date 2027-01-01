import test from 'node:test'
import assert from 'node:assert/strict'
import {layout,lines,ferry,toWorld,toLocal,onDeck,floorAt,rise,halfBeam} from '../public/ferry-rules.js'
import {shipSolids} from '../public/ferry-solids.js'
import {inside} from '../public/shapes.js'

for(const size of ['big','small']){
  const o=layout(size),line=lines.find(q=>q.size===size)
  const s=ferry(line,0,line.first-60),D=s.deck
  const boxes=y=>shipSolids(s,0,D+y,()=>({y:D-.07}))
  const at=(u,v)=>toWorld(s,u,v)
  const blocked=(b,x,z,y,r)=>b.h>D+y+.32&&inside(b,x,z,r)&&(b.roofAt?.(x,z)??b.h)>D+y+.32
  test(size+' flights meet the landings and carry a walker in both directions',()=>{
    for(const q of o.stairs){
      assert.ok(q.w-.2>=1.2&&q.h/q.l<=Math.tan(38*Math.PI/180))
      for(const dir of [-1,1]){
        let y=dir===1?q.y:q.y+q.h
        for(let i=-10;i<=110;i++){
          const u=q.u+dir*q.dir*q.l*(i/100-.5),v=q.v,{x,z}=at(u,v)
          const b=boxes(y)
          const obstacle=b.find(k=>blocked(k,x,z,y,.59))
          assert.ok(!obstacle,JSON.stringify({q,u,y,obstacle}))
          y=Math.max(...b.filter(k=>inside(k,x,z)&&(k.roofAt?.(x,z)??k.h)<=D+y+.32).map(k=>(k.roofAt?.(x,z)??k.h)-D))
          assert.ok(Math.abs(y-rise(q,u))<.05,JSON.stringify({q,u,y,dir}))
          assert.ok(onDeck(s,x,z,0,y))
          for(const f of o.floors)if(f.y>y+.32&&Math.abs(u-f.u)<f.l/2-.001&&Math.abs(v-f.v)<f.w/2)
            assert.ok(f.y-.3-y>=2.3)
        }
      }
    }
    assert.equal(onDeck(s,s.x,s.z,0,50),false)
  })
  test(size+' moving between ship poses preserves each place and mid-flight footing',()=>{
    const points=[...o.places,...o.stairs.map(q=>({u:q.u,v:q.v,y:q.y+q.h/2}))]
    for(const {u,v,y} of points){
      let old=s,p=at(u,v)
      for(const f of [.1,.45,.8,1]){
        assert.ok(onDeck(old,p.x,p.z,0,y))
        const next=ferry(line,0,line.first+line.sail*f),local=toLocal(old,p.x,p.z)
        p=toWorld(next,local.u,local.v)
        const b=shipSolids(next,0,D+y,()=>({y:D}))
        assert.ok(b.some(k=>inside(k,p.x,p.z)&&Math.abs(k.roofAt?.(p.x,p.z)-D-y)<.001))
        assert.ok(!b.some(k=>blocked(k,p.x,p.z,y,.32)),JSON.stringify({u,v,y}))
        old=next
      }
    }
  })
  test(size+' every landing and place belongs to the walking route between the ramps',()=>{
    // Flood each level on a 20 cm grid. Link the landings only by the flights tested above.
    const grid=n=>Math.round(n*5),index=(u,v)=>u*128+v,links=new Map(),levels=new Map()
    const spot=(deck,u,v)=>({deck,u:grid(u),v:grid(v)})
    const endpoints=[]
    for(const q of o.stairs){
      const a=spot(q.from,q.u-q.dir*(q.l/2+.8),q.v),b=spot(q.to,q.u+q.dir*(q.l/2+.8),q.v)
      endpoints.push(a,b)
      for(const [x,y] of [[a,b],[b,a]])links.set(x.deck+index(x.u,x.v),y)
    }
    for(const [deck,y] of Object.entries(o.decks)){
      const obstacles=boxes(y).filter(b=>b.h>D+y+.32)
      levels.set(deck,{seen:new Set(),y,obstacles})
    }
    const ends=[-1,1].map(f=>spot('car',f*(o.hinge-1),0))
    const queue=[ends[0]]
    function add(deck,u,v){
      const level=levels.get(deck),{seen,y,obstacles}=level,id=index(u,v)
      if(seen.has(id)||Math.abs(v)>50||Math.abs(u)>s.length*2.5)return
      if(Math.abs(floorAt(o,u/5,v/5,y)-y)>.05)return
      const {x,z}=at(u/5,v/5)
      if(obstacles.some(b=>blocked(b,x,z,y,.32)))return
      seen.add(id)
      queue.push({deck,u,v})
    }
    for(const {deck,u,v} of queue){
      add(deck,u+1,v)
      add(deck,u-1,v)
      add(deck,u,v+1)
      add(deck,u,v-1)
      const jump=links.get(deck+index(u,v))
      if(jump)add(jump.deck,jump.u,jump.v)
    }
    for(const p of [...ends,...endpoints,...o.places.map(p=>spot(p.deck,p.u,p.v))])
      assert.ok(levels.get(p.deck).seen.has(index(p.u,p.v)),JSON.stringify(p))
    if(size==='big'){
      for(const kind of ['cafe','shop','ballpit','captain','rail'])assert.ok(o.places.some(p=>p.kind===kind))
      assert.equal(o.places.filter(p=>p.kind==='binoculars').length,4)
      assert.ok(o.places.filter(p=>p.kind==='seat').length>=20)
    }
    assert.ok(o.places.every(p=>Number.isFinite(p.facing)))
  })
  test(size+' every exposed edge has a barrier, a flight or a boarding ramp',()=>{
    for(const y of new Set(Object.values(o.decks))){
      const slabs=o.floors.filter(f=>f.y===y)
      const barriers=boxes(y).filter(b=>b.h>D+y+.9)
      function check(u,v,du,dv){
        const a=u+du*.01,c=v+dv*.01
        if(slabs.some(f=>Math.abs(a-f.u)<=f.l/2&&Math.abs(c-f.v)<=f.w/2))return
        if(o.stairs.some(q=>q.y+q.h===y&&Math.abs(a-q.u)<=q.l/2&&Math.abs(c-q.v)<=q.w/2))return
        if(!y&&u===-o.hinge&&Math.abs(v)<o.open/2)return
        const {x,z}=at(u,v)
        assert.ok(barriers.some(b=>inside(b,x,z,.05)),JSON.stringify({u,v,y}))
      }
      for(const f of slabs)for(const sign of [-1,1]){
        for(let i=.02;i<f.w;i+=.04){
          const v=f.v-f.w/2+i
          if(y||Math.abs(v)<o.nose)check(f.u+sign*f.l/2,v,sign,0)
        }
        for(let i=.02;i<f.l;i+=.04){
          const u=f.u-f.l/2+i
          if(y||halfBeam(o,u)===o.beam/2)check(u,f.v+sign*f.w/2,0,sign)
          else{
            const {x,z}=at(u,sign*(halfBeam(o,u)-.18))
            assert.ok(barriers.some(b=>inside(b,x,z,.05)))
          }
        }
      }
    }
  })
  test(size+' both ramp slopes join the quay to the route and have guard rails',()=>{
    for(const end of [-1,1]){
      const ship=ferry(line,0,line.first+(end===1?line.period/2:0)-60)
      const deck=shipSolids(ship,0,D,()=>({y:D-.08}))
      for(let d=-1;d<o.ramp;d+=.04){
        const spot=v=>toWorld(ship,end*(o.hinge+d),v),{x,z}=spot(0)
        assert.ok(!deck.some(b=>blocked(b,x,z,0,.6)))
        assert.ok(deck.some(b=>inside(b,x,z,.001)&&Math.abs(b.roofAt?.(x,z)-D+.08*Math.max(0,d)/o.ramp)<.001))
        if(d>0)for(const side of [-1,1]){
          const p=spot(side*(o.open/2-.06))
          assert.ok(deck.some(b=>blocked(b,p.x,p.z,0,.01)))
        }
      }
    }
  })
}
