// B1740: the players' gangs' hideouts (crew-rules.js hideouts): real houses with a room behind the door (interiors.js), open
// to the gang that holds it only. Inside: the table with the map of the districts, the till, the locker, the sign on the
// wall and a heap of loot that grows with the gang's influence. Outside: the sign on a plate by the door, and the signs of
// whoever holds a district sprayed on a few of its walls. The rights are the server's; this only opens and draws.
import {way} from './room-door.js'
import {T,group,box,cyl,orb,sign,batch,dispose,ink} from './art.js'
import {place as stand} from './furniture-model.js'
import {crate} from './vehicles-art.js'
import {extras,rooms} from './places.js'
import {keepers} from './daypart.js'
import {hideoutKind,hideouts,hideoutBy,heaps,districts,districtBy} from './crew-rules.js'
import {jobs,waitText} from './crew-jobs.js'
import {drawSign,drawDistricts,colourOf} from './crew-art.js'
import {view,ownerOf,holderColour,holds,book,changed,outlines,show,send,total,mine} from './crew.js'
import {labelsAt} from './areas.js'
import {hash,windowed} from './decal-rules.js'
import {piers as piersOf} from './posters-rules.js'
import {inside as inHouse} from './city.js'
import {toast} from './hud.js'
import {offer} from './laid-out.js'
import {G,p,w,town,outside,onFrame,testApi,inTime} from './game.js'

// B1967: the jobs lie on the table as things (laid-out.js), each with its own line over it; which one is E's is the one
// looked at. Before, a list on a card over the whole game (B913).
const small={
  kast:g=>{const c=crate(g);c.scale.setScalar(.34)},
  // Somebody's sofa on the roof of a car.
  kolimine(g){
    box(g,0x3f6fb5,0,.1,0,.27,.09,.52);box(g,0x3f6fb5,0,.18,.03,.23,.09,.28);box(g,0xbfe3ee,0,.185,.03,.235,.055,.2)
    for(const x of [-.13,.13])for(const z of [-.16,.17])cyl(g,ink,x,.055,z,.1,.04,.1).rotation.z=Math.PI/2
    box(g,0x7d3f4b,0,.25,.03,.16,.05,.36);box(g,0x7d3f4b,.07,.3,.03,.04,.1,.36);for(const z of [-.14,.2])box(g,0x6d343f,0,.285,z,.16,.05,.04)
  },
  // A pile of signs, and one that stands.
  sildid(g){
    for(let i=0;i<4;i++)box(g,[0xffd35a,0xf4f5f2,0xd9483b,0xffd35a][i],0,.02+i*.03,0,.44,.026,.28).rotation.y=[.1,-.14,.2,0][i]
    box(g,0x7a5a3c,.02,.27,-.05,.03,.34,.03);const s=group(g,.02,.38,-.03);box(s,0xffd35a,0,0,0,.34,.2,.02);for(const x of [-.09,.02])box(s,ink,x,0,.012,.05,.12,.004);box(s,0xd9483b,.11,0,.012,.05,.12,.004)
  }
}
const send1=kind=>send({job:'start',kind})
const jobsOn=(v,things)=>offer('crew:'+v.p.room,(k,t,f)=>v.prompt(k,t,f),()=>Object.entries(jobs).map(([kind,j])=>({id:kind,name:j.name,line:j.line,at:things[kind],high:.5,run:()=>send1(kind)})),
  {title:'Jõugu töö',text:'Kapsaste kamp on jälle hakkama saanud. Kes laua ümber on, tulevad kaasa.'})
const ours=place=>!!view?.hideout&&view.hideout===place?.id
keepers[hideoutKind]={open:ours,text(place){
  const by=ownerOf(place.id)
  return by?'siin on jõugu '+by.name+' peidik, võõraid sisse ei lasta':'tühi. Jõuk saab selle peidikuks osta: telefonis Jõuk, Kassa'
}}

