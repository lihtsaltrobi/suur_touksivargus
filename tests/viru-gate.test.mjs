// B2142: the Viru Gate: its shapes, what one may and may not walk through, the steps and the terrace over the kiosks, the
// ground from the server, the place kept free, and its stand-in in the far town.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {T} from '../public/art.js'
import * as R from '../public/viru-gate-rules.js'
import {viruGate,posts,barriers,ivy} from '../public/viru-gate-art.js'
import {viruGrades,viruStreets,source} from '../server/viru-gate.mjs'
import {prepare} from '../public/grades.js'
import {terrain} from '../public/streets.js'
import {inside} from '../public/shapes.js'
import {unpack} from '../public/oldtown-rules.js'
import {unpackFar} from '../public/oldtown-far-rules.js'
import {parts,shell,town,farTown} from '../tools/viru-gate-far.mjs'

const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8')
// A tile as the page has it, over an elevation model as smooth as the real one is there.
const tile=()=>({x:900,z:300,grid:new Float32Array(17*17).fill(7),grades:prepare(JSON.parse(JSON.stringify(viruGrades(3,1))),R.datum)})
const t=tile(),above=(x,z)=>terrain(t,x,z)+R.datum,on=(x,z)=>R.floorAt(x,z,terrain(t,x,z))
const solids=barriers(above)
// What a walker with his feet at y (a game height) runs into at x,z.
const hit=(x,z,y,r=.28)=>solids.some(s=>inside(s,x,z,r)&&s.h>y+.35&&(s.base??-99)<y+1.8)
const walk=(line,r)=>{let y=null;const at=[];for(let k=1;k<line.length;k++){const [a,b]=[line[k-1],line[k]],l=Math.hypot(b[0]-a[0],b[1]-a[1]);for(let s=0;s<=l;s+=.05){const x=a[0]+(b[0]-a[0])*s/l,z=a[1]+(b[1]-a[1])*s/l,h=on(x,z);if(hit(x,z,h,r))return `stopped at ${x.toFixed(2)},${z.toFixed(2)}`;if(y!==null&&Math.abs(h-y)>.12)return `a jump of ${(h-y).toFixed(2)} at ${x.toFixed(2)},${z.toFixed(2)}`;y=h;at.push(h)}}return at}
const free=line=>{const got=walk(line);assert.ok(Array.isArray(got),got);return got}

