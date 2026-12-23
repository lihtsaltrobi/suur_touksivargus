// B1808: which posts by the road are drawn and which of them are solid, by kind, over real tiles: the tile's streets are
// built with the real code (road-art.js roads() and what it calls) on a canvas that draws nothing, then every drawn post
// is looked for in the tile's props (props-rules.js) and things (thing-rules.js). Also the posts that stand on a
// carriageway, those of a kind too near each other to be told apart (same()) or in the middle of a crossing, how long the streets take to build, and
// what the solid things cost a frame (props.js: the grid, 40 m round the player). Plain node, no browser.
// node dev/post-count.mjs [--tiles i,j;i,j] [--runs 5] [--root other checkout, for before] [--list (posts on a road)]
import {pathToFileURL} from 'node:url'
import {fakeCanvas} from '../tests/helpers/canvas.mjs'
globalThis.localStorage??={getItem:k=>k==='season'?'summer':null} // the same greenery every day
const {data}=await import('../server/geo.mjs')

const argv=process.argv.slice(2),opt=(k,d)=>{const i=argv.indexOf('--'+k);return i<0?d:argv[i+1]}
const root=opt('root',new URL('..',import.meta.url).pathname).replace(/\/$/,''),from=f=>import(pathToFileURL(root+'/public/'+f))
const tiles=opt('tiles','2,-1;3,-1;3,0;4,0;4,-1;-2,4;-3,4;-3,5;2,4;5,0;12,5;13,6;-1,2;0,2;-6,7;390,380').split(';').map(s=>s.split(',').map(Number))
globalThis.document=fakeCanvas()
const {T,group,batch}=await from('art.js'),{roads}=await from('road-art.js'),{joinStreets}=await from('tile-prep-rules.js')
const {near,grid}=await from('props-rules.js'),{asphalt}=await from('streets.js')
const {drive}=await from('physics.js'),{finish,begin}=await from('build-steps.js'),{same}=await from('thing-rules.js'),{solid}=await from('shapes.js')