// ---- Pictures: one canvas a use, redrawn when a gang, its sign or a holder changes.
function picture(W,H,paint){
  const c=document.createElement('canvas');c.width=W;c.height=H
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  const o={map,draw(){const x=c.getContext('2d');x.clearRect(0,0,W,H);paint(x,W,H);map.needsUpdate=true}}
  o.draw();return o
}
const plane=(g,map,w_,h,x,y,z,{see=false}={})=>{
  const m=new T.Mesh(new T.PlaneGeometry(w_,h),new T.MeshStandardMaterial({map,roughness:.9,transparent:see}))
  m.position.set(x,y,z);g.add(m);return m
}
// The districts on paper: the whole of Tallinn into W × H.
function paper(c,W,H){
  c.fillStyle='#e9dfc4';c.fillRect(0,0,W,H)
  if(!outlines)return
  let x0=Infinity,x1=-Infinity,z0=Infinity,z1=-Infinity
  // Põhja-Tallinn's and Kesklinn's islands lie far out at sea: the frame is that of the label points with some room.
  for(const k in districts){const [x,z]=districts[k].at;x0=Math.min(x0,x);x1=Math.max(x1,x);z0=Math.min(z0,z);z1=Math.max(z1,z)}
  const pad=3300,s=Math.min(W/(x1-x0+2*pad),H/(z1-z0+2*pad)),X=x=>W/2+(x-(x0+x1)/2)*s,Y=(x,z)=>H/2+(z-(z0+z1)/2)*s
  drawDistricts(c,outlines,X,Y,holderColour,{line:3,free:'#fff8e6',alpha:'b0'})
  c.textAlign='center';c.textBaseline='middle'
  for(const k in districts){
    const [x,z]=districts[k].at,o=book.get(holds[k])
    if(o)drawSign(c,o.sign,o.colour,X(x),Y(x,z)-20,22)
    c.fillStyle='#2a2a33';c.font='800 21px DM, Arial';c.fillText(districts[k].name,X(x),Y(x,z)+14)
  }
}

