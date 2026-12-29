// B2201: Jaani kirik: its measured sizes, walls nobody walks through, the paved yard round it, the drawing and its stand-in far off.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {T} from '../public/art.js'
import * as R from '../public/jaani-kirik-rules.js'
import {jaaniKirik,lit} from '../public/jaani-kirik-art.js'
import {landmarks,landmarkSource} from '../server/geo.mjs'
import {vabaduseGrades,vabadusePlaza,vabaduseSquare} from '../server/vabaduse.mjs'
import {churchesNear} from '../server/churches.mjs'
import {owner} from '../public/landmark-rules.js'
import {prepare} from '../public/grades.js'
import {terrain} from '../public/streets.js'
import {inside} from '../public/shapes.js'
import {decode} from '../public/skyline-rules.js'
import {patch,far} from '../tools/skyline-jaani.mjs'

const read=f=>readFileSync(new URL('../'+f,import.meta.url)),solids=R.solids(),entry=landmarks.find(e=>e.id===R.id)
const hit=(x,z,y=3)=>solids.some(s=>inside(s,x,z,.28)&&s.h>y+.35)
const tile=()=>({x:600,z:600,grid:Array(289).fill(17),grades:prepare(JSON.parse(JSON.stringify(vabaduseGrades(2,2))),R.datum),g:new T.Group(),solids:[]})

