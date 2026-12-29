// B2193: the towers and the town wall from one table: sizes, whole shapes, what stops a walker and what lets one through.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {T} from '../public/art.js'
import {terrain} from '../public/streets.js'
import {inside} from '../public/shapes.js'
import {unpack,kinds} from '../public/oldtown-rules.js'
import {towers as table,walls} from '../public/town-wall-table.js'
import * as R from '../public/town-wall-rules.js'
import {townWall} from '../public/town-wall-art.js'
import {wallStreets} from '../server/town-wall.mjs'
import {pack,without,runs,outside} from '../tools/town-wall-pack.mjs'
import {areaOf} from '../tools/oldtown-roofs.mjs'

const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8')
const data=JSON.parse(gunzipSync(readFileSync(new URL('../server/oldtown.json.gz',import.meta.url)))),D=R.datum
// Tiles whose ground is the height at the foot of the nearest tower: near enough for what follows the ground.
const footOf=(x,z)=>R.towers.reduce((s,t)=>Math.hypot(t.x-x,t.z-z)<Math.hypot(s.x-x,s.z-z)?t:s).ground
// In a length of the wall, its gallery and all.
const inWall=(x,z)=>R.lengths.some(({row,a,b,n})=>{const c=(x-a.x)*n[0]+(z-a.z)*n[1],s=(x-a.x)*n[1]-(z-a.z)*n[0],l=(b.x-a.x)*n[1]-(b.z-a.z)*n[0],u=[...row.wall,row.walk?.out??0,row.ledge?.[0]??0,...(row.roof??[]).map(v=>v[0])];return s>-.3&&s<l+.3&&c>Math.min(...u)-.2&&c<Math.max(...u)+.2})
const N=17,keys=[...new Set([...R.towers,...R.lengths,...R.rims].map(q=>q.tile))]
const tileOf=key=>{const [i,j]=key.split(',').map(Number),x=i*300,z=j*300;return {x,z,grid:Float32Array.from({length:N*N},(_,k)=>footOf(x-150+k%N*300/(N-1),z-150+Math.floor(k/N)*300/(N-1))),g:new T.Group(),solids:[]}}
const ground=(x,z)=>{const [i,j]=R.keyOf({x:Math.round(x/300)*300,z:Math.round(z/300)*300}).split(',');return terrain(grounds.get(i+','+j)??tileOf(i+','+j),x,z)+D}
const grounds=new Map(keys.map(k=>[k,tileOf(k)]))
// Everything made once, with how often the making of a tile pauses.
const made=new Map(),pauses=new Map()
for(const k of keys){const t=tileOf(k),g=townWall(t);let n=0;while(!g.next().done)n++;made.set(k,t);pauses.set(k,n)}
const meshes=[...made.values()].flatMap(t=>t.g.children.flatMap(g=>g.children.map(m=>({m,g,t})))),solids=[...made.values()].flatMap(t=>t.solids)
// All triangles by squares of 8 m, for rays.
const cells=new Map(),tris=[]
for(const {m,g} of meshes){const p=m.geometry.attributes.position;assert.equal(m.geometry.index,null);for(let i=0;i<p.count;i+=3){
  const q=[0,1,2].map(k=>[p.getX(i+k)+g.position.x,p.getY(i+k),p.getZ(i+k)+g.position.z]),xs=q.map(v=>v[0]),zs=q.map(v=>v[2]);tris.push(q)
  for(let a=Math.floor(Math.min(...xs)/8);a<=Math.floor(Math.max(...xs)/8);a++)for(let b=Math.floor(Math.min(...zs)/8);b<=Math.floor(Math.max(...zs)/8);b++){const k=a+','+b;if(!cells.has(k))cells.set(k,[]);cells.get(k).push(q)}
}}
// The first triangle a ray from o along d meets within `far`: {t, front: whether it looks at the ray}.
function hit(o,d,far){
  const seen=new Set();for(let s=0;s<=far;s+=2)for(const u of [-1,0,1])for(const v of [-1,0,1])for(const q of cells.get(Math.floor((o[0]+d[0]*s)/8+u*.5)+','+Math.floor((o[2]+d[2]*s)/8+v*.5))??[])seen.add(q)
  let best=null
  for(const [a,b,c] of seen){
    const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[c[0]-a[0],c[1]-a[1],c[2]-a[2]],n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],k=n[0]*d[0]+n[1]*d[1]+n[2]*d[2];if(Math.abs(k)<1e-9)continue
    const w=[o[0]-a[0],o[1]-a[1],o[2]-a[2]],t=-(n[0]*w[0]+n[1]*w[1]+n[2]*w[2])/k;if(t<0||t>far||best&&t>=best.t)continue
    const p=[w[0]+d[0]*t,w[1]+d[1]*t,w[2]+d[2]*t],l=n[0]**2+n[1]**2+n[2]**2,cr=(e,f)=>[e[1]*f[2]-e[2]*f[1],e[2]*f[0]-e[0]*f[2],e[0]*f[1]-e[1]*f[0]],dot=(e,f)=>e[0]*f[0]+e[1]*f[1]+e[2]*f[2]
    const g=dot(cr(p,v),n)/l,h=dot(cr(u,p),n)/l;if(g>=-1e-6&&h>=-1e-6&&g+h<=1+1e-6)best={t,front:k<0}
  }
  return best
}
const stops=(x,z,y,r=.3)=>solids.some(o=>x>o.minX-r&&x<o.maxX+r&&z>o.minZ-r&&z<o.maxZ+r&&(o.roofAt?.(x,z)??o.h)>y+.9&&!(o.base>y+1.8)&&inside(o,x,z,r))