// ---- The room.
const built=new Set()
rooms[hideoutKind]=(v,place,{open=false,h=7}={})=>{
  const g=group(v.root),wall=0x8b8f8c,dark=0x5b5f61,rust=0x8a4b2d
  box(g,0x6d6a64,0,-.12,open?-.1:0,15,.24,open?15.7:16)
  for(const d of [-1,1]){
    v.wall(7*d,0,.4,15,h,wall)
    if(open&&d>0){for(const s of [-1,1])box(g,wall,s*4,h/2,7.5,6.4,h,.4);box(g,wall,0,(2.5+h)/2,7.5,1.6,h-2.5,.4)}
    else v.wall(0,7.5*d,14,.4,h,wall)
    box(g,dark,6.79*d,.6,0,.05,1.2,14.6)
    for(const z of [-5,0,5])box(g,dark,6.72*d,h/2,z,.18,h,.4) // the pillars of a shed
  }
  box(g,0x77746e,0,h-.09,0,14,.2,15)
  for(let z=-5.8;z<6.8;z+=3)for(const x of [-3.4,3.4])box(g,0xfffbe8,x,h-.21,z,1.6,.05,.3) // the lamps, where near-light-rules.js has them
  cyl(g,rust,-6.3,h-.5,0,.16,14.4,.16).rotation.x=Math.PI/2
  if(!open)way(v,0,7.3,Math.PI,{half:1,high:2.6,frame:dark,leaf:0x5a3f30,glass:null,label:''})
  sign(g,'TÄNAVALE',0,3.05,7.06,2.4,.42,'#2b2f36','#e9dfc4').rotation.y=Math.PI
  // The table: legs of beer crates, the top a door, on it the map.
  v.wall(0,-1.2,3.3,2,1,null)
  for(const x of [-1.3,1.3])for(const z of [-1.8,-.6]){box(g,0x2f7d4a,x,.24,z,.5,.46,.4);box(g,0x276a3e,x,.71,z,.5,.46,.4)}
  box(g,0x7a5a3c,0,.98,-1.2,3.3,.08,2);cyl(g,0xf4f5f2,1.42,1.09,-.45,.13,.16,.13);cyl(g,0x3b2412,1.42,1.171,-.45,.11,.004,.11)
  box(g,0xd9483b,-1.4,1.05,-1.95,.1,.06,.42)
  // The till: a safe that has seen a crowbar. The locker beside the other wall, a sofa, tyres.
  v.wall(-5.7,-5.9,1.2,1,1.5,null);box(g,0x3d4a57,-5.7,.75,-5.9,1.2,1.5,1);box(g,0x4d5c6b,-5.7,.75,-5.37,1.02,1.3,.06)
  cyl(g,0xd8b24a,-5.45,.85,-5.32,.22,.07,.22).rotation.x=Math.PI/2;box(g,0x20262d,-6.02,.85,-5.32,.08,.34,.05);sign(g,'KASSA',-5.7,1.75,-5.42,.9,.24,'#20262d','#ffd35a')
  v.wall(-3,-6.8,2,.8,2.1,null)
  for(const x of [-3.5,-2.5]){box(g,0x4a6a58,x,1.05,-6.8,.96,2.1,.74);box(g,0x3b5647,x,1.05,-6.41,.84,1.94,.04);box(g,0xd9d9d2,x+.3,1.1,-6.37,.05,.2,.04);for(let i=0;i<3;i++)box(g,0x2b4035,x,1.6+i*.1,-6.385,.4,.03,.01)}
  sign(g,'KAPP',-3,2.32,-6.5,.9,.24,'#20262d','#ffd35a')
  v.wall(-5.9,2.6,1.1,2.6,.8,null);box(g,0x7d3f4b,-5.9,.3,2.6,1,.42,2.5);box(g,0x7d3f4b,-6.3,.75,2.6,.28,.7,2.5)
  for(const z of [1.4,3.8])box(g,0x6d343f,-5.9,.55,z,1,.4,.22)
  box(g,0xcfc6a8,-5.8,.54,2.1,.62,.08,.9)
  v.wall(5.9,5.3,1.2,1.2,1.2,null)
  for(let i=0;i<4;i++){const t=cyl(g,ink,5.9+(i%2)*.06,.16+i*.27,5.3,.52,.25,.52);t.rotation.y=i;cyl(g,0x8d9296,5.9+(i%2)*.06,.17+i*.27,5.3,.24,.255,.24)}
  stand(g,'pubtable',{x:-3.9,z:4.9,scale:.85})
  batch(g)
  // B1967: the jobs along the front edge of the table, clear of the districts' names.
  const things={};Object.keys(jobs).forEach((kind,i)=>{const q=things[kind]=group(g,(i-1)*1.02-.1,1.03,-.52);q.name='Töö · '+kind;small[kind]?.(q)})
  // What changes: the map on the table, the sign on the wall, the loot.
  const map=picture(768,512,paper),top=plane(g,map.map,2.6,1.72,-.1,1.025,-1.2);top.rotation.x=-Math.PI/2
  const badge=picture(256,256,(c,W)=>{const o=ownerOf(place.id);if(o)drawSign(c,o.sign,o.colour,W/2,W/2,W/2-6,{rough:true})})
  plane(g,badge.map,2.5,2.5,1.6,Math.min(2.6,h-1.7),-7.28,{see:true})
  const name=group(g,1.6,0,0)
  const o={map,badge,g,things,loot:null,n:-1,named:''}
  function refresh(){
    map.draw();badge.draw()
    const by=ownerOf(place.id),n=ours(place)?heaps(total()):0
    if(o.named!==(by?.name||'')){
      o.named=by?.name||'';for(const c of [...name.children])dispose(c)
      if(by)sign(name,by.name.toUpperCase(),0,Math.min(4.15,h-.4),-7.26,3.4,.5,'#2b2f36',colourOf(by.colour))
    }
    if(n!==o.n){o.n=n;if(o.loot)dispose(o.loot);o.loot=loot(g,n)}
  }
  o.refresh=refresh;built.add(o);refresh()
  return null
}
// 0 to 5 heaps along the right wall: the more influence, the odder.
function loot(root,n){
  const g=group(root,4.9,0,-4.9)
  const heap=[
    q=>{const c=crate(q);c.scale.setScalar(.8);const d=crate(q);d.position.set(.95,0,.15);d.scale.setScalar(.62)},
    q=>{for(let i=0;i<5;i++){box(q,[0x2b2f36,0x3a3f47][i%2],(i%3)*.62-.5,.24+(i>2?.48:0),.1,.58,.46,.5);box(q,0x7fc4d8,(i%3)*.62-.5,.26+(i>2?.48:0),.36,.46,.32,.02)}},
    q=>{for(let i=0;i<6;i++){const c=cyl(q,[0xb5523c,0x9c4030][i%2],-.5+(i%3)*.5,.14+(i>2?.25:0),.1,.13,.9,.13);c.rotation.x=Math.PI/2}box(q,0xe9dfc4,0,.62,.1,1.2,.04,.8);orb(q,0xd9a24a,0,.82,.1,.36,.36,.36)},
    q=>{for(const x of [-.6,0,.6]){cyl(q,0x3f6fb5,x,.3,.1,.17,.5,.17);orb(q,0xe8b48a,x,.67,.1,.15,.15,.15);const hat=cyl(q,0xc23b32,x,.9,.1,.13,.32,.13);hat.rotation.z=.15*Math.sign(x)}},
    q=>{box(q,0xd9b44a,0,.12,0,1.5,.22,.9);for(let i=0;i<7;i++)box(q,0xf0cf63,-.5+(i%4)*.34,.29+(i>3?.12:0),(i%2)*.26-.13,.28,.11,.2);cyl(q,0xd9b44a,.45,.62,0,.16,.36,.16);orb(q,0xf0cf63,.45,.92,0,.24,.2,.24)}
  ]
  for(let i=0;i<n;i++)heap[i](group(g,(i%2)*.1,0,i*1.85,-Math.PI/2))
  batch(g);return g
}
const refreshAll=()=>{for(const o of built)o.refresh()}
changed.push(()=>{plates.key='';walls.key='';refreshAll()})

