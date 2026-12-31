// B2157: Tallinn's mapped stairs: flights and landings from a line, a count and the measured ground; the same heights for the server and the
// page; treads, feet and handrails.
import test from 'node:test'
import assert from 'node:assert/strict'
import {countOf,flightsOf,layStair,profileOf,lengths,trimmed,straighter,bendsOf,underStreets,onStreet,drivable,KERB,pointAt,corners,fitUnder,footprint,nodeAt,CELL,RISE,STEP} from '../server/stair-lay.mjs'
import {stairs,patches,stairGrades,source} from '../server/stairs.mjs'
import {prepare,patched,walks} from '../public/grades.js'
import {terrain,footing,datum} from '../public/streets.js'
import {runsOf,topAt,treadsOf,railsOf,edgesOf,stairAt,onSteps} from '../public/stairs-rules.js'
import {treadTop} from '../public/foot-plant-rules.js'
import {stairs as draw,drawnBy} from '../public/stairs-art.js'
import {finish} from '../public/build-steps.js'
import {T} from '../public/art.js'
import {data} from '../server/geo.mjs'
import {groundPlane,sparse,whole} from '../public/ground-plane.js'

const near=(a,b,e=1e-6)=>Math.abs(a-b)<e
// Two flights of ten steps of 30 cm with a landing of two metres between, 15 cm a step, on x from 0 to 8.
const bank=x=>10+(x<0?0:x<3?x/2:x<5?1.5:x<8?1.5+(x-5)/2:3)
const lay=(line,ground,count)=>{const p=profileOf(line,ground),c=countOf(p.at(-1)-p[0],count,lengths(line).at(-1));return {c,p,line:layStair(line,p[0],p.at(-1),c.n,p)}}
const grade=(line,n,more={})=>prepare([{kind:'stair',walk:1,width:2.2,blend:0,steps:n,line,...more}],0)[0]
// How far, in degrees, a tread's front edge is from square to its flight at the worst, or from the edge of the tread before it.
function crooked(g){
  const e=edgesOf(g);let worst=0,last=null
  const turn=(a,b)=>{const d=Math.abs(Math.atan2(a[0]*b[1]-a[1]*b[0],a[0]*b[0]+a[1]*b[1]))*180/Math.PI;return d}
  for(const q of treadsOf(g)){
    if(!q.step){last=null;continue}
    const cut=s=>{const a=e(s,-1),b=e(s,1);return [b[0]-a[0],b[1]-a[1]]},mid=s=>{const a=e(s,-1),b=e(s,1);return [(a[0]+b[0])/2,(a[1]+b[1])/2]}
    const a=cut(q.s0+1e-6),b=cut(q.s1-1e-6),[p,r]=[mid(q.s0+1e-6),mid(q.s1-1e-6)]
    for(const c of [a,b])worst=Math.max(worst,Math.abs(turn([r[0]-p[0],r[1]-p[1]],c)-90),last?turn(last,c):0);last=b
  }
  return worst
}

