// B1827: the ships, boats and aircraft made in Blender: all there, light enough, as large as the rules say, in their liveries.
import test from 'node:test'
import assert from 'node:assert/strict'
import {statSync,readFileSync} from 'node:fs'
import {T} from '../public/prims-art.js'
import {load,ready,has,names,areas,without,put,lights,looks as common} from '../public/vessel-model.js'
import {ship,nameplate,marina,small,tones} from '../public/ships-art.js'
import {kinds,yachts,jetties} from '../public/ships-rules.js'
import {hull,liveries} from '../public/ferry-art.js'
import {sizes,layout} from '../public/ferry-rules.js'
import {boats} from '../public/boat-rules.js'
import {plane,propeller,props,looks,swallow,kajakas,cabin,nameplate as plate} from '../public/airport-art.js'

await Promise.all([load('ships'),load('planes')])
const tris=geo=>(geo.index||geo.attributes.position).count/3
const box=geo=>{geo.computeBoundingBox();const {min,max}=geo.boundingBox;return {min,max,size:max.clone().sub(min)}}
const near=(a,b,by,what)=>assert.ok(Math.abs(a-b)<=by,`${what}: ${a.toFixed(2)}, not ${b}`)
// A thing of the file by itself, as one list of corners.
function whole(name){
  const g=new T.Group();assert.ok(put(g,name,new Proxy({},{get:()=>0xffffff})),name)
  const at=g.children.flatMap(m=>[...m.geometry.attributes.position.array]),geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(at,3));return geo
}
const hue=geo=>{const c=geo.attributes.color,s=new Set();for(let i=0;i<c.count;i++)s.add(new T.Color(c.getX(i),c.getY(i),c.getZ(i)).getHex());return s}
const wears=(geo,hex,what)=>{const c=new T.Color(hex);assert.ok([...hue(geo)].some(h=>{const q=new T.Color(h);return Math.abs(q.r-c.r)+Math.abs(q.g-c.g)+Math.abs(q.b-c.b)<.03}),what+' lacks #'+hex.toString(16))}