test('the gate is as big as the real one',()=>{
  assert.match(source,/Maa- ja Ruumiamet, ALS/)
  const [s,n]=R.towers;for(const w of R.towers){assert.ok(w.tip-R.STREET>15.5&&w.tip-R.STREET<16.8);assert.ok(w.r>2.1&&w.r<2.6)}
  assert.ok(Math.abs(Math.hypot(s.x-n.x,s.z-n.z)-14.9)<.3,'the towers stand as far apart')
  assert.ok(R.APEX>3&&R.APEX<3.6);assert.ok(R.house.ridge-R.STREET<R.towers[0].tip-R.STREET)
})
test('one walks under both arches and between the towers, and through no tower or wall',()=>{
  free([[901,211.65],[907.4,211.65],[914,211.65]]);free([[907,188.7],[912.6,189],[917,190.2]])
  for(const z of [197.2,199.5,201.5])free([[890,z],[935,z]])
  // The mapped ways of the walkers: through the southern arch and along the flowers, and along the streets.
  free([[899.5,211.9],[906.1,212],[908.5,211.7],[912.6,211.7],[918.1,211.1],[974.7,205.3],[992.9,203.5]].map(p=>[p[0],Math.min(p[1],211.75)]))
  free([[900.8,199.5],[898.2,221.8],[896,226]]);free([[900.5,199.9],[933.4,201.6],[977.5,196.4]])
  for(const w of R.towers)for(let a=0;a<6.28;a+=.3){const got=walk([[w.x+Math.cos(a)*3.3,w.z+Math.sin(a)*3.3],[w.x,w.z]]);assert.match(String(got),/stopped/,'into the tower from '+a)}
  for(const [a,b] of [[[900,216],[908,217.5]],[[930,205],[930,214]],[[916,218.5],[911,218.5]],[[890,235],[902,240]]])assert.match(String(walk([a,b])),/stopped/,a+' '+b)
  // A lorry's width is free in the street, whatever drives there.
  for(let x=895;x<930;x+=.5)for(let z=197.4;z<=201.6;z+=.5)assert.ok(!hit(x,z,on(x,z),.1),x+' '+z)
})
test('the steps go up to the terrace over the kiosks without a jump, the same for everybody',()=>{
  const up=free([[912.62,211.6],[912.62,221.5],[912.9,223.3],[914.05,224.9],[915.8,228],[920,226],[930,217],[960,213.8]])
  assert.ok(up.at(-1)-up[0]>3);const west=free([[901.5,223.45],[905.7,223.45],[909.5,223.45],[912.6,223]]);assert.ok(west.at(-1)-west[0]>1.5)
  // The deck meets the ground behind it, and no earth comes through the steps, the deck or the hill's wall.
  for(const d of R.decks)for(let i=0;i<d.length;i++){const a=d[i],b=d[(i+1)%d.length];for(let f=.05;f<1;f+=.05){const x=a[0]+(b[0]-a[0])*f,z=a[1]+(b[1]-a[1])*f,[s,q]=R.along(x,z);if(q>6.9&&s>8&&s<R.K.len-2)assert.ok(Math.abs(on(x,z-.1)-on(x,z+.1))<.2,x+' '+z)}}
  for(let x=904;x<916;x+=.2)for(let z=213;z<226;z+=.2)if(R.look(x,z))assert.ok(terrain(t,x,z)+R.datum<R.found.tread+.03,'earth over the steps at '+x.toFixed(1)+' '+z.toFixed(1)+': '+(above(x,z)-R.found.tread).toFixed(2))
  for(let s=0;s<R.K.len;s+=.5)for(const d of [-1.5,-.5,.05]){const [x,z]=R.kiosk(s,d);assert.ok(above(x,z)<7.35,'earth before the kiosks at '+x.toFixed(1)+' '+z.toFixed(1)+': '+above(x,z).toFixed(2))}
  const l=R.hill.line;for(let i=1;i<l.length;i++)for(let f=.05;f<1;f+=.05){const x=l[i-1][0]+(l[i][0]-l[i-1][0])*f-.4,z=l[i-1][1]+(l[i][1]-l[i-1][1])*f-.2;assert.ok(above(x,z)-above(x-1.4,z-.65)<.7,'earth before the wall at '+x.toFixed(1)+' '+z.toFixed(1)+': '+(above(x,z)-above(x-1.4,z-.65)).toFixed(2))}
  const other=tile();for(let x=903;x<980;x+=1.3)for(let z=206;z<230;z+=1.1)assert.equal(R.floorAt(x,z,terrain(other,x,z)),on(x,z))
  assert.equal(R.floorAt(930,215,-3,false),-3,'before the ground has come nothing is over it');assert.equal(R.treadAt(912.62,217,-9),null)
})
test('the ground patch lies on the vertices of the tile\'s mesh, and only in its tile',()=>{
  const [p]=viruGrades(3,1),fine=300/96;assert.equal(viruGrades(3,0).length+viruGrades(2,1).length,0)
  assert.equal(p.h.length,p.cols*p.rows);assert.equal(p.step,fine);for(const v of [(p.x-750)/fine,(p.z-150)/fine])assert.equal(v,Math.round(v))
  assert.ok(p.x>750&&p.z>150&&p.x+(p.cols-1)*fine<1050&&p.z+(p.rows-1)*fine<450);assert.ok(p.h.every(h=>h>6&&h<12.5))
})
test('a place before the gate stays open for what is to come (B2034), beside the street',()=>{
  const {x,z,r}=R.place;for(let a=0;a<6.28;a+=.2)for(const f of [0,.5,.98]){const u=x+Math.cos(a)*r*f,v=z+Math.sin(a)*r*f;assert.ok(R.taken(u,v)&&!hit(u,v,on(u,v)))}
  assert.ok(!R.taken(890,199)&&!R.taken(950,196),'the rest is not kept')
})
test('it is drawn in four meshes, lit by the lamps\' clock, the ivy goes by the season',()=>{
  const q={...tile(),g:new T.Group(),solids:[],lamps:[]};for(const _ of viruGate(q));const list=[];q.g.traverse(o=>o.isMesh&&o.name.startsWith('Viru')&&list.push(o))
  assert.equal(list.length,4);assert.equal(q.solids.length,solids.length+posts.length);assert.equal(q.lamps.length,posts.length)
  let n=0;for(const m of list){const p=m.geometry.attributes.position;assert.ok(p.array.every(Number.isFinite),m.name);n+=(m.geometry.index?.count??p.count)/3;assert.ok(Math.max(...p.array.slice(0,3000).map(Math.abs))<70,'near its own middle')}
  assert.ok(n<26000,n+' triangles');const glow=list[0].geometry.attributes.color;assert.equal(glow.itemSize,4)
  const a=Array.from({length:glow.count},(_,i)=>glow.getW(i));assert.ok(Math.min(...a)<.4&&Math.max(...a)>.85&&a.every(v=>v>=0&&v<=1))
  const g=ivy();assert.ok(g.userData.bare>0&&g.userData.bare<g.index.count*.65,g.userData.bare+' of '+g.index.count)
  const other={x:600,z:600,grid:t.grid,g:new T.Group(),solids:[]};for(const _ of viruGate(other));assert.equal(other.g.children.length,0)
  assert.match(read('docs/webgpu-migration.md'),/\| `viru-gate-art\.js` \|.*\| ported/)
})
test('the old houses of the 3D data make room, near by and far off',()=>{
  const data=JSON.parse(gunzipSync(readFileSync(new URL('../server/oldtown.json.gz',import.meta.url)))),mine=data.tiles['3,1'].filter(h=>h[3]!==null).map(unpack).filter(R.replaces)
  assert.deepEqual(mine.map(h=>+h.top.toFixed(1)).sort((a,b)=>a-b),[3.6,13.3,16.1,16.3]);for(const [,list] of Object.entries(data.tiles))for(const h of list)if(R.replaces({x:h[2],z:h[4]}))assert.ok(data.tiles['3,1'].includes(h))
  assert.ok(!R.replaces({x:919.7,z:182.3})&&!R.replaces({x:954.8,z:176.9}),'the neighbours stay')
  const far=new Uint8Array(gunzipSync(readFileSync(new URL('../public/oldtown-far.bin',import.meta.url)))),f=unpackFar(far),there=f.houses.filter(R.replaces)
  assert.equal(there.length,parts().filter(p=>!p.way).length)
  let top=-99;for(const h of there)for(let i=h.first;i<h.first+h.count;i++)top=Math.max(top,f.position[i*3+1]);assert.ok(Math.abs(top-(R.towers[0].tip-R.datum))<.11,top)
  // Running the tool again changes nothing.
  assert.deepEqual(farTown(far),far);const was=JSON.stringify(data);assert.equal(JSON.stringify(town(data)),was)
  // Outward: every wall looks away from its part's middle.
  for(const p of parts())for(const [a,b,c] of shell(p).walls){const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[c[0]-a[0],c[1]-a[1],c[2]-a[2]],n=[u[1]*v[2]-u[2]*v[1],u[0]*v[1]-u[1]*v[0]];const m=p.plan.reduce((s,q)=>[s[0]+q[0]/p.plan.length-0,s[1]+q[1]/p.plan.length],[-p.x,-p.z]);assert.ok(n[0]*((a[0]+b[0]+c[0])/3-m[0])+n[1]*((a[2]+b[2]+c[2])/3-m[1])>0)}
})
test('the hooks: heights, feet, wheels, walkers, the stone ground and old tiles',()=>{
  assert.match(read('public/city.js'),/onViru\(X,Z,h,!!t\.grid\)/);assert.match(read('public/city.js'),/if\(viruPlace\(house\)\)continue/);assert.match(read('public/city.js'),/\.\.\.plansOn\(t\)/)
  assert.match(read('public/foot-plant.js'),/viruStep\(u,v,g\)/);assert.match(read('public/rides.js'),/viruStep\(/);assert.match(read('public/road-art.js'),/onViruSteps\(X,Z\)/);assert.match(read('public/tile-prep-rules.js'),/tile:11/)
})
test('no walker\'s path of the map leads through the flowers or the walls beside the steps',()=>{
  const row={line:[[913.4,213.8],[978.1,207.5],[978.1,210.9],[949.2,213.4],[948,213.4],[947.5,213.5],[924.2,215.9],[914,217.2],[913.4,213.8]],width:2}
  const stage={line:[[945.4,228],[923.7,217.1],[914.6,218.3],[914.7,223.8],[914.1,225],[913,225],[912.4,227.2],[909.7,232.8],[945.4,228]],width:2},street={line:[[900,200],[933,201]],name:'Viru'}
  const got=viruStreets(3,1,[row,stage,street]);assert.deepEqual(got.map(w=>w.line.length),[2,3,2]);assert.equal(got.at(-1),street)
  const list=[row,stage];assert.equal(viruStreets(3,0,list),list)
})