test('as big as the laser survey has it',()=>{
  const near=(a,b,d=.35)=>assert.ok(Math.abs(a-b)<=d,a+' '+b)
  near(R.nave.ridge,41.85);near(R.aisle.eaves,28.5);near(R.tower.capped,52.95);near(R.tower.half*2,6.5);near(R.lantern.head+.42,57.7);near(R.porch.peak,28.8);near(R.annex.ridge,28.35);near(R.annex.out*2,42.7);near(R.aisle.half*2,26.7)
  assert.ok(R.lantern.cross>67.4&&R.lantern.cross<68.5);assert.ok(R.tower.half*2<R.porch.half*2,'a slender tower')
  const [u,w]=R.own(...R.at(12.3,-4.5));near(u,12.3,.01);near(w,-4.5,.01)
})
test('it stands on its mapped outline, one church, drawn by the tile that holds it',()=>{
  assert.equal(entry.model,'jaani');assert.deepEqual(owner(entry.middle),[R.tile.x,R.tile.z]);assert.ok(landmarkSource[R.id])
  assert.equal(Object.keys(churchesNear(2,2,c=>!!landmarkSource[c.id])).includes(R.id),false)
  for(const {ring} of R.bodies)for(const p of ring){const [x,z]=R.at(...p),d=Math.min(...entry.outline.map((a,i,l)=>{const b=l[(i+1)%l.length],e=[b[0]-a[0],b[1]-a[1]],f=Math.max(0,Math.min(1,((x-a[0])*e[0]+(z-a[1])*e[1])/(e[0]**2+e[1]**2||1)));return Math.hypot(x-a[0]-e[0]*f,z-a[1]-e[1]*f)}));assert.ok(d<1.6||inside({line:entry.outline,h:9},x,z,0),p+' lies '+d.toFixed(1)+' m off the outline')}
})
test('one walks round it and through no wall or door',()=>{
  for(const way of [[[-1,-16],[-1,16]],[[3,16.6],[22.8,16.6]],[[60,-6],[60,6]],[[3,-16.6],[22.8,-16.6]],[[22.8,-22.6],[36,-22.6]]])for(let f=0;f<=1;f+=.005){const p=way[0].map((v,i)=>v+(way[1][i]-v)*f),q=R.at(...p);assert.ok(!hit(...q),'free at '+p)}
  for(let a=0;a<6.28;a+=.02){let stopped=false;for(let r=60;r>1;r-=.1){const [u,w]=[28+Math.cos(a)*r,Math.sin(a)*r];if(hit(...R.at(u,w))){stopped=true;break}}assert.ok(stopped,'open towards '+a)}
  // No gap a walker fits into between two of its walls.
  for(let u=1;u<58;u+=.25)for(let w=-13;w<=13;w+=.25)if(u>7&&u<52)assert.ok(hit(...R.at(u,w)),u+' '+w)
})
test('stones lie round it as in the photograph from above, the strips by the walls stay green, and nothing grows in the way',()=>{
  for(const [u,w] of [[-4,0],[-4,10],[1.6,-4.4],[12,-18],[20,17.5],[29,-24],[29,22.4]])assert.ok(R.onYard(...R.at(u,w)),u+' '+w)
  for(const [u,w] of [[5.3,-9],[5.3,9],[45,18],[57,-9]])assert.ok(!R.onYard(...R.at(u,w)),u+' '+w)
  for(const p of [[-2,0],[20,17],[57,6],[29,23]])assert.ok(R.taken(...R.at(...p)));assert.ok(!R.taken(612,560)&&!R.taken(590,510))
  const t=tile();for(const [x,z] of R.yard[0]){const h=terrain(t,x,z)+R.datum;assert.ok(h>15.9&&h<18,'the ground at '+[x,z]+' '+h)}
  for(const {ring} of R.bodies)for(const p of ring){const h=terrain(t,...R.at(...p))+R.datum;assert.ok(h>R.LOW&&h<R.FOOT-.2,'the plinth stands in the ground at '+p+' '+h.toFixed(2))}
  // The map's paths over it are ways for walkers, not ribbons painted on the stones.
  const path={width:2,surface:'paving_stones',line:[[600,510.3],[606,506.5],[612,502.8]]},got=vabaduseSquare(vabadusePlaza(2,2),[path]);assert.equal(got.ways.length,0);assert.ok(got.plaza.below.some(w=>w.line[0][0]===600))
})
test('two meshes, the front lit most, the windows from within',()=>{
  const t=tile();for(const _ of jaaniKirik(t));const list=[];t.g.traverse(o=>o.isMesh&&list.push(o));assert.deepEqual(list.map(m=>m.name),['Jaani kirik','Jaani kiriku katused']);assert.equal(t.solids.length,solids.length)
  let n=0;for(const m of list){const {position:p,color}=m.geometry.attributes;n+=p.count/3;assert.equal(color.itemSize,4);assert.ok(p.array.every(Number.isFinite));assert.ok(m.castShadow)}
  assert.ok(n>8000&&n<16000,n+' triangles');const c=list[0].geometry.attributes.color,a=Array.from({length:c.count},(_,i)=>c.getW(i));assert.ok(Math.min(...a)<-3&&Math.max(...a)<=1)
  assert.ok(lit([0,0,22],[-1,0])>lit([20,13,22],[0,1])&&lit([20,13,22],[0,1])>lit([53,8,22],[1,0]));assert.ok(lit([0,0,17.3],[-1,0])<.12)
  assert.match(String(read('docs/webgpu-migration.md')),/\| `jaani-kirik-art\.js` \|.*\| ported/)
})
test('far off it has the same steps, and only it was changed',()=>{
  const raw=new Uint8Array(gunzipSync(read('public/skyline.bin')));assert.deepEqual(patch(raw).bytes,raw,'the tool has run')
  const {boxes:b,spires:s}=decode(raw),mine=[],[x,z]=R.at(R.tower.u,0);for(let k=0;k<b.n;k++){const [u,w]=R.own(b.x[k],b.z[k]);if(u>0&&u<60&&Math.abs(w)<20)mine.push(k)}
  assert.equal(mine.length,far().boxes.length);const top=Math.max(...mine.map(k=>b.ground[k]+b.h[k]+R.datum));assert.ok(Math.abs(top-R.tower.capped)<.8,top)
  const points=[];for(let k=0;k<s.n;k++)if(Math.hypot(s.x[k]-x,s.z[k]-z)<8)points.push(s.ground[k]+s.top[k]+R.datum);assert.equal(points.length,1);assert.ok(Math.abs(points[0]-67.4)<.3)
})