extras.push((v,place)=>{
  if(place.kind!==hideoutKind)return null
  const near=(x,z,r)=>Math.hypot(v.p.x-x,v.p.z-z)<r
  let shown=-1,told=false
  const inside=()=>G.indoor?.where==='room'&&G.indoor.place?.id===place.id||p.room==='place-'+place.id
  return {tick(){
    if(!inside())return '' // every room built near the player ticks
    if(!ours(place)){ // the gang gave it up, or this player left it, while inside
      if(!told){told=true;toast('See ei ole enam teie peidik')}
      return keepers[hideoutKind].text(place)
    }
    told=false
    if(shown!==heaps(total())){shown=heaps(total());refreshAll()}
    if(near(0,-1.2,2.7)){
      const j=view.job
      if(j&&!j.result){
        if(j.kind==='kolimine'&&j.items.some(o=>o[3])&&!j.items.some(o=>o[2]))v.prompt('E','Lõpeta kolimine',()=>send({job:'finish'}))
        return 'töö käib: '+jobs[j.kind].name
      }
      if(view.jobWait>0)return waitText(view.jobWait)
      const o=[...built].find(o=>o.g.parent===v.root);if(o)jobsOn(v,o.things);return 'kes siin on, tulevad kaasa'
    }
    if(near(-5.7,-5.3,1.9)){v.prompt('E','Ava kassa',()=>show('till'));return 'kassas €'+view.till}
    if(near(-3,-5.9,1.5)){v.prompt('E','Ava kapp',()=>show('till'));return 'kapis padruneid '+view.locker.rounds+', granaate '+view.locker.grenades}
    return mine()?.name||''
  },exit(){for(const o of built)if(o.g.parent===v.root)built.delete(o)}}
})

// ---- The plate by each held hideout's door. One small mesh each, only near.
const plates={key:'',list:new Map(),next:0}
const doorOf=id=>{for(const t of town.tiles.values())for(const d of t.doors||[])if(d.places?.[0]?.id===id)return d;return null}
function hang(){
  for(const h of hideouts){
    const by=ownerOf(h.id),d=by&&Math.hypot(h.x-p.x,h.z-p.z)<220&&p.room==='city'?doorOf(h.id):null,had=plates.list.get(h.id),key=d?[d.x,d.y,d.z,by.sign,by.colour].join():''
    if(had?.key===key||!had&&!d)continue
    if(had){dispose(had.g);had.map.dispose();plates.list.delete(h.id)}
    if(!d)continue
    const g=group(outside,d.x,d.y,d.z,d.a||0),pic=picture(128,128,(c,W)=>drawSign(c,by.sign,by.colour,W/2,W/2,W/2-3))
    plane(g,pic.map,.8,.8,1.75,1.75,-.84,{see:true})
    plates.list.set(h.id,{key,g,map:pic.map})
  }
}