test('both files are small and nobody waits for them at the start',()=>{
  for(const f of ['ships','planes'])assert.ok(statSync(new URL('../public/models/'+f+'.glb',import.meta.url)).size<150e3,f)
  assert.ok(ready('ships')&&ready('planes'))
  for(const n of ['ferry','express','cruise','freight','icebreaker','steamer','praambig','praamsmall','kala','purje','jaht','yacht','motor','jet','jetgear','jetcabin','jetcargo','prop','propgear','propeller','small','smallgear','swallow','swallowprop','kajakas','kajakasprop'])assert.ok(has(n),n)
  for(const f of ['ships','ferry','airport','plane','boats']){
    const src=readFileSync(new URL('../public/'+f+'.js',import.meta.url),'utf8')
    assert.match(src,/ready\('(ships|planes)'\)/,f);assert.doesNotMatch(src,/await load\(/,f)
  }
})
test('no thing is heavier than its limit',()=>{
  for(const [k,most] of Object.entries({ferry:4600,express:4300,cruise:6000,freight:1404,icebreaker:1308,steamer:1400}))assert.ok(tris(ship(k,0).skin)<=most,k+' '+tris(ship(k,0).skin))
  for(const [k,most] of [['big',2052],['small',1308]])assert.ok(tris(hull(k,0).skin)<=most,'praam '+k)
  for(const [k,most] of Object.entries({kala:1250,purje:980,jaht:944}))assert.ok(tris(whole(k))<=most,k)
  small.forEach((q,i)=>{const n=tris(marina([],[{x:0,y:0,z:0,a:0,type:i,tone:0}],[0,0]));assert.ok(n<=[230,230,230,200][i],'harbour boat '+i+' '+n)})
  for(const [k,look,most] of [['jet',0,1922],['freighter',4,1394],['prop',1,1650],['small',5,926]]){
    const p=plane(k,look),n=tris(p.skin)+tris(p.gear)+(k==='prop'?tris(propeller())*props.length:0);assert.ok(n<=most,k+' '+n)
  }
  for(const f of [swallow,kajakas]){const p=f(),n=tris(p.skin)+tris(p.prop);assert.ok(n<=1300,f.name+' '+n)}
})
test('ships are as long and as wide as the rules say, and float',()=>{
  for(const [k,{length,beam}] of Object.entries(kinds)){
    const b=box(ship(k,0).skin);near(b.size.z,length,length*.03,k+' length');assert.ok(b.size.x<beam+4.2,k+' overhang')
    // What reaches the quay's fenders: the hull; bridge wings and lifeboats hang out high above it.
    const p=ship(k,0).skin.attributes.position;let low=0;for(let i=0;i<p.count;i++)if(p.getY(i)<9)low=Math.max(low,p.getX(i));near(low,beam/2,.2,k+' beam')
    assert.ok(b.min.y<-1,k+' goes under the water');near(b.min.x,-b.max.x,.01,k+' even')
    const [y]=nameplate(k,0);assert.ok(y<b.max.y&&y>0,k+' name')
  }
  for(const [k,{length,beam}] of Object.entries(sizes)){const b=box(hull(k,0).skin);near(b.size.z,length,2.5,'praam '+k);near(b.size.x,beam,2.5,'praam '+k)}
  small.forEach((q,i)=>{const b=box(marina([],[{x:0,y:0,z:0,a:0,type:i,tone:0}],[0,0]));near(-b.min.z,q.length/2,.1,'boat '+i);assert.ok(b.max.z<q.length/2+(q.sails?.1:.55),'only an outboard engine sticks out behind '+i);near(b.size.x,q.beam,.35,'boat '+i);assert.ok(b.min.y<0)})
  for(const k of ['kala','purje','jaht']){const b=box(whole(k));near(b.size.z,boats[k].length,boats[k].length*.12,k);near(b.size.x,boats[k].beam,.6,k);assert.ok(b.min.y<-.12,k)}
})
test("nothing of the island ferries stands in the car lanes over the open deck",()=>{
  for(const size of Object.keys(sizes)){
    const {deck,length}=sizes[size],p=hull(size,0).skin.attributes.position
    // The middle lane, from the bow ramp to the stern ramp, up to the height of a lorry.
    for(let i=0;i<p.count;i++)if(Math.abs(p.getX(i))<1.2&&Math.abs(p.getZ(i))<length*.36)assert.ok(p.getY(i)<deck+.25||p.getY(i)>deck+4,`${size}: ${p.getX(i).toFixed(1)} ${p.getY(i).toFixed(1)} ${p.getZ(i).toFixed(1)}`)
    assert.ok(layout(size))
  }
})
test('planes stand on their wheels, and each has its airline\'s colours',()=>{
  for(const k of ['jet','freighter','prop','small']){const b=box(plane(k,0).gear);near(b.min.y,0,.06,k)}
  for(const f of [swallow,kajakas])near(box(f().skin).min.y,0,.06,f.name)
  looks.forEach((l,i)=>{const s=plane('jet',i).skin;for(const c of ['top','belly','tail','stripe','engine'])wears(s,l[c],'airline '+i+' '+c)})
  for(const [k,[y,,,half]] of Object.entries(plate)){const b=box(plane(k,0).skin);assert.ok(y<b.max.y&&half<b.max.x,k)}
  assert.deepEqual(cabin,[0,.56,.3])
})
test('ferries wear every livery, harbour boats every tone',()=>{
  for(let i=0;i<4;i++)assert.notDeepEqual([...hue(ship('ferry',i).skin)].sort(),[...hue(ship('ferry',(i+1)%4).skin)].sort())
  liveries.forEach((l,i)=>{for(const c of Object.values(l).filter(Number.isFinite))wears(hull('big',i).skin,c,'praam '+i)})
  tones.forEach((c,i)=>wears(marina([],[{x:0,y:0,z:0,a:0,type:0,tone:i}],[0,0]),c,'yacht '+i))
  for(const n of names())for(const a of areas(n))assert.ok(typeof a==='string')
  assert.ok(Object.values(common).every(Number.isInteger))
})
test('a lit window lies on its own pane, just in front of it',()=>{
  for(const n of ['ferry','cruise','jetcabin']){
    const g=new T.Group();lights(g,n,{out:.05,small:1,on:()=>true});const lit=g.children[0].geometry.attributes.position,all=new T.Group();put(all,n,new Proxy({},{get:(_,a)=>a==='pane'?1:2}))
    const pane=all.children.find(m=>m.material.color.getHex()===1).geometry.attributes.position;assert.equal(lit.count,pane.count,n)
    const a=new T.Vector3(),b=new T.Vector3();for(let i=0;i<lit.count;i++)assert.ok(a.fromBufferAttribute(lit,i).distanceTo(b.fromBufferAttribute(pane,i))<.06,n)
  }
  for(const k of Object.keys(kinds))assert.ok(tris(ship(k,0).lit)>10,k)
})
test('a yacht harbour is still one mesh, and the hand-built ones stand in for a missing file',()=>{
  const q=Object.keys(jetties)[0],list=yachts(q,'suvi').map(b=>({...b,y:0})),m=marina([],list,[0,0]);assert.ok(m.isBufferGeometry)
  without(()=>{
    assert.equal(has('ferry'),false);assert.ok(tris(ship('ferry',0).skin)>4000);assert.ok(tris(plane('jet',0).skin)>500);assert.ok(tris(swallow().skin)>300)
    assert.ok(tris(marina([],[{x:0,y:0,z:0,a:0,type:0,tone:0}],[0,0]))>100)
  })
  assert.ok(tris(ship('ferry',0).skin)<2000)
})