test('the table: names, places and heights that a tower can have',()=>{
  assert.equal(new Set(table.map(t=>t.id)).size,23);assert.equal(new Set(walls.map(w=>w.id)).size,walls.length)
  for(const t of R.towers){
    assert.ok(t.eaves-t.ground>9&&t.eaves-t.ground<31,t.id);assert.ok(t.flat||t.tip>t.eaves&&R.within(t.edge,...t.apex),t.id+': the point is over it')
    assert.ok(areaOf([t.edge])>15&&areaOf([t.wall])<=areaOf([t.edge])+1e-9&&areaOf([t.shaft])<=areaOf([t.wall])+1e-9,t.id)
    for(const ring of [t.edge,t.wall,t.shaft,t.foot,t.solid])for(let i=0;i<ring.length;i++){const [a,b,c]=[0,1,2].map(k=>ring[(i+k)%ring.length]);assert.ok((b[0]-a[0])*(c[1]-b[1])-(b[1]-a[1])*(c[0]-b[0])>-1e-6,t.id+' bulges outward all round')}
    for(const [h] of [...t.ports??[],...(t.on??[]).map(o=>[o[1]])])assert.ok(h>=t.ground&&h<t.eaves,t.id+': openings are in the wall')
  }
  // As high as the laser saw them: Kiek in de Kök, Paks Margareeta, Pika jala väravatorn, over their street.
  const high=id=>{const t=R.towers.find(t=>t.id===id);return Math.round((t.tip??t.flat.top)-t.ground)};assert.deepEqual(['kiek','margareeta','pikk'].map(high),[41,18,27])
  for(const w of walls){assert.ok(w.wall[1]-w.wall[0]>.79&&w.line.length>1&&(w.top!==undefined||w.roof),w.id);assert.ok(!Array.isArray(w.top)||w.top.length===w.line.length,w.id)}
  assert.match(read('public/town-wall-table.js'),/ALS point cloud of 2024/);assert.match(read('tools/measure-town-wall.py'),/town-wall-table\.js/)
})
test('every tower is shut all round and over, and as wide as it was measured',()=>{
  for(const t of R.towers){
    const [cx,cz]=t.mid
    for(let i=0;i<24;i++){
      const a=i/24*Math.PI*2+.03,d=[-Math.cos(a),0,-Math.sin(a)],out=R.facing(t,a,t.edge),r=Math.hypot(out.at[0]-cx,out.at[1]-cz)
      if(!inWall(cx-d[0]*(r+1.5),cz-d[2]*(r+1.5))&&!inWall(cx-d[0]*(r+.6),cz-d[2]*(r+.6)))for(const h of [t.ground+(t.gate?t.gate.apex+1.2:1.2),(t.ground+t.eaves)/2,t.eaves-2.2]){
        const f=hit([cx-d[0]*(r+1.5),h,cz-d[2]*(r+1.5)],d,r+1.5)
        assert.ok(f?.front,`${t.id} open at ${a.toFixed(2)}, ${h}`);assert.ok(f.t<3.6,`${t.id} a wall ${f.t} m in at ${a.toFixed(2)}, ${h}`)
      }
      for(const s of [.15,.55,.93]){const x=cx+(out.at[0]-cx)*s,z=cz+(out.at[1]-cz)*s,f=hit([x,90,z],[0,-1,0],90);assert.ok(f?.front,t.id+' roof open');const want=R.roofOf(t,x,z) // the vane's ball sits on the point
        if(!t.pipe&&want!==undefined&&!t.flat&&!inWall(x,z))assert.ok(90-f.t-want>-.6&&90-f.t-want<(s<.2?1.7:.6),`${t.id} roof ${90-f.t}, measured ${want}`)}
    }
  }
})
test('the wall is whole from end to end, seen from both sides and from above',()=>{
  for(const q of R.lengths){
    const {row,a,b,n}=q,x=(a.x+b.x)/2,z=(a.z+b.z)/2,g=ground(x,z);if(R.towers.some(t=>R.within(R.grown(t.foot,2),x,z)))continue
    const reach=row.walk?6:4.5,top=Math.min(...[a.top,b.top,...(row.roof??[]).map(v=>v[1]),row.walk?.deck].filter(v=>v!==undefined))
    const low=q.gate?Math.max(R.archAt(q.gate,a.u),R.archAt(q.gate,b.u),q.gate.spring)+g+.35:g+.6
    for(const h of [low,(low+top)/2,top-.4])if(h>=low&&h<top)for(const s of [1,-1]){
      const f=hit([x+n[0]*reach*s,h,z+n[1]*reach*s],[-n[0]*s,0,-n[1]*s],reach*2)
      assert.ok(f?.front&&f.t<reach*2-.3,`${row.id} open at ${x.toFixed(1)},${z.toFixed(1)}, ${h.toFixed(1)} m, side ${s}`)
    }
    const c=(row.wall[0]+row.wall[1])/2;assert.ok(hit([x+n[0]*c,90,z+n[1]*c],[0,-1,0],80)?.front,row.id+' open above')
  }
  // Tower to tower without a gap, but where a gate is or houses stand between.
  const runs=[['nunna','sauna',[454.35,-94.6],[452.6,-111],[451.1,-124.3]],['sauna','kuldjala',[451.3,-128.9],[464.6,-167.1]],['koismae','plate',[596,-273.8],[621.5,-300.75]],['plate','epping',[631.7,-312],[634.6,-315.2],[663.4,-347]],['epping','grusbeke',[665.6,-349.2],[668.4,-352.4],[699.9,-388.5]],['munkade','hellemann',[867.5,1.7],[873.6,24.4],[876.5,48.1],[877.75,72.1],[878.9,98]],['talli','neitsi',[367.4,314],[367.6,330],[370.3,347],[374.8,358.4]],['neitsi','kiek',[379.6,364.8],[390.7,374.6]]]
  const gates=walls.flatMap(w=>w.gates??[])
  for(const [a,b,...l] of runs)for(let i=1;i<l.length;i++){const [p,q]=[l[i-1],l[i]],m=Math.hypot(q[0]-p[0],q[1]-p[1]);for(let s=0;s<=m;s+=.4){const x=p[0]+(q[0]-p[0])*s/m,z=p[1]+(q[1]-p[1])*s/m;if(!gates.some(g=>Math.hypot(g.at[0]-x,g.at[1]-z)<g.half+.6))assert.ok(stops(x,z,ground(x,z)-D,.9),`${a}-${b}: a hole at ${x.toFixed(1)},${z.toFixed(1)}`)}}
})
test('nobody walks through a tower or the wall, and everybody through the gates',()=>{
  for(const t of R.towers){for(let i=0;i<16;i++){const a=i/16*Math.PI*2,f=R.facing(t,a,t.solid),x=f.at[0]-Math.cos(a)*.2,z=f.at[1]-Math.sin(a)*.2;if(!t.gate)assert.ok(stops(x,z,t.ground-D),t.id+' lets one in')}
    // One lands on its roof, not in it.
    const s=solids.find(s=>s.line&&R.within(s.line,...t.mid));assert.ok(s.roofAt(...t.mid)>t.eaves-D-4,t.id)}
  for(const q of R.lengths){const x=(q.a.x+q.b.x)/2+q.n[0]*(q.row.wall[0]+q.row.wall[1])/2,z=(q.a.z+q.b.z)/2+q.n[1]*(q.row.wall[0]+q.row.wall[1])/2;if(!q.gate&&Math.min(q.a.top??99,q.b.top??99)>ground(x,z)+1.4)assert.ok(stops(x,z,ground(x,z)-D),q.row.id+' lets one through at '+x+','+z)}
  // The game's own ways (server/geo.mjs) where they cross it, a person's width free.
  const ways={'Nunne':[[446,-104.3],[460,-103.9]],'Nunne kõrval':[[448,-109.2],[458,-108.8]],'Lippe':[[550.3,-240],[547.9,-250],[546.8,-254.5]],'Plate juures':[[606.3,-309.7],[618.9,-297.6],[620.7,-296.1],[629.1,-299.9]],'Bremeni käik':[[834,-99.5],[843.5,-97.3]],
    'Pikk':[[846.4,-452],[845.7,-461],[845.2,-470]],'Pikk jalg':[[483.5,79.4],[482.3,80.5],[475,86.1],[472.2,89.5]],'Lühike jalg':[[391.3,263.1],[386.7,262],[383.9,259.8]],'Taani kuninga aed':[[370.1,297.9],[373.5,297.8]]}
  for(const [name,l] of Object.entries(ways)){for(let i=1;i<l.length;i++){const m=Math.hypot(l[i][0]-l[i-1][0],l[i][1]-l[i-1][1]);for(let s=0;s<=m;s+=.25){const x=l[i-1][0]+(l[i][0]-l[i-1][0])*s/m,z=l[i-1][1]+(l[i][1]-l[i-1][1])*s/m;assert.ok(!stops(x,z,ground(x,z)-D),`${name} shut at ${x.toFixed(1)},${z.toFixed(1)}`)}}
    assert.ok([...made.values()].some(t=>t.lids?.some(b=>l.some((p,i)=>i&&[.25,.5,.75,1].some(f=>inside(b,l[i-1][0]+(p[0]-l[i-1][0])*f,l[i-1][1]+(p[1]-l[i-1][1])*f,.5))))),name+' has a lid for the camera')
    // And nothing hangs in the opening: a look along the way at eye height goes through.
    const [p,q]=[l[0],l.at(-1)];if(l.length===2){const m=Math.hypot(q[0]-p[0],q[1]-p[1]),x=(p[0]+q[0])/2,z=(p[1]+q[1])/2;assert.equal(hit([p[0],ground(x,z)+1.5,p[1]],[(q[0]-p[0])/m,0,(q[1]-p[1])/m],m),null,name+' is walled up')}}
  // The paths of the map on the wall itself and through it are no ways of walkers.
  const top={line:[[867.9,1.5],[878.7,102.8],[870.5,180.9]]},yard={line:[[824.4,-139.5],[824.4,-150],[826,-150],[829,-150],[829,-145],[829,-141],[827,-139.5],[825,-139.5],[824.4,-139.5]]},street={line:[[860,0],[861,40]]}
  const got=wallStreets([top,yard,street]);assert.equal(got.length,2);assert.ok(got[0].line.every(p=>p[0]<828));assert.equal(got[1],street);const none=[street];assert.equal(wallStreets(none),none)
})
test('built in small steps, few meshes, no material of its own',()=>{
  // It can pause after every tower, every length of wall and every solid (build-steps.js late()), so no step holds more than one.
  for(const [k,n] of pauses){const things=[R.towers,R.lengths,R.rims].reduce((s,l)=>s+l.filter(q=>q.tile===k).length,0);assert.ok(n>=things+made.get(k).solids.length,`${k}: ${n} pauses for ${things} things`)}
  let n=0;const looks=new Set();for(const t of made.values()){assert.ok(t.g.children.length<2);const list=t.g.children.flatMap(g=>g.children);assert.ok(list.length<=3);for(const m of list){assert.ok(m.material.isMaterial,m.name+' has a material, not the steps that make it');if(!m.name.endsWith('katused'))looks.add(m.material);assert.ok(m.name.startsWith('Linnamüür'));assert.ok(m.geometry.attributes.position.array.every(Number.isFinite));n+=m.geometry.attributes.position.count/3}}
  assert.ok(looks.size<=2,looks.size+' materials');assert.ok(n>20000&&n<45000,n+' triangles')
  const far={x:3000,z:3000,g:new T.Group(),solids:[]};for(const _ of townWall(far));assert.ok(!far.g.children.length&&!far.solids.length)
  assert.ok(R.taken(452,-111)&&R.taken(400,415)&&!R.taken(700,0))
  const code=read('public/city.js');assert.match(code,/if\(wallPlace\(house\)\)continue/);assert.match(code,/\.\.\.wallPlans\(t\)/);assert.match(code,/steps\(t,'linnamüür',townWall\(t\)\)/);assert.match(read('server/geo.mjs'),/wallStreets\(/)
  assert.match(read('docs/webgpu-migration.md'),/\| `town-wall-art\.js` \|.*\| ported/)
})
test('the 3D data\'s own towers and walls are gone, and the houses at them whole',()=>{
  const list=Object.values(data.tiles).flat(),mine=list.filter(h=>h[1]===R.STAND_IN)
  assert.ok(mine.length>=R.towers.length+50);assert.ok(list.every(h=>h[3]!==null||h[1]===R.STAND_IN),'no loose piece of wall is left')
  for(const t of R.towers){assert.equal(mine.filter(h=>h[3]!==null&&Math.hypot(h[2]-t.mid[0],h[4]-t.mid[1])<1).length,1,t.id)
    // No house has a roof or a wall in the tower.
    const core=R.grown(t.shaft,-.6);for(const raw of list)if(raw[1]!==R.STAND_IN&&raw[3]!==null&&Math.hypot(raw[2]-t.x,raw[4]-t.z)<70){const h=unpack(raw);for(let i=0;i<h.roofs.length;i+=10){const x=h.x+(h.roofs[i+1]+h.roofs[i+4]+h.roofs[i+7])/30,z=h.z+(h.roofs[i+3]+h.roofs[i+6]+h.roofs[i+9])/30;assert.ok(!R.within(core,x,z),t.id+' has a roof of '+h.x+','+h.z+' in it')}
      if(h.kind!==kinds.church)for(const b of h.blocks)assert.ok(!R.within(b.line,...t.mid)||b.holes?.some(l=>R.within(l,...t.mid)),t.id+' stands in '+h.x+','+h.z)}}
  const was=JSON.stringify(data);pack(data);assert.ok(JSON.stringify(data)===was,'the tool again changes nothing')
})
test('cutting: a bite, a hole, nothing and all',()=>{
  const sq=(x,z,r)=>[[x-r,z-r],[x+r,z-r],[x+r,z+r],[x-r,z+r]],size=l=>l.reduce((s,p)=>s+areaOf(p),0),big=[sq(0,0,5)]
  assert.ok(areaOf(big)>0);const bite=without(big,sq(5,1,2));assert.equal(bite.length,1);assert.ok(Math.abs(size(bite)-92)<.1)
  const hole=without(big,sq(.3,0,2));assert.equal(hole[0].length,2);assert.ok(Math.abs(size(hole)-84)<.1);assert.equal(without(big,sq(20,0,2)).length,1);assert.equal(without(big,sq(.1,0,9)).length,0)
  assert.equal(without(big,[[-1,-9],[1,-9],[1,9],[-1,9]]).length,2)
  assert.deepEqual(runs([-10,0],[10,0],sq(0,0,5)),[[0,.25],[.75,1]]);assert.equal(outside([[-10,3,-1],[10,3,-1],[10,3,1],[-10,3,1]],sq(0,0,5)).length,2)
})