// ---- The holder's sign on a few walls of its district: every page works out the same walls from the tile's houses. One mesh
// and one picture for all of them.
const walls={key:'',next:0,mesh:null,map:null,n:0}
const every=.35,most=60 // the share of houses with one; the most signs at a time
function spray(){
  const quads=[],slot=Object.keys(districts),near=[]
  if(Object.keys(holds).length&&p.room==='city')for(const t of town.tiles.values()){
    if(Math.abs(t.x-p.x)>450||Math.abs(t.z-p.z)>450||!t.areas?.length)continue
    const k=districtBy(labelsAt(t.areas,t.x,t.z))
    for(const b of t.solids){
      if(!b.line||b.base||b.old||!b.face)continue
      const [ax,az]=b.line[0]
      if(Math.abs(ax-t.x)>150||Math.abs(az-t.z)>150||hash(ax,az,1740)>every)continue
      const d=districtBy(labelsAt(t.areas,ax,az))||k
      if(!holds[d]||!book.has(holds[d]))continue
      near.push({b,d,t,far:Math.hypot(ax-p.x,az-p.z)})
    }
  }
  near.sort((a,b)=>a.far-b.far)
  for(const {b,d,t} of near.slice(0,most)){
    // On the plain wall between two windows, or under the works' ribbon windows; the longest wall that has room and is not
    // against the next house.
    let area=0;for(let i=1;i<b.line.length;i++)area+=b.line[i-1][0]*b.line[i][1]-b.line[i][0]*b.line[i-1][1]
    const s=area>0?1:-1,low=windowed(b.face),edges=[]
    for(let i=1;i<b.line.length;i++){const [x0,z0]=b.line[i-1],[x1,z1]=b.line[i],l=Math.hypot(x1-x0,z1-z0);if(l>=3)edges.push({x0,z0,ux:(x1-x0)/l,uz:(z1-z0)/l,l})}
    edges.sort((a,b)=>b.l-a.l)
    for(const e of edges.slice(0,4)){
      const gap=low?piersOf(e.l,b.face.style).reduce((m,q)=>!m||q.clear>m.clear+.01?q:m,null):{at:1.05,clear:1.4}
      if(!gap||gap.clear<.8)continue
      const r=Math.min(.62,gap.clear*.46),nx=e.uz*s,nz=-e.ux*s,x=e.x0+e.ux*gap.at+nx*.03,z=e.z0+e.uz*gap.at+nz*.03
      if(t.solids.some(o=>o!==b&&o.line&&inHouse(o,x+nx*1.2,z+nz*1.2,0)))continue
      const y=town.height(x+nx,z+nz)+(low?1.55:.85)
      if(b.h-y<1.2)continue
      quads.push({x,y,z,nx,nz,r,k:slot.indexOf(d)});break
    }
  }
  const key=quads.map(q=>q.x.toFixed(1)+q.k).join()+'|'+Object.entries(holds).map(([k,id])=>k+book.get(id)?.sign+book.get(id)?.colour).join()
  if(key===walls.key)return
  walls.key=key;walls.n=quads.length
  if(walls.mesh){walls.mesh.geometry.dispose();walls.mesh.removeFromParent();walls.mesh=null}
  if(!quads.length)return
  walls.map??=picture(1024,128,c=>slot.forEach((k,i)=>{const o=book.get(holds[k]);if(o){c.globalAlpha=.88;drawSign(c,o.sign,o.colour,i*128+64,64,58,{rough:true});c.globalAlpha=1}}))
  walls.map.draw()
  walls.mat??=new T.MeshLambertMaterial({map:walls.map.map,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-8})
  const pos=[],nor=[],uv=[],index=[],ox=quads[0].x,oz=quads[0].z
  quads.forEach((q,i)=>{
    const rx=q.nz,rz=-q.nx,r=q.r
    for(const [u,v] of [[-r,-r],[r,-r],[-r,r],[r,r]]){pos.push(q.x+rx*u-ox,q.y+v,q.z+rz*u-oz);nor.push(q.nx,0,q.nz);uv.push((q.k+(u>0?1:0))/slot.length,v>0?1:0)}
    index.push(...[0,1,2,2,1,3].map(n=>n+i*4))
  })
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('normal',new T.Float32BufferAttribute(nor,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(index)
  geo.computeBoundingSphere()
  const m=walls.mesh=new T.Mesh(geo,walls.mat);m.name='crew-signs';m.position.set(ox,0,oz);m.renderOrder=-1;m.receiveShadow=true;m.castShadow=false
  outside.add(m)
}
let next=0
onFrame(506.6,()=>{
  const t=performance.now()
  if(t<next||w.game)return inTime((next-t)/1000)
  next=t+1500
  hang();spray()
})
testApi({hideouts:{list:hideouts,by:hideoutBy,doorOf,plates:()=>plates.list.size,signs:()=>walls.n,wallMesh:()=>walls.mesh,rooms:()=>built.size}})