async function made(i,j,raw){
  const t={...raw,...joinStreets([...raw.ways,...raw.reach],raw.ways.length,raw.beyond,[i*300,j*300]),x:i*300,z:j*300}
  Object.assign(t,{g:group(new T.Group()),dynamic:new T.Group(),solids:[],covers:[],props:[],things:[],lamps:[],rides:[],traffic:[],cars:[],walkers:[],animals:[],pumps:[],
    forecourts:[],keep:[],benches:[],standing:[],decked:[],bays:[],stood:[],platforms:[],plates:[],marks:[],lots:[],lotTrees:[],grades:[],fuel:[],height:()=>0,
    names:raw.labels.filter(r=>r.length===4),addresses:raw.labels.filter(r=>r.length===6)})
  for(const k of ['details','stops','rails','trams','places','areas','signs','crossings','sea','ponds'])t[k]??=[]
  // The houses only as boxes, as far as the posts keep clear of them.
  for(const q of raw.blocks||[]){
    const line=Array.isArray(q)?q[0]:q.line;if(!(line?.length>2))continue
    const xs=line.map(p=>p[0]),zs=line.map(p=>p[1]),x0=Math.min(...xs),x1=Math.max(...xs),z0=Math.min(...zs),z1=Math.max(...zs)
    t.solids.push({...solid((x0+x1)/2,(z0+z1)/2,x1-x0,z1-z0,10,0),line})
  }
  t.blocks=[]
  const t0=performance.now(),job=roads(t,()=>0,new Set(),new Map(),null,{});begin();finish(job)
  const ms=performance.now()-t0
  batch(t.g,100,()=>0)
  return {t,ms:performance.now()-t0,roads:ms}
}
// The posts drawn: the lights' and the crossing signs' off the layout, the trolley wires' posts and all else off the
// joined cylinders (thin and tall).
function drawn(t){
  const out=[],m=new T.Matrix4(),v=new T.Vector3(),s=new T.Vector3(),q=new T.Quaternion()
  for(const l of t.signals){
    for(const a of l.arms)if(a.pole&&!a.off)out.push({kind:'traffic light',x:a.pole.x,z:a.pole.z,over:a.pole.over})
    for(const h of l.walks||[])out.push({kind:'walk light',x:h.x,z:h.z,over:h.over})
  }
  t.g.updateMatrixWorld(true)
  t.g.traverse(o=>{
    if(!o.isInstancedMesh)return
    if(!o.geometry.boundingBox)o.geometry.computeBoundingBox()
    const cross=o.name==='Ülekäigurajamärgid',size=o.geometry.boundingBox.getSize(new T.Vector3())
    for(let i=0;i<o.count;i++){
      o.getMatrixAt(i,m);m.decompose(v,q,s);v.applyMatrix4(o.matrixWorld)
      if(cross){out.push({kind:'crossing sign',x:v.x,z:v.z});continue}
      const w=s.x*size.x,d=s.z*size.z,h=s.y*size.y
      if(o.geometry.type!=='CylinderGeometry'&&o.geometry.attributes.position.count<30||h<1.8||w>.4||d>.4||Math.abs(q.x)+Math.abs(q.z)>.05)continue
      const thing=t.things.find(k=>k.parts.some(p=>p.mesh===o&&p.i===i))
      out.push({kind:h>6&&Math.abs(w-.16)<.01?'wire post':thing?thing.kind:'other '+w.toFixed(2)+'x'+h.toFixed(1),x:v.x,z:v.z,id:thing})
    }
  })
  // A tree's trunk is no post; a thing of several thin cylinders counts once.
  const seen=new Set()
  return out.filter(p=>!p.id||!seen.has(p.id)&&seen.add(p.id))
}
const sum={},times=[],frame=[],driven=[],twins=[],bad=[];let props=0,calls=0
const runs=+opt('runs',5)
for(const [i,j] of tiles){
  const raw=await data('tile',i,j);if(!raw?.labels)continue
  let best=Infinity,one
  for(let n=0;n<runs;n++){one=await made(i,j,structuredClone(raw));best=Math.min(best,one.ms)}
  const {t}=one,under=asphalt([...t.ways,...t.reach]),posts=drawn(t)
  times.push(best);props+=t.props.length;t.g.traverse(o=>{if(o.isMesh)calls++})
  for(const p of posts){
    const o=sum[p.kind]??={drawn:0,solid:0,breaks:0,road:0,crossing:0}
    o.drawn++
    const b=t.props.find(b=>Math.hypot(b.x-p.x,b.z-p.z)<Math.max(.12,b.w/2+.05))
    if(b)o.solid++
    if(b?.thing)o.breaks++
    // On the stripes themselves.
    if((t.crossWalks||[]).some(c=>Math.abs((p.x-c.x)*c.dx+(p.z-c.z)*c.dz)<c.half&&Math.abs((p.x-c.x)*-c.dz+(p.z-c.z)*c.dx)<c.hw)){o.crossing++;bad.push(['in a crossing:',p.kind,p.x.toFixed(1),p.z.toFixed(1)].join(' '))}
    if(under(p.x,p.z,{bridge:p.over},0)){o.road++;
      let deep=0;while(deep<4&&under(p.x,p.z,{bridge:p.over},deep+.1))deep+=.1
      bad.push([p.kind,p.x.toFixed(1),p.z.toFixed(1),deep.toFixed(1)+' m in from the edge of',under(p.x,p.z,{bridge:p.over},0).name||'a road'].join(' '))}
  }
  t.things.forEach((a,n)=>t.things.forEach((b,k)=>{if(k>n&&(same(a,b.kind,b.x,b.z)))twins.push([a.kind,a.x.toFixed(1),a.z.toFixed(1),Math.hypot(a.x-b.x,a.z-b.z).toFixed(2)].join(' '))}))
  // A frame's work: the props within 40 m, by the grid, all over the tile.
  const g=grid(t.props),out=[];let n=0;const t1=performance.now()
  for(let r=0;r<40;r++)for(let x=-140;x<=140;x+=20)for(let z=-140;z<=140;z+=20){out.length=0;near(g,t.x+x,t.z+z,40,out);n++}
  frame.push((performance.now()-t1)/n*1000)
  // And the car's own check of them (physics.js drive), from where it stands free.
  n=0;let ms=0
  for(let x=-140;x<=140;x+=20)for(let z=-140;z<=140;z+=20){
    out.length=0;near(g,t.x+x,t.z+z,40,out)
    const p={x:t.x+x,z:t.z+z,y:0,a:0,speed:10,ride:'Car'},t2=performance.now()
    for(let r=0;r<20;r++){p.x=t.x+x;p.z=t.z+z;p.speed=10;drive(p,1,1/60,out,[],{knock:()=>null});n++}
    ms+=performance.now()-t2
  }
  driven.push(ms/n*1000)
}
const mean=l=>l.reduce((s,n)=>s+n,0)/l.length
console.log(root,'tiles',tiles.length);console.table(sum)
console.log('solid things',props,'· meshes',calls,'· streets built in',mean(times).toFixed(1),'ms a tile (best of '+runs+', mean) · props near a player',mean(frame).toFixed(2),'µs a frame, a car driving among them',mean(driven).toFixed(2),'µs')
console.log('same kind too near to tell apart:',twins.length,twins.slice(0,12).join(' | '))
if(argv.includes('--list'))console.log(bad.join('\n'))
process.exit(0)
