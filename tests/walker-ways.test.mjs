// B1778: where the street walkers may walk (walker-ways-rules.js).
import test from 'node:test'
import assert from 'node:assert/strict'
process.env.OFFLINE='1'
const {walkerWays,walkable,fast,trim}=await import('../public/walker-ways-rules.js')
const {network,edgeBetween,walk}=await import('../public/traffic.js')
const {walkOf}=await import('../public/crossings-rules.js')
const {joinStreets}=await import('../public/tile-prep-rules.js')
const {kerbs}=await import('../public/streets.js')
const {inMedian}=await import('../public/road-joins.js')

const line=(...p)=>p,legsOf=(ways,a,b,rules,seed=1)=>{const n=network(ways);return walk(n,edgeBetween(n,a,b),a,seed,rules.fit,120)}
const sampled=path=>path.slice(1).flatMap(([u,v],i)=>{const [x,z]=path[i],n=Math.max(1,Math.ceil(Math.hypot(u-x,v-z)/.4));return Array.from({length:n+1},(_,k)=>[x+(u-x)*k/n,z+(v-z)*k/n])})

test('nobody walks in the road when the pavement is taken',()=>{
  const ways=[{line:line([0,0],[100,0]),width:8,name:'Tänav'}],rules=walkerWays({ways})
  // A wall along both sides, right up to the kerb: no way, not the middle of the road.
  assert.equal(rules.plan(legsOf(ways,[0,0],[100,0],rules),{wall:(x,z)=>Math.abs(z)>4}),null)
  // On one side only: the other pavement.
  const path=rules.plan(legsOf(ways,[0,0],[100,0],rules),{wall:(x,z)=>z<-4})
  assert.ok(path.every(([,z])=>z>4))
})
test('on a divided road only the outer pavement is walked, however wide the strip between',()=>{
  for(const gap of [1,6,25]){
    const z=8+gap,ways=[{line:line([0,0],[60,0],[120,0]),width:8,oneway:true,lanes:2,name:'Laia pst'},{line:line([120,-z],[60,-z],[0,-z]),width:8,oneway:true,lanes:2,name:'Laia pst'}]
    const rules=walkerWays(joinStreets(ways,2)),mine=rules.plan(legsOf(ways,[0,0],[60,0],rules)),back=rules.plan(legsOf(ways,[0,0],[60,0],rules,2))
    for(const p of [mine,back]){assert.ok(p,'gap '+gap);for(const q of p)assert.ok(q[1]>4,'gap '+gap+': '+q)}
    const other=rules.plan(legsOf(ways,[60,-z],[120,-z],rules));for(const q of other)assert.ok(q[1]<-z-4,'gap '+gap+': '+q)
  }
})
test('a slip road and a fast carriageway have no walkers; a village road with the same limit has',()=>{
  const slip={line:line([0,0],[80,0]),width:7,oneway:true,link:true},quick={line:line([0,0],[80,0]),width:8,oneway:true,name:'Järvevana tee',limits:[[0,80,70]]},village={...quick,oneway:false}
  assert.ok(!walkable(slip)&&!walkable(quick)&&fast(quick)&&walkable(village)&&walkable({...quick,limits:[[0,40,50],[40,80,70]]}))
  for(const [w,some] of [[slip,false],[quick,false],[village,true]]){const rules=walkerWays({ways:[w]}),n=network([w]);assert.equal(!!rules.plan(walk(n,edgeBetween(n,[0,0],[80,0]),[0,0],1,()=>true,120)),some)}
})
test('a main road is crossed at a crossing, a side street anywhere, and a corner is turned on the pavement',()=>{
  const main={line:line([0,-100],[0,0],[0,100]),width:12,name:'Pärnu mnt',lanes:4},west={line:line([-60,0],[0,0]),width:7},east={line:line([0,0],[60,0]),width:7},ways=[main,west,east],rules=walkerWays({ways})
  const legs=[west,east].map(w=>({from:w.line[0],to:w.line[1],width:7,len:60,way:w,along:true}))
  for(const q of rules.plan(legs))assert.ok(q[0]<-6,'stays this side: '+q)
  const zebra=walkOf({way:main,s:112,near:110,far:114})
  const over=rules.plan(legs,{crossings:[zebra]})
  assert.ok(over.some(q=>q[0]>6))
  for(const [x,z] of sampled(over))if(Math.abs(x)<6)assert.ok(Math.abs(z-12)<2.7,x+','+z)
  // Along the main road past the side street's mouth, and round the corner into it without stepping on either.
  const along=[[[0,-100],[0,0]],[[0,0],[0,100]]].map(([from,to])=>({from,to,width:12,len:100,way:main,along:true}))
  const past=rules.plan(along);assert.ok(past.some(q=>q[1]>90)&&past.every(q=>Math.abs(q[0])>6))
  const back={from:[0,0],to:[60,0],width:7,len:60,way:east,along:true},corner=rules.plan([along[0],back])
  assert.ok(corner.some(q=>q[0]>50))
  assert.equal(sampled(corner).filter(([x,z])=>rules.asphalt(x,z,false)).length,0,JSON.stringify(corner))
})
test('trim keeps the longest good piece and ends it off the road',()=>{
  const path=[[0,0],[100,0]],bad=x=>x>30&&x<40,road=x=>x>=40&&x<45
  const out=trim(path,bad,road);assert.ok(out[0][0]>=45&&out[0][0]<46&&out.at(-1)[0]===100)
  assert.equal(trim(path,()=>false,road),path);assert.equal(trim(path,()=>true,road),null)
})
test('a pair has no place on a carriageway or beside a fast road',()=>{
  const a={line:line([0,0],[100,0]),width:8,name:'Tänav'},b={line:line([0,9],[100,9]),width:8},rules=walkerWays({ways:[a,b]})
  assert.ok(!rules.stand(a,...a.line,50,5.15,8));assert.ok(rules.stand(a,...a.line,50,-5.15,8))
})
test('the walkers of Järvevana tee and Narva mnt keep off the lanes (real tiles)',async()=>{
  const {data}=await import('../server/geo.mjs')
  for(const [i,j,least] of [[1,12,0],[0,13,20],[6,0,60]]){
    const raw=await data('tile',i,j),t={...raw,...joinStreets([...raw.ways,...raw.reach],raw.ways.length,raw.beyond,[i*300,j*300]),x:i*300,z:j*300}
    const rules=walkerWays(t),nodes=network([...t.ways,...t.reach,...t.beyond]),k=kerbs(t),crossings=k.zebras.map(walkOf);let seed=0,out=0,along=0
    for(const w of t.ways)for(let n=1;n<w.line.length;n++){
      const [a,b]=[w.line[n-1],w.line[n]];if(Math.hypot(a[0]-b[0],a[1]-b[1])<18||Math.max(Math.abs((a[0]+b[0])/2-t.x),Math.abs((a[1]+b[1])/2-t.z))>150)continue
      const path=rules.plan(walk(nodes,edgeBetween(nodes,a,b),a,++seed,rules.fit,120),{crossings,seed,onRoad:k.under})
      if(!path)continue
      out++;assert.ok(!w.link&&!fast(w),w.name)
      for(let q=1;q<path.length;q++){
        const [x,z]=path[q-1],[u,v]=path[q],L=Math.hypot(u-x,v-z);if(!L)continue
        for(let d=.25;d<L;d+=.5){const X=x+(u-x)*d/L,Z=z+(v-z)*d/L;assert.ok(!inMedian(t.medians,X,Z));if(rules.asphalt(X,Z,!!w.bridge,(u-x)/L,(v-z)/L)===3&&!crossings.some(c=>Math.hypot(c.x-X,c.z-Z)<c.hw+4))along+=.5}
      }
    }
    assert.ok(out>=least,i+','+j+': '+out+' walkers');assert.ok(along<6,i+','+j+': '+along+' m along the road')
  }
})
