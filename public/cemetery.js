// B882: Rahumäe and Filtri tee cemeteries with low headstones in rows, a fence with a gate and
// a plain memorial stone. A knocked-out character's game name goes into the session's book;
// E "Mälesta" at the stone lights a candle everyone sees for ten minutes. Respawn never waits.
import {T,box,cyl,group,sign,dispose} from './art.js'
import {hospital} from './city.js'
import {cemeteries,memorials,stoneSteps,fence,gates,within,nearMemorial,burning} from './cemetery-rules.js'
import {toast} from './hud.js'
import {freeze,lift} from './freeze.js'
import {G,onSetup,onFrame,onUi,onPrompt,ask,testApi,p,w,net,town,outside,ui,distance,floor,seldom,afar} from './game.js'
import {anyAt} from './shapes.js'

const plans=cemeteries.map(c=>({c,box:bounds(c)})),built=new Map()
let marks=null,lit='',flames=[],stood=-1,making=null
function bounds(c){
  const xs=c.rings.flat().map(q=>q[0]),zs=c.rings.flat().map(q=>q[1])
  return [Math.min(...xs),Math.max(...xs),Math.min(...zs),Math.max(...zs)]
}
// Stones and fence are worked out once per cemetery, on first approach.
function* plan(q){if(q.stones)return;const s=yield* stoneSteps(q.c);Object.assign(q,{fence:fence(q.c),gates:gates(q.c),stones:s})}
const stoneGeo=new T.BoxGeometry(.62,.75,.16).translate(0,.375,0),postGeo=new T.BoxGeometry(.08,1.2,.08).translate(0,.6,0)
const railGeo=new T.BoxGeometry(.04,.05,1),stoneMat=new T.MeshStandardMaterial({flatShading:true,roughness:.95})
const up=new T.Vector3(0,1,0),ironMat=new T.MeshStandardMaterial({color:0x26302a,roughness:.7}),greys=[0x8d8f8c,0x6f7270,0xa8a49a,0x5f6461]
// One tile's share: instanced stones and fence pieces on its terrain, off its roads and buildings.
// B1982: in small steps, and into the picture when it is whole: a tile of Rahumäe held one for up to 77 ms on an Xbox.
function* build(t){
  let g=null
  const m=new T.Matrix4(),r=new T.Quaternion(),s=new T.Vector3(1,1,1),v=new T.Vector3(),c=new T.Color()
  const here=q=>Math.abs(q.x-t.x)<=150&&Math.abs(q.z-t.z)<=150,free=q=>!town.onRoad(q.x,q.z)&&!anyAt(t.solids,q.x,q.z,.8)
  for(const q of plans){
    const [x0,x1,z0,z1]=q.box
    if(x1<t.x-150||x0>t.x+150||z1<t.z-150||z0>t.z+150)continue
    yield* plan(q)
    g??=new T.Group()
    const list=[];let n=0
    for(const k of q.stones)if(here(k)){if(++n%20===0)yield;if(free(k))list.push(k)}
    const mesh=new T.InstancedMesh(stoneGeo,stoneMat,list.length);mesh.name='Hauakivid'
    for(let i=0;i<list.length;i++){
      const k=list[i];if(i%40===39)yield
      s.set(1,.8+k.k*.12,1)
      r.setFromAxisAngle(up,k.a)
      mesh.setMatrixAt(i,m.compose(v.set(k.x,t.height(k.x,k.z)-.05,k.z),r,s))
      mesh.setColorAt(i,c.set(greys[k.k]))
    }
    g.add(mesh)
    yield
    const rails=q.fence.filter(k=>here(k)&&!town.onRoad(k.x,k.z)),posts=new T.InstancedMesh(postGeo,ironMat,rails.length),bars=new T.InstancedMesh(railGeo,ironMat,rails.length*2)
    for(let i=0;i<rails.length;i++){
      const k=rails[i];if(i%40===39)yield
      const y=t.height(k.x,k.z);r.setFromAxisAngle(up,k.a)
      posts.setMatrixAt(i,m.compose(v.set(k.x,y,k.z),r,s.set(1,1,1)))
      for(const [n,h] of [[0,.35],[1,1.05]])bars.setMatrixAt(i*2+n,m.compose(v.set(k.x,y+h,k.z),r,s.set(1,1,k.l)))
    }
    posts.name=bars.name='Kalmistu aed';g.add(posts,bars)
    for(const gate of q.gates.filter(here)){
      yield
      const o=group(g,gate.x,t.height(gate.x,gate.z),gate.z,gate.a)
      box(o,0x9a958a,0,1.1,-2.8,.6,2.2,.6);box(o,0x9a958a,0,1.1,2.8,.6,2.2,.6);box(o,0x26302a,0,2.3,0,.12,.14,6.2)
      sign(o,'Kalmistu',0,2.75,0,2.6,.5,'#2f3a33','#f2efe6',true)
    }
  }
  if(g)outside.add(g)
  return g&&freeze(g) // B1703: stones, fence and gates stay put (the gates that open are doors.js's own)
}
function stoneAt(m){
  const g=group(outside,m.x,0,m.z)
  box(g,0x7b7d7a,0,.15,0,2.6,.3,1.4);box(g,0x8f918d,0,.9,-.2,1.9,1.2,.45)
  const plate=sign(g,'Mälestusmärk',0,1,.03,1.5,.34,'#5d605c','#efece4');plate.position.z=.04
  sign(g,'Mälestusmärk · Mälesta (E)',0,2.4,0,2.6,.42,'#2f3a33','#f2efe6',true)
  return g
}
const flameGeo=new T.SphereGeometry(.05,6,4),flameMat=new T.MeshBasicMaterial({color:0xffb347})
// Candles in a half ring in front of their stone, newest last.
function candles(){
  const live=burning(net.memorial?.candles||[],net.now()),key=live.map(c=>c.id+':'+c.spot+':'+c.at).join()
  if(key===lit)return
  lit=key;flames=[]
  marks.forEach((g,spot)=>{
    g.getObjectByName('Küünlad')&&dispose(g.getObjectByName('Küünlad'))
    const o=group(g);o.name='Küünlad'
    live.filter(c=>c.spot===spot).forEach((c,i)=>{
      const a=(i%10-4.5)*.28,d=1.4+Math.floor(i/10)*.4,x=Math.sin(a)*d,z=Math.cos(a)*d
      cyl(o,0xf2ede0,x,.32,z,.1,.18,.1)
      const f=new T.Mesh(flameGeo,flameMat);f.position.set(x,.46,z);o.add(f);flames.push(f)
    })
  })
}
const when=at=>new Date(at).toLocaleTimeString('et-EE',{hour:'2-digit',minute:'2-digit'})
function remember(spot){
  const book=(net.memorial?.book||[]).slice().reverse()
  if(!book.length)return toast('Keegi pole viimasel ajal langenud')
  ui.choose('Mälestusmärk · '+memorials[spot].place,'Süüta küünal hiljuti langenud tegelasele:',[
    ...book.slice(0,8).map(e=>[e.name+' · '+when(e.at),()=>light(e.id,spot)]),['Sulge',()=>{}],
  ],{here:true})
}
function light(id,spot){net.send({candle:{id,spot}});toast('Küünal süüdatud')}
onSetup(()=>{
  // A knockout only sends one line to the server; the respawn goes on as before.
  w.events.addEventListener('deed',e=>{if(e.detail.kind==='down'&&p.room==='city')net.send({fallen:true})})
  net.onMemorial=m=>{if(m.error)toast(m.error)}
})
onFrame(486,dt=>{
  if(p.room!=='city')return seldom
  marks??=memorials.map(m=>freeze(stoneAt(m))) // B1703: the candles are new objects, their flames move
  // B1982: the tiles are the same for seconds: gone through again when one of them came, went or was built anew.
  if(town.changes!==stood){
    stood=town.changes
    for(const [key,b] of built)if(town.tiles.get(key)?.built!==b.built){if(b.g)dispose(b.g);built.delete(key)}
    for(const [key,t] of town.tiles)if(t.built&&!built.has(key))built.set(key,{built:t.built,g:null,steps:build(t)})
    making=[...built.values()].filter(b=>b.steps)
  }
  for(const till=performance.now()+1;making?.length&&performance.now()<till;){
    const b=making[0],r=b.steps.next();if(r.done){b.g=r.value;b.steps=null;making.shift()}
  }
  let least=Infinity
  for(let i=0;i<marks.length;i++){const g=marks[i],m=memorials[i],d=distance(m);if(d<least)least=d;g.visible=d<350;if(g.visible)lift(g,floor(m.x,m.z))}
  const now=performance.now()*.02
  for(let i=0;i<flames.length;i++){const f=flames[i];f.scale.y=1+Math.sin(now+f.position.x*9)*.25}
  if(!making?.length)return afar(least,350)
})
onUi(486,()=>{if(marks)candles()})
onPrompt(258,()=>{
  if(w.game||p.ride||p.seat||p.carry)return
  const spot=nearMemorial(p)
  return spot>=0&&ask('E','Mälesta',()=>remember(spot))
})
testApi({cemetery:{memorials,cemeteries,within,remember,light,hospital,prompt:()=>G.action?.label,
  get book(){return net.memorial?.book||[]},get candles(){return burning(net.memorial?.candles||[],net.now())},
  stones:()=>[...built.values()].reduce((n,b)=>n+(b.g?.getObjectByName('Hauakivid')?.count||0),0),
  get flames(){return flames.length}}})