test('a count the ground bears out stands; a missing or an impossible one comes from the climb',()=>{
  assert.deepEqual(countOf(3,20),{n:20,rise:.15,counted:true})
  const guess=countOf(3.1);assert.equal(guess.n,20);assert.equal(guess.counted,false);assert.ok(near(guess.rise,.155))
  assert.equal(countOf(3,200).counted,false);assert.equal(countOf(.1,3),null);assert.equal(countOf(NaN,3),null)
  const park=countOf(7.08,30,35);assert.equal(park.n,30);assert.equal(park.riser,RISE,'its treads lean')
})
test('the steps of a line: equal rises, both ends on the ground, the landing where the ground is level',()=>{
  const {c,p,line}=lay([[0,0],[8,0]],bank,20),g=grade(line,c.n)
  assert.ok(near(p[0],10,.02)&&near(p.at(-1),13,.02));assert.ok(near(line[0][2],p[0])&&near(line.at(-1)[2],p.at(-1)))
  const runs=runsOf(g);assert.deepEqual(runs.map(r=>r.n),[10,0,10])
  assert.ok(near(runs[1].from,3,.4)&&near(runs[1].to,5,.4),runs[1].from+'–'+runs[1].to)
  const tops=treadsOf(g).filter(q=>q.step).map(q=>q.back);assert.equal(tops.length,20)
  for(let k=1;k<20;k++)assert.ok(near(tops[k]-tops[k-1],.15,1e-3),k+' '+(tops[k]-tops[k-1]));assert.ok(near(tops.at(-1),13,.02))
})
test('a stair without a landing is one flight, though the laser wavers by some centimetres',()=>{
  const p=Array.from({length:33},(_,i)=>10+i*STEP*.5+.04*Math.sin(i*2.3));p[32]=14
  assert.deepEqual(flightsOf(p,8,27).map(q=>q.steps),[27])
})
test('what is level before the first step is the path, not the stair',()=>{
  const line=[[-4,0],[8,0]],{p}=lay(line,bank,20),runs=flightsOf(p,12,20),q=trimmed(line,runs);assert.ok(q.cut)
  assert.ok(q.line[0][0]>-1.5&&q.line[0][0]<.6,q.line[0]+'')
})
test('a line that bends has a landing there, and its steps are square to their flight',()=>{
  const slope=(x,z)=>5+(x<4.1?x:4.1+z)*.4,{c,line}=lay([[0,0],[4.1,0],[4.1,5]],slope,0),g=grade(line,c.n)
  for(const q of treadsOf(g))if(q.step)assert.equal(q.mid.length,0,'no step on the bend');assert.ok(crooked(g)<.2,crooked(g)+'')
  assert.equal(straighter([[0,0],[2,.1],[4,0]],.15).length,2);assert.equal(straighter([[0,0],[2,.5],[4,0]],.15).length,3);assert.equal(bendsOf([[0,0],[4,0],[0,.5]],1),null,'it turns back')
  assert.equal(layStair([[0,0],[1,0],[1,1]],0,3,19,[0,1,2,3],1.1),null,'no room for a landing')
  assert.equal(c.counted,false);assert.equal(runsOf(g).reduce((s,r)=>s+r.n,0),c.n);assert.ok(line.some(p=>near(p[0],4.1)&&near(p[1],0)),'the bend stays')
  const list=treadsOf(g);for(let k=1;k<list.length;k++)assert.ok(near(list[k].s0,list[k-1].s1))
  assert.equal(list.filter(q=>q.mid.length).length,1)
  const e=edgesOf(g),a=e(4.1-1e-9,1),b=e(4.1+1e-9,1);assert.ok(Math.hypot(a[0]-b[0],a[1]-b[1])<1e-6);assert.ok(near(Math.hypot(a[0]-4.1,a[1]),1.1*Math.SQRT2,1e-6),'the corner of its edges')
})
test('a foot stands on the tread that is drawn there, landings and leaning treads too',()=>{
  const {c,line}=lay([[0,0],[8,0]],bank,20)
  for(const g of [grade(line,c.n),grade([[0,0,5],[36,0,12]],30,{riser:RISE})])for(const q of treadsOf(g)){
    const s=(q.s0+q.s1)/2;assert.ok(near(topAt(g,s),(q.front+q.back)/2,1e-6));assert.equal(treadTop(g,s),topAt(g,s))
  }
  const g=grade(line,c.n);assert.equal(stairAt([g],4,1.05),g);assert.equal(stairAt([g],4,1.3),null);assert.ok(onSteps([g],1,0,10.5)&&!onSteps([g],4,0,11.5)&&!onSteps([g],1,0,13))
})
test('handrails: along the flights and over a short landing, none where a path comes in or a wall stands',()=>{
  const g=grade([[0,0,0],[3,0,1.5],[4.2,0,1.5],[7,0,2.9],[11,0,2.9],[13,0,3.9]],26,{rail:3}),all=railsOf(g)
  assert.deepEqual(all.map(r=>r.side),[-1,-1,1,1]);assert.ok(near(all[0].at[0],0)&&near(all[0].at.at(-1),7.3)&&near(all[1].at[0],10.7)&&near(all[1].at.at(-1),13))
  for(const r of all)for(let k=1;k<r.at.length;k++)assert.ok(r.at[k]-r.at[k-1]<=1.61)
  assert.ok(railsOf(g,s=>s>2).every(r=>r.at[0]>2));assert.equal(railsOf({...g,rail:0}).length,0)
  assert.ok(railsOf(g,()=>true,(a,b)=>!(a<5&&b>5)).filter(r=>r.side===1).length===3)
})
test('the ground under a stair is taken down until no corner of the mesh shows through, and no further than it takes',()=>{
  const line=[[0,0,0],[3,0,1.5],[6,0,3]],nodes=new Map(),h=x=>x<0?0:x<6?x/2+.6:3.6
  for(let I=40;I<60;I++)for(let J=40;J<60;J++){const [x]=nodeAt(I,J);nodes.set(I+','+J,{h:h(x),was:h(x),free:.5})}
  const pts=[...footprint(line,1.1)];assert.ok(fitUnder(pts,nodes)<.02)
  for(const q of pts){let y=0;for(const [i,j,w] of corners(q.x,q.z))y+=w*nodes.get(i+','+j).h;assert.ok(y<=q.most+.02)}
  const moved=[...nodes].filter(([,n])=>n.h<n.was-1e-6);assert.ok(moved.length&&moved.every(([k])=>{const [x,z]=nodeAt(...k.split(',').map(Number));return x>-4&&x<10&&Math.abs(z)<5}))
})

