// B2084: the casino's rooms as one set of meshes, made in small steps: the foyer first, then the hall, then the poker room. A room is five meshes:
// what is matte or printed, what is polished, what glows, soft light and soft shadow, the floor. Under the hall's floor hangs the hall upside down
// (its large shapes only; not on a phone). No lamp of three.js and no shadow: the light is in the corners' colours. What moves: the doors, the
// wheel of fortune and the lift (life.js turns them).
import {T,group} from '../../art.js'
import {Mold,daylight,rgb} from './mold.js'
import {painting,at} from './sheet.js'
import {tamm,P,brass,leaf} from './tamm.js'
import {hall,hallFloor} from './hall.js'
import {foyer,air as foyerAir,lamps as foyerLamps} from './foyer.js'
import {poker,air as pokerAir,lamps as pokerLamps} from './poker.js'
import {fortuneWheel} from './pieces.js'
import {meri,seaHall,seaFloor,shoal,swarm} from './meri.js'
import {L,M} from './plan.js'
import {paper} from '../../paper.js'

const R=Math.PI/2
// A soft round spot: light where a corner's strength is 0 (added), shadow where its colour is black (laid over).
function spotPicture(){
  const n=64,d=new Uint8Array(n*n*4);for(let y=0;y<n;y++)for(let x=0;x<n;x++){const r=Math.hypot(x-31.5,y-31.5)/32,v=Math.round(255*Math.max(0,1-r)**2.2),i=(y*n+x)*4;d[i]=d[i+1]=d[i+2]=d[i+3]=v}
  const t=new T.DataTexture(d,n,n);t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t
}
export function molds({phone=false}={}){
  const [a,b,c,d]=at('white'),o={detail:phone?.6:1,step:phone?1.7:1.35,blank:[(a+c)/2,(b+d)/2]},m=new Mold(o),s=new Mold(o),g=new Mold(o),h=new Mold({step:99}),k={m,s,g,h,p:m,q:g,l:g,all:[m,s,g,h],lite:phone}
  k.big=()=>{for(const q of [m,s,g])q.large()}
  // Light that lies on a floor, or stands upright facing a; and a shadow on a floor.
  k.pool=(col,x,y,z,r,v=1)=>{h.alpha=0;h.quad([x-r,y,z+r],[x+r,y,z+r],[x+r,y,z-r],[x-r,y,z-r],rgb(col,v),{t:[[0,0],[1,0],[1,1],[0,1]]})}
  k.flare=(col,x,y,z,r,a=0,v=1,sy=1)=>{h.alpha=0;h.card(rgb(col,v),x,y,z,r*2,r*2*sy,[0,0,1,1],{a,step:99})}
  k.dark=(x,z,r,v,{sx=1,a=0,y=.012}={})=>{h.alpha=v;h.at(x,y,z,a,()=>h.quad([-r*sx,0,r],[r*sx,0,r],[r*sx,0,-r],[-r*sx,0,-r],[0,0,0],{t:[[0,0],[1,0],[1,1],[0,1]]}))}
  return k
}
export function rooms({phone=false}={}){
  const root=new T.Group(),own=[],stats={triangles:0,mirror:0,parts:{}},zones={fuajee:group(root),saal:group(root),pokker:group(root),meri:group(root)}
  root.name='Kasiino';for(const g of Object.values(zones))g.visible=false
  const A={root,zones,stats,ready:{fuajee:false,saal:false,pokker:false,meri:false},turning:[],wheel:null,doors:{},phone}
  let mat
  const add=(g,mesh,order=0)=>{mesh.renderOrder=order;mesh.castShadow=mesh.receiveShadow=false;mesh.matrixAutoUpdate=false;g.add(mesh);return mesh}
  function* materials(){
    const skin=yield* painting(tamm.print,phone?.5:1);yield
    const matcap=tamm.matcap(),spots=spotPicture();own.push(skin,matcap,spots)
    mat={skin,flat:new T.MeshBasicMaterial({vertexColors:true,fog:false,map:skin}),shine:new T.MeshMatcapMaterial({vertexColors:true,fog:false,matcap}),
      bright:new T.MeshBasicMaterial({vertexColors:true,fog:false,map:skin,toneMapped:false,side:T.DoubleSide}),
      soft:new T.MeshBasicMaterial({vertexColors:true,fog:false,map:spots,transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,toneMapped:false})}
    A.materials=mat;A.pictures=[skin,matcap,spots]
  }
  // One room: its shapes gathered, then lit, then shown.
  function* room(name,make,light,mat){
    const k=molds({phone});yield* make(k);const g=zones[name],lit=daylight(light),solid=[]
    for(const [q,m,l,title] of [[k.m,mat.flat,lit,'Matt'],[k.s,mat.shine,lit,'Läikiv'],[k.g,mat.bright,null,'Hele']]){stats.parts[name+' '+title]=q.triangles;stats.triangles+=q.triangles;solid.push(add(g,yield* q.meshing(m,l,title)));yield}
    stats.triangles+=k.h.triangles;stats.parts[name+' soft']=k.h.triangles;add(g,yield* k.h.meshing(mat.soft,null,'Kuma'),4);yield
    return {g,lit,solid}
  }
  // A door leaf of green leather and brass, its hinge at the origin, reaching to +x·side.
  function* leafOf(w,h,side){
    const k=molds({phone}),{m,s}=k,x=side*w/2;m.box(0x1c5a40,x,h/2,0,w-.02,h,.07,{skip:'b'});for(const f of [-1,1]){for(const u of [.05,w-.06])s.box(brass,side*u,h/2,f*.04,.07,h,.03);for(const y of [.1,h-.06])s.box(brass,x,y,f*.04,w,.1,.03);s.cyl(brass,side*(w-.2),1.15,f*.1,.022,.8,6);m.at(x,h*.6,f*.05,f<0?Math.PI:0,()=>leaf(m,0,0,0,Math.min(1.3,w*.8),0,0,0,brass,false))}
    const g=new T.Group(),lit=daylight({...tamm.air,lamps:[{p:[0,3,3],c:0xffc878,k:5,r:1.5,far:12},{p:[0,3,-3],c:0xffc878,k:5,r:1.5,far:12}]});for(const [q,mm] of [[m,mat.flat],[s,mat.shine]]){stats.triangles+=q.triangles;const o=yield* q.meshing(mm,lit,'Uks');o.castShadow=o.receiveShadow=false;g.add(o)}
    return g
  }
  function* pair(name,x,z,w,h){const d=[];for(const s of [-1,1]){const g=yield* leafOf(w,h,s);g.position.set(-s*w+x,0,z);root.add(g);d.push(g);yield}A.doors[name]={leaves:d,open:0,set(v){this.open=v;d[0].rotation.y=-v*R*this.way;d[1].rotation.y=v*R*this.way;},way:1}}
  // wide, long: metres of the picture; X, Z: half the room.
  function* floorOf(H,{style,shape,wide,X,Z,pictures=A.pictures}){
    const w=phone?512:1024,c=paper(w,Math.round(w*2*Z/wide)),g=c.getContext('2d'),s=w/wide;g.scale(s,s);g.translate(X,Z);yield* style.floor(g,L);yield
    const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;own.push(map);pictures.push(map);const clear=phone?0:style.clear,f=new Mold({detail:phone?.6:1});shape(f);stats.triangles+=f.triangles
    add(H.g,yield* f.meshing(new T.MeshBasicMaterial({vertexColors:true,fog:false,map,transparent:clear>0,opacity:1-clear}),H.lit,'Põrand'),1)
    if(!clear)return
    // The mirror: the same corners, only the large shapes' triangles.
    const u=group(H.g);u.name='Peegeldus';u.scale.y=-1;u.position.y=-.01
    for(const m of H.solid){const q=new T.BufferGeometry(),{geometry:o}=m;for(const n of Object.keys(o.attributes))q.setAttribute(n,o.attributes[n]);q.setIndex(new T.BufferAttribute(o.index.array.slice(0,m.userData.large),1));q.boundingSphere=o.boundingSphere;const e=new T.Mesh(q,m.material);e.userData.own=true;e.name=m.name+' peeglis';stats.mirror+=m.userData.large/3;add(u,e)}
  }
  A.steps=(function*(){
    yield* materials()
    const F=yield* room('fuajee',foyer,{...foyerAir,lamps:foyerLamps,dark:tamm.dark},mat);void F
    {const k=molds({phone}),{wheel}=L.foyer,g=group(zones.fuajee,wheel.x,wheel.y,wheel.z);fortuneWheel(k,P,wheel.r);const lit=daylight({...foyerAir,lamps:[{p:[0,2,3],c:0xffe0b0,k:9,r:1.4,far:12}]});for(const [q,m] of [[k.m,mat.flat],[k.s,mat.shine]]){stats.triangles+=q.triangles;const o=yield* q.meshing(m,lit,'Õnneratas');g.add(o)}A.wheel=g}
    yield* pair('saal',0,L.foyer.z0-.02,L.door.half,L.door.top-.02)
    A.ready.fuajee=true;yield 'fuajee'
    const H=yield* room('saal',hall,{...tamm.air,lamps:tamm.lamps(L),dark:tamm.dark},mat);yield* floorOf(H,{style:tamm,shape:hallFloor,wide:L.X,X:L.X,Z:L.Z})
    yield* pair('pokker',L.poker.door.x,L.back-.1,L.poker.door.half,L.poker.door.top-.02);A.doors.pokker.way=-1
    A.ready.saal=true;yield 'saal'
    yield* room('pokker',poker,{...pokerAir,lamps:pokerLamps,dark:tamm.dark},mat);A.ready.pokker=true
  })()
  // B2234: the VIP floor, made only for who may go there: its own pictures, the same programs. What turns: the shoals.
  A.dive=function*(){
    A.dived=true
    const skin=yield* painting(meri.print,phone?.5:1);yield;const matcap=meri.matcap();own.push(skin,matcap);A.seaPictures=[skin,matcap]
    // One side only: one looks through the near side of the tower into its water.
    const sea={flat:new T.MeshBasicMaterial({vertexColors:true,fog:false,map:skin}),shine:new T.MeshMatcapMaterial({vertexColors:true,fog:false,matcap}),bright:new T.MeshBasicMaterial({vertexColors:true,fog:false,map:skin,toneMapped:false}),soft:mat.soft}
    A.seaMaterials=sea;const G=yield* room('meri',seaHall,{...meri.air,lamps:meri.lamps,dark:meri.dark},sea);yield* floorOf(G,{style:meri,shape:seaFloor,wide:2*M.X,X:M.X,Z:M.Z,pictures:A.seaPictures})
    for(const [make,v] of [[m=>shoal(m,phone),.045],...(phone?[1]:[0,1]).map(j=>[m=>swarm(m,j,phone),j?-.27:.36])]){
      const [m]=molds({phone}).all,g=group(zones.meri,M.x,0,M.z);yield* make(m);stats.triangles+=m.triangles;stats.parts['meri parv '+v]=m.triangles;const o=yield* m.meshing(sea.bright,null,'Parv');g.add(o);A.turning.push([g,v]);yield}
    A.ready.meri=true
  }
  A.free=()=>{for(const t of own)t.dispose();own.length=0;root.traverse(o=>{if(o.isMesh)o.geometry.dispose()});for(const m of Object.values({...mat,...A.seaMaterials&&{a:A.seaMaterials.flat,b:A.seaMaterials.shine,c:A.seaMaterials.bright}}))m.dispose?.();root.removeFromParent()}
  return A
}
