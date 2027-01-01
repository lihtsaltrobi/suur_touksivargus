// B2267: rob: the light of a car's lamps came from some other place than its lamps. The glow, the patch on the road and the
// indicator all go by one point a lamp (lamp-rules.js spots), so each point has to lie on the lens that is drawn.
import test from 'node:test'
import assert from 'node:assert/strict'
import {T,vehicle,bodies} from '../public/art.js'
import '../public/patrol.js'
import '../public/trucks-art.js'
import {vehicles} from '../public/motion.js'
import {spots,lone,stub,pool,LONE,BEAM,reach,halfOf,twin,winkers,WINK,faceAt} from '../public/lamp-rules.js'
import {HEAD,TAIL} from '../public/car-shine-rules.js'
import {carTypes} from '../public/car-types.js'

// The box of each lens of a kind: what hangs together, corner on corner.
function lenses(o,kind){
  const boxes=[],v=new T.Vector3();o.updateMatrixWorld(true)
  o.traverse(m=>{
    const g=m.geometry,c=g?.attributes?.color;if(!m.isMesh||!c)return
    const idx=g.index,n=idx?idx.count:g.attributes.position.count,up=[],first=new Map(),tris=[]
    const top=k=>{while(up[k]!==k)k=up[k];return k}
    for(let i=0;i<n;i+=3){
      const q=[0,1,2].map(k=>idx?idx.getX(i+k):i+k);if(!q.every(k=>Math.floor(c.getX(k)/2)===kind))continue
      const at=q.map(k=>v.fromBufferAttribute(g.attributes.position,k).applyMatrix4(m.matrixWorld).toArray())
      const id=at.map(p=>{const key=p.map(x=>Math.round(x*200)).join();if(!first.has(key)){first.set(key,up.length);up.push(up.length)}return first.get(key)})
      up[top(id[1])]=top(id[0]);up[top(id[2])]=top(id[0]);tris.push([id[0],at])
    }
    const by=new Map()
    for(const [id,at] of tris){const k=top(id),b=by.get(k)||[9,-9,9,-9,99,-99];by.set(k,b);for(const p of at)for(let a=0;a<3;a++){b[a*2]=Math.min(b[a*2],p[a]);b[a*2+1]=Math.max(b[a*2+1],p[a])}}
    boxes.push(...by.values())
  })
  return boxes
}
const off=(p,b)=>Math.hypot(...[0,1,2].map(a=>Math.max(b[a*2]-p[a],0,p[a]-b[a*2+1])))
test('B2267: every lamp\'s light comes from its own lens, 5 cm at most beside it',()=>{
  const wrong=[];let seen=0
  for(const body of new Set([...Object.keys(vehicles),...carTypes])){
    if(!spots[body]||spots[body].dark||!vehicles[body]&&!carTypes.includes(body)||!bodies[body]&&!carTypes.includes(body))continue
    const o=vehicle(new T.Group(),vehicles[body]?body:'Car',0x1f5fd6,0,0,body)
    for(const [end,kind] of [['front',HEAD],['rear',TAIL]]){
      const L=lenses(o,kind);if(!L.length)continue // light bars and work lamps of their own kind
      seen++;const d=Math.min(...L.map(b=>off(spots[body][end],b)));if(d>.05)wrong.push(body+' '+end+' '+d.toFixed(2)+' m')
    }
  }
  assert.ok(seen>=130,'lamps measured: '+seen);assert.deepEqual(wrong,[])
})
test('B2410: nor does that of a bus, a tram, a train, a motorcycle or a bicycle come from beside its glass',async()=>{
  const [{ready,built},{coach}]=await Promise.all([import('../public/transit-model.js'),import('../public/trains-art.js'),import('../public/camps-art.js'),import('../public/cycle-art.js'),import('../public/farm-machines-art.js'),import('../public/sidecar-art.js')]);await ready
  const wrong=[],look=(name,o,end,half=0)=>{
    const [x,y,z]=spots[name][end],L=lenses(o,end==='front'?HEAD:TAIL),d=Math.min(99,...L.map(b=>off([x,y,z+(end==='front'?-half:half)],b)));if(d>.05)wrong.push(name+' '+end+' '+d.toFixed(2)+' m')
  }
  for(const [kind,name,n,half] of [[1,'bus',1],['long','long',2],[4,'tram',3],['old','old',2],[8,'coach',1,6.8]])for(const end of ['front','rear']){const g=new T.Group();built(g,kind,end==='front'?0:n-1);look(name,g,end,half)}
  for(const [kind,long] of [['skoda',26.4],['flirt',18.6]]){const {lamps}=coach(kind,long,true),g=new T.Group(),m=new T.Mesh(lamps.red);m.rotation.y=Math.PI;g.add(m);look(kind,new T.Mesh(lamps.white),'front');look(kind,g,'rear')}
  for(const kind of ['Moto','Sidecar','Quad','Bike','Cargo','Bolt','Kick','Solo','Tank','Tractor'])for(const end of ['front','rear'])look(kind,vehicle(new T.Group(),kind,0x1f5fd6,0,0,kind),end)
  assert.deepEqual(wrong,[])
  // And its light has the colour of what shines in the glass.
  for(const [kind,source] of [['old','bulb'],['tram','led'],['bus','projector'],['Solo','ledstrip'],['Sidecar','bulb']])assert.equal(faceAt(kind).front.source,source)
})
test('B2267: a lamp\'s patch starts at that lamp; two of them are about as bright as the pair\'s one patch',()=>{
  const g=spots.Car.front[0],sum=(x,z)=>[-g,g].reduce((n,q)=>n+lone((x-q)/(LONE.wide/2),z/BEAM.long),0),pair=(x,z)=>pool(x/(BEAM.wide/2),z/BEAM.long)
  // Just ahead of the car the light is before the lamps, not before the plate.
  assert.ok(sum(g,1.6)>1.6*sum(0,1.6),sum(g,1.6)+' '+sum(0,1.6))
  // Some metres on they have become one.
  assert.ok(sum(0,8)>.95*sum(g,8))
  let a=0,b=0,most=0;for(let z=.25;z<20;z+=.5)for(let x=-5;x<=5;x+=.25){const s=sum(x,z);a+=s;b+=pair(x,z);most=Math.max(most,s)}
  assert.ok(a/b>.75&&a/b<1.25,'light on the road '+(a/b).toFixed(2));assert.ok(most<1.25,'brightest '+most.toFixed(2))
  for(const f of [lone,stub])for(const [x,y] of [[-1,.5],[1,.5],[0,1]])assert.ok(f(x,y)<.02)
})
test('B2267: the player\'s one light shines as from both lamps, and an indicator sits beside its lamp',async()=>{
  assert.ok(Math.abs(halfOf(reach(70,.6))-.6)<1e-9);assert.equal(halfOf(16),0);assert.ok(halfOf(reach(70,1.05))<1)
  const {ShaderChunk}=await import('../public/vendor/three.shaders.min.js'),s=twin(ShaderChunk.lights_pars_begin)
  assert.match(s,/fract\( spotLight\.distance \)/);assert.throws(()=>twin('void main(){}'))
  const [f,r]=winkers('Car');assert.ok(f[0]>.3&&f[2]<-1.5&&r[0]>.3&&r[2]>1.5)
  const [bus]=winkers('bus');assert.ok(Math.abs(bus[0]-spots.bus.front[0]-WINK.out)<1e-9)
})