// ---- As packed ----
const tileWith=(id,grid=289)=>{const s=stairs.find(s=>s.id===id),m=s.line[s.line.length>>1],i=Math.round(m[0]/300),j=Math.round(m[1]/300);return {s,i,j,t:{x:i*300,z:j*300,grid:Array(grid).fill(s.line[0][2]),ways:[],solids:[],railings:[],grades:prepare(stairGrades(i,j),datum)}}}
const eight={'Lühike jalg':[8101214,59],'301,456':[90164722,27],'74,426':[43905254,50],'401,291':[64302188,48],'92,357':[28258412,48],'398,340':[62132541,32],'889,-419':[659298315,30],'403,534':[505522580,26]}
// By 301,456 the map counts 59, but the yard's road at its foot, which keeps its height, lies three metres higher in the game than in
// truth: what is left to climb makes 27 of the usual rise.
test('the most visible eight are there with the map\'s own number of steps',()=>{
  assert.match(source,/OpenStreetMap.*dtm-1/)
  for(const [name,[id,n]] of Object.entries(eight)){const s=stairs.find(s=>s.id===id);assert.ok(s,name);assert.equal(s.n,n,name)}
})
test('every packed stair climbs from its foot in equal, walkable steps',()=>{
  assert.ok(stairs.length>500)
  for(const s of stairs){
    const g=grade(s.line,s.n,{riser:s.riser}),rise=(s.line.at(-1)[2]-s.line[0][2])/s.n;assert.ok(rise>.08&&rise<.3,s.id+' '+rise);assert.ok(rise<.22||s.riser,s.id+' '+rise)
    assert.equal(runsOf(g).reduce((n,r)=>n+r.n,0),s.n,'steps of '+s.id)
    for(let k=1;k<s.line.length;k++)assert.ok(s.line[k][2]>=s.line[k-1][2]-1e-9,s.id+'')
    for(const r of runsOf(g))if(r.n)assert.ok(Math.abs((r.h1-r.h0)/r.n-rise)<.035,s.id+' '+(r.h1-r.h0)/r.n+' '+rise)
  }
})
test('every tread of every packed stair is square to its flight and even with its neighbour',()=>{
  for(const s of stairs){const g=grade(s.line,s.n,{riser:s.riser}),d=crooked(g);assert.ok(d<.5,s.id+' at '+s.line[0].slice(0,2)+': '+d.toFixed(1)+' degrees');assert.ok(treadsOf(g).every(q=>!q.step||!q.mid.length),s.id+'')}
})
test('both ends of every stair lie on the ground, within five centimetres',()=>{
  const h=new Map();for(const p of patches)p.h.forEach((v,k)=>v!==null&&h.set((p.at[0]+k%p.cols)+','+(p.at[1]+Math.floor(k/p.cols)),v))
  let looked=0;const off=[]
  for(const s of stairs)for(const [p,q] of [[s.line[0],s.line[1]],[s.line.at(-1),s.line.at(-2)]]){
    const d=Math.hypot(p[0]-q[0],p[1]-q[1]),at=corners(p[0]+(p[0]-q[0])/d*.2,p[1]+(p[1]-q[1])/d*.2).filter(c=>c[2]>1e-3)
    if(!at.every(([i,j])=>h.has(i+','+j)))continue // it lies on corners that are the game's own
    looked++;const y=at.reduce((y,[i,j,w])=>y+h.get(i+','+j)*w,0)-p[2];if(Math.abs(y)>.055)off.push(Math.abs(y))
  }
  assert.ok(looked>500,looked+'');assert.ok(off.length<10&&off.every(y=>y<.16),'only by a house\'s wall, where nothing lies past the end: '+off)
})
test('no street leans by a stair: the ground under every carriageway and its kerb is as it was, and no stair stands on one',async()=>{
  const by=new Map();for(const p of patches)for(let i=Math.floor(p.at[0]/96);i<=Math.floor((p.at[0]+p.cols-1)/96);i++)for(let j=Math.floor(p.at[1]/96);j<=Math.floor((p.at[1]+p.rows-1)/96);j++)by.set(i+','+j,[i,j])
  const moved=new Set();for(const p of patches)p.h.forEach((h,k)=>h!==null&&moved.add((p.at[0]+k%p.cols)+','+(p.at[1]+Math.floor(k/p.cols))))
  let looked=0
  for(const [i,j] of by.values()){
    const ways=((await data('tile',i,j))?.ways||[]).filter(drivable)
    for(const w of ways){const al=lengths(w.line),r=w.width/2+KERB*.9;for(let v=0;v<=al.at(-1);v+=1.3){const p=pointAt(w.line,v,al);if(Math.abs(p.x-i*300)>149||Math.abs(p.z-j*300)>149)continue
      for(const c of [-r,-r/2,0,r/2,r])for(const [I,J,s] of corners(p.x-p.dz*c,p.z+p.dx*c))if(s>.05){looked++;assert.ok(!moved.has(I+','+J),(w.name||'a street')+' at '+Math.round(p.x)+','+Math.round(p.z))}}}
    for(const g of stairGrades(i,j))if(g.kind==='stair'){const l=g.line,al=lengths(l);for(let v=0;v<=al.at(-1);v+=.3){const p=pointAt(l,v,al);assert.ok(!onStreet(ways,p.x,p.z,-.05),g.id+' stands on a street at '+Math.round(p.x)+','+Math.round(p.z))}}
  }
  assert.ok(looked>20000,looked+'')
})
test('the page\'s ground lies under every tread of the eight and up to their ends; the neighbour across a seam has the same corners',()=>{
  for(const [name,[id]] of Object.entries(eight)){
    const {s,t}=tileWith(id),g=t.grades.find(g=>g.id===id)
    for(const q of footprint(s.line,s.w/2))if(Math.abs(q.x-t.x)<150&&Math.abs(q.z-t.z)<150)assert.ok(terrain(t,q.x,q.z)<=q.h-datum+.1,name+' '+q.x+','+q.z+': '+(terrain(t,q.x,q.z)-q.h+datum))
    const m=g.line[1];if(stairAt([g],m[0],m[1]))assert.ok(near(footing(t,m[0],m[1],m[2]+.3),m[2],.03),name)
  }
  let seams=0
  for(const p of patches)for(const e of [0,1])for(let v=0;v<p.rows;v++)for(let u=0;u<p.cols;u++){
    const [I,J]=[p.at[0]+u,p.at[1]+v];if((e?J:I)%96||p.h[v*p.cols+u]===null)continue
    const [x,z]=nodeAt(I,J),a=e?[Math.floor(I/96),J/96-1]:[I/96-1,Math.floor(J/96)],b=e?[a[0],a[1]+1]:[a[0]+1,a[1]],h=([i,j])=>prepare(stairGrades(i,j),0).filter(g=>g.nodes).reduce((y,g)=>patched(g,x,z,y),-99)
    assert.equal(h(a),h(b));assert.ok(h(a)>-99);if(++seams>300)return
  }
  assert.ok(seams>50)
})
test('walked from end to end there is no jump: the height goes up with every stride',()=>{
  for(const [name,[id]] of Object.entries(eight)){
    const {t}=tileWith(id),g=t.grades.find(g=>g.id===id);let y=g.line[0][2]
    for(let s=0;s<=g.length;s+=.1){let k=1;while(k<g.line.length-1&&g.line[k][3]<s)k++
      const [a,b]=[g.line[k-1],g.line[k]],f=(s-a[3])/(b[3]-a[3]),x=a[0]+(b[0]-a[0])*f,z=a[1]+(b[1]-a[1])*f;if(Math.abs(x-t.x)>150||Math.abs(z-t.z)>150)break
      const was=y;y=footing(t,x,z,y);assert.ok(Math.abs(y-was)<.13,name+' at '+s+': '+(y-was))}
    assert.ok(walks(t.grades,g.line[1][0],g.line[1][1]).length)
  }
})
test('a tile draws its stairs as one mesh of little geometry, and what stands high stops a player',()=>{
  const {t}=tileWith(8101214);t.g=new T.Group();finish(draw(t))
  const meshes=[];t.g.traverse(o=>o.isMesh&&meshes.push(o));assert.equal(meshes.length,1)
  const n=meshes[0].geometry.attributes.position.count/3,steps=drawnBy(t).reduce((s,g)=>s+g.steps,0);assert.ok(steps>150&&n/steps<30,n+' triangles for '+steps+' steps')
  assert.ok(t.railings.length>20&&t.railings.every(b=>b.rail&&b.h>b.base))
  const bare={...t,grades:[],g:new T.Group()};finish(draw(bare));assert.equal(bare.g.children.length,0)
})
test('a fine ground is drawn fine only where it leaves the plain slope, within 4 mm everywhere',()=>{
  const geo=groundPlane(96),h=geo.attributes.position.array,all=geo.index.count
  for(let i=0;i<h.length;i+=3)h[i+1]=h[i]*.05+h[i+2]*.02
  h[3*(97*40+40)+1]+=.5 // one corner of the mesh, within one coarse cell
  assert.equal(sparse(geo),true)
  const p=(k,c)=>h[3*geo.index.array[k]+c];assert.equal(geo.index.count,(255*2+72)*3)
  let area=0;for(let k=0;k<geo.index.count;k+=3){const up=(p(k+1,2)-p(k,2))*(p(k+2,0)-p(k,0))-(p(k+1,0)-p(k,0))*(p(k+2,2)-p(k,2));assert.ok(up>0,'faces up');area+=up/2}
  assert.ok(Math.abs(area-90000)<1)
  whole(geo);assert.equal(geo.index.count,all)
})
