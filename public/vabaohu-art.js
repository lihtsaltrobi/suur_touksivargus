// B1802: the Open Air Museum drawn: each tile puts what stands on it into one mesh of the shared painted material, in short steps
// (build-steps.js). old-farm-kit.js and old-village-kit.js make the shapes, vabaohu-place.js says where. The sails and the water wheel
// are meshes of their own, which vabaohu.js turns while one is near.
import {T,group,sign,lit,painted} from './art.js'
import {floors} from './clearings.js'
import {late} from './build-steps.js'
import {solid} from './shapes.js'
import {grove} from './grove.js'
import {post} from './props-rules.js'
import {now} from './season.js'
import {addHerd} from './herds.js'
import {ROOM} from './lit-rules.js'
import {headingOf} from './facing.js'
import {sheetMesh} from './vargamae-art.js'
import * as F from './old-farm-kit.js'
import * as K from './old-village-kit.js'
import * as V from './vabaohu-place.js'

for(const h of V.herds)addHerd(h)
export const built=new Map() // tile key -> triangles, for the checks
export const moving=new Map() // id -> its mesh now: the sails by mill, 'wheel'
export const levels=new Map() // house id -> the height of its threshold, for the smoke and the people

// sheetMesh() in steps, for a sheet of tens of thousands of triangles.
export function* meshOf(s,parent,name){
  const n=s.at.length,at=new Float32Array(n),normal=new Float32Array(n),colour=new Float32Array(n),low=[Infinity,Infinity,Infinity],high=[-Infinity,-Infinity,-Infinity],q=s.at,c=s.colours
  for(let i=0;i<n;i+=3){for(let k=0;k<3;k++){const v=q[i+k];if(v<low[k])low[k]=v;if(v>high[k])high[k]=v;colour[i+k]=c[i+k]}if(i%3000===0&&late())yield}
  const mid=low.map((v,k)=>(v+high[k])/2)
  for(let i=0;i<n;i+=9){
    for(let k=0;k<9;k++)at[i+k]=q[i+k]-mid[k%3]
    const ax=at[i+3]-at[i],ay=at[i+4]-at[i+1],az=at[i+5]-at[i+2],bx=at[i+6]-at[i],by=at[i+7]-at[i+1],bz=at[i+8]-at[i+2],x=ay*bz-az*by,y=az*bx-ax*bz,z=ax*by-ay*bx,l=Math.hypot(x,y,z)||1
    for(let k=0;k<9;k+=3){normal[i+k]=x/l;normal[i+k+1]=y/l;normal[i+k+2]=z/l}
    if(i%2250===0&&late())yield
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(at,3));geo.setAttribute('normal',new T.BufferAttribute(normal,3));geo.setAttribute('color',new T.BufferAttribute(colour,3))
  const half=low.map((v,k)=>(high[k]-v)/2);geo.boundingBox=new T.Box3(new T.Vector3(...half.map(v=>-v)),new T.Vector3(...half));geo.boundingSphere=new T.Sphere(new T.Vector3(),Math.hypot(...half))
  const mesh=new T.Mesh(geo,painted);mesh.position.set(...mid);mesh.castShadow=mesh.receiveShadow=true;mesh.userData.tileGeometry=true;mesh.name=name;mesh.userData.corners=n/3;parent.add(mesh)
}
const wood=0x4a4036,ink='#efe9dc'
function turning(t,id,q,draw,turn){
  const s=new F.Sheet();draw(s.frame(0,0,0,0));const g=group(t.dynamic,q.x,q.y,q.z,q.a),mesh=sheetMesh(s,g,'Vabaõhumuuseum: '+id)
  // Its own middle back to the hub, so that it turns about it.
  mesh.geometry.translate(mesh.position.x,mesh.position.y,mesh.position.z);mesh.position.set(0,0,0);mesh.rotation.z=turn;moving.set(id,mesh)
}
floors.push(function*(t){
  if(!V.near(t))return
  t.keep.push(...V.clear.filter(([x,z,r])=>Math.abs(x-t.x)<150+r&&Math.abs(z-t.z)<150+r))
  const s=new F.Sheet(),ground=(x,z)=>t.height(x,z),own=(x,z)=>V.owns(t,x,z),snow=now.season==='winter'
  const add=(x,z,w,d,top,a=0)=>t.solids.push(Object.assign(solid(x,z,w,d,top,a),{free:true})) // a yard shuts nobody in (escape-rules.js)
  for(const h of V.houses){
    if(!own(h.x,h.z))continue
    const c=Math.cos(h.a),q=Math.sin(h.a),at=(u,v)=>[h.x+u*c+v*q,h.z-u*q+v*c],y=[[-1,-1],[1,-1],[1,1],[-1,1],[0,1],[0,-1]].map(([e,f])=>ground(...at(e*h.l/2,f*h.d/2))),up=Math.max(...y)+.12,F0=h.foot||0
    levels.set(h.id,up);K.building(s.frame(h.x,up,h.z,h.a),h,up-Math.min(...y)+.35,snow)
    const top=up+F0+h.h+(h.upper?.h||0)+h.rise*.5
    if(h.shelter)for(let u=-h.l/2+.3;u<=h.l/2-.2;u+=(h.l-.6)/6)for(const e of [-1,1])add(...at(u,e*(h.d/2-.3)),.3,.3,top,h.a)
    else{
      // One walks under a roof that stands out on posts.
      let u=-h.l/2;for(const [share,,back=0] of Array.isArray(h.walls.s)?h.walls.s:[[1]]){const w=share*h.l;add(...at(u+w/2,-back/2),w+.2,h.d+.2-back,top,h.a);u+=w}
      if(h.annex?.kind==='glass')add(...at((h.annex.at-.5)*h.l,h.d/2+h.annex.d/2),h.annex.w,h.annex.d,up+F0+h.annex.h,h.a)
    }
    // Its windows glow in the evening.
    const g=group(t.g,h.x,up,h.z,h.a)
    h.open.forEach(([side,d,kind],i)=>{
      if(!/^(window|pane|wide)/.test(kind)||i%3===1)return
      const [a,b]=F.corners(h.l,h.d)[side],l=Math.hypot(b[0]-a[0],b[1]-a[1]),x=(b[0]-a[0])/l,z=(b[1]-a[1])/l,[W,H,lift]=K.sizes[kind],m=Math.max(W/2+.3,Math.min(l-W/2-.3,d)),far=kind==='window'?1:2
      if(side==='s'&&Array.isArray(h.walls.s)){let e=0;for(const [share,,back=0] of h.walls.s){e+=share*h.l;if(m<e){if(back)return;break}}}
      for(const e of [-1,1])for(let f=0;f<far;f++)lit(g,0x2d3b44,ROOM,a[0]+x*(m+e*W*.25)-z*.118,F0+lift+H*(f+.5)/far,a[1]+z*(m+e*W*.25)+x*.118,Math.abs(x)*(W*.44)+Math.abs(z)*.02,H*.9/far,Math.abs(z)*(W*.44)+Math.abs(x)*.02)
    })
    if(h.id==='pritsikuur')K.turret(s,0,up+h.h+h.rise-up,1.5,2.6,1.3,h.paint,'vane',snow)
    if(h.id==='kabel')K.turret(s,-h.l/2+3.2,F0+h.h+h.rise,1.75,2.1,1.7,0x6b4c36,'cross',snow)
    if(late())yield
  }
  // Fences are cut at the tile's edge, where a way goes through and at their gates.
  const ways=t.ways.filter(w=>w.line.some(([x,z])=>Math.abs(x-t.x)<230&&Math.abs(z-t.z)<230)),open=(x,z)=>V.gates.some(([u,v,r])=>Math.hypot(x-u,z-v)<r)||ways.some(w=>{for(let i=1;i<w.line.length;i++){const [a,b]=w.line[i-1],[c,d]=w.line[i],l=(c-a)**2+(d-b)**2||1,k=Math.max(0,Math.min(1,((x-a)*(c-a)+(z-b)*(d-b))/l));if(Math.hypot(x-a-(c-a)*k,z-b-(d-b)*k)<w.width/2+.7)return true}return false})
  function* fence(line,high,thick,draw){
    const p=[];for(const q of F.along(line,.8))p.push([q.x,q.z]);p.push(line.at(-1));let run=[]
    const flush=()=>{if(run.length>2){const l=[run[0]];for(let i=1;i<run.length-1;i++){const [a,b]=l.at(-1),[c,d]=run[i],[e,f]=run[i+1];if(Math.abs((c-a)*(f-d)-(d-b)*(e-c))>.02*Math.hypot(c-a,d-b)*Math.hypot(e-c,f-d))l.push(run[i])}l.push(run.at(-1));draw(l)
      for(let i=0;i<run.length-1;i+=4){const [a,b]=run[i],[c,d]=run[Math.min(run.length-1,i+4)],x=(a+c)/2,z=(b+d)/2,w=Math.hypot(c-a,d-b);if(w>.2)add(x,z,w,thick,ground(x,z)+high,Math.atan2(b-d,c-a))}}run=[]}
    for(const q of p){if(own(...q)&&!open(...q)){run.push(q);if(run.length>40){flush();run=[q]}}else flush();if(late())yield}flush()
  }
  for(const l of V.stoneWalls)yield* fence(l,1,.75,l=>K.dryWall(s,l,ground,1.05,snow))
  for(const l of V.poleFences)yield* fence(l,1.1,.2,l=>F.poleFence(s,l,ground))
  for(const l of V.lathFences)yield* fence(l,1.05,.15,l=>K.lathFence(s,l,ground,1.05,0xd9d4c6))
  for(const l of V.highFences)yield* fence(l,1.9,.25,l=>K.highFence(s,l,ground))
  yield* fence(V.boundary.slice(1),1.15,.15,l=>K.rails(s,l,ground,[.35,.75,1.15],0x8a8071,3))
  for(const l of V.nets)if(own(...l[0]))K.net(s,l,ground)
  for(const ring of V.ponds)if(own(...ring[0])){
    const top=Math.max(...ring.map(([x,z])=>ground(x,z)))+.05;K.pond(s,ring,top,ground,snow)
    ring.forEach(([a,b],i)=>{const [c,d]=ring[(i+1)%ring.length];add((a+c)/2,(b+d)/2,Math.hypot(c-a,d-b),.4,top+.55,Math.atan2(b-d,c-a))});if(late())yield
  }
  const put=(x,z,a=0)=>{const y=ground(x,z);s.frame(x,y,z,a);return y},each=(list,draw)=>{for(const q of list){const x=q.x??q[0],z=q.z??q[1],a=q.a??q[2]??0;if(own(x,z))draw(q,x,z,put(x,z,a),a)}}
  for(const m of V.mills)if(own(m.x,m.z)){
    const y=put(m.x,m.z,m.a);K.mill(s,m,snow);const w=m.kind==='dutch'?m.r0*1.7:m.foot==='cone'?m.w*1.35:m.w;add(m.x,m.z,w,w,y+(m.up||0)+m.h,m.a)
    const h=V.hub(m);turning(t,m.id,{...h,y:y+h.y},s=>K.sails(s,m.sail),.5+m.x%1);if(late())yield
  }
  if(own(V.wheel.x,V.wheel.z)){
    const y=levels.get('kahala')+1.05;turning(t,'wheel',{...V.wheel,y},s=>K.waterwheel(s,V.wheel.r,V.wheel.w),0)
    // The race from the pond to the wheel: water between two boards, planks over it where one walks.
    const [a,b]=V.flume,n=8,l=Math.hypot(b[0]-a[0],b[1]-a[1]),dx=(b[0]-a[0])/l,dz=(b[1]-a[1])/l,q=Array.from({length:n+1},(_,i)=>{const x=a[0]+dx*l*i/n,z=a[1]+dz*l*i/n;return [x,ground(x,z)+.09,z]});s.frame()
    for(let i=1;i<=n;i++){const p=(k,o,up=0)=>[q[k][0]-dz*o,q[k][1]+up,q[k][2]+dx*o];s.quad(p(i-1,.6),p(i,.6),p(i,-.6),p(i-1,-.6),snow?0xc9dbe4:0x3f5f63,.95+.1*(i%2));for(const e of [-1,1]){s.pole(F.colours.board,p(i-1,e*.68,.06),p(i,e*.68,.06),.11,4)}if(open(q[i][0],q[i][2]))for(let k=0;k<4;k++){const t=(k+.5)/4;s.frame(q[i-1][0]+(q[i][0]-q[i-1][0])*t,q[i][1]+.16,q[i-1][2]+(q[i][2]-q[i-1][2])*t,Math.atan2(-dz,dx));s.box(F.colours.board,0,0,0,.24,.06,1.9,0,0,.85+.3*s.r());s.frame()}}
  }
  each([V.bigWell],(q,x,z,y,a)=>{const u=K.sweepWell(s,q);add(x,z,1,1,y+6,a);add(x+u*Math.cos(a),z-u*Math.sin(a),2.6,2.6,y+.95,a)})
  each(V.wells,(q,x,z,y,a)=>{F.well(s);add(x,z,1.4,1.4,y+.95,a)})
  each([V.cone],(q,x,z,y)=>{K.coneHut(s,q.r,q.h);for(let i=0;i<8;i++){const a=i*Math.PI/4+.39;if(Math.abs(a-Math.PI/2)>.5)add(x+Math.cos(a)*1.7,z+Math.sin(a)*1.7,1.3,.5,y+2,-a+Math.PI/2)}})
  each([V.swing],(q,x,z,y,a)=>{K.swingFrame(s);for(const e of [-1.75,1.75])add(x+e*Math.sin(a),z+e*Math.cos(a),3.2,.3,y+2,a)})
  each(V.tables,(q,x,z,y,a)=>{K.table(s);add(x,z,2.3,.9,y+.78,a)});each(V.carts,(q,x,z,y,a)=>{F.cart(s);add(x,z,2.9,1.5,y+1.1,a)})
  each(V.woods,(q,x,z,y,a)=>{F.wood(s,q.l);add(x,z,q.l,1,y+1.3,a)});each(V.stacks,(q,x,z,y)=>{s.frame(x,y,z);F.stack(s,q[2]);add(x,z,2.2,2.2,y+q[2]*.8)})
  each(V.boats,(q,x,z,y,a)=>{K.boat(s);add(x,z,4.6,1.4,y+.6,a)});each(V.plots,q=>K.beds(s,q.l,q.d,snow));each(V.outhouses,(q,x,z,y,a)=>{K.outhouse(s,snow);add(x,z,1.5,1.5,y+2.2,a)})
  each(V.hives,(q,x,z,y)=>{s.lathe(0xb99a4c,0,0,[[.35,.24],[.6,.28],[.85,.2],[1,.05]],8);s.box(F.colours.board,0,.2,0,.7,.3,.6)})
  if(late())yield
  // Round the block of flats.
  const near=(u,v,draw)=>{const q=V.by('kolhoos',u,v);if(own(q.x,q.z)){const y=put(q.x,q.z,q.a);draw(q,y)}}
  near(-13.5,3,()=>K.washing(s));near(6.4,9.5,(q,y)=>{K.saloon(s);add(q.x,q.z,4,1.6,y+1.3,q.a)});near(-5.6,9,(q,y)=>{K.milkStand(s);add(q.x,q.z,1.9,1.1,y+.75,q.a)})
  near(2.6,6.6,()=>{s.pole(F.colours.oldLog,[0,-.2,0],[0,1,0],.05,4);for(let i=0;i<4;i++)s.box([0x3f6f9a,0x3f6f9a,0x7a8a58,0x3f6f9a][i],-.5+i*.34,1.25,0,.3,.42,.14)})
  // Lattices and pickets, benches before the longer houses.
  for(const [id,u] of [['sassi',.2],['pulga',.3],['roosta',.1],['kolga',.12],['kostri',.12],['kool',-.1],['nuki',.2],['setu',-.1],['peipsi',.14],['ritsu',.1]]){const h=V.house(id),q=V.by(id,u*h.l,h.d/2+.75);if(own(q.x,q.z)){put(q.x,q.z,q.a);F.bench(s,2)}}
  // Gravel before the inn, a rail for the horses at the shop and the inn, the shop's own board.
  {const q=V.by('kolu',0,10.4);if(own(q.x,q.z))for(const v of [7.6,8.7,9.8,10.9,12])F.path(s,[-12,-6,0,6,12].map(u=>{const e=V.by('kolu',u,v);return [e.x,e.z]}),(x,z)=>ground(x,z)+.03,.8,snow,0xb09c7c)}
  for(const [id,u,v] of [['lau',-2.6,6.1],['kolu',14,8]]){const q=V.by(id,u,v);if(own(q.x,q.z)){put(q.x,q.z,q.a);for(const e of [-1.2,1.2])s.pole(F.colours.oldLog,[e,-.3,0],[e,.85,0],.13,6);s.pole(F.colours.pole,[-1.6,.92,0],[1.6,.92,0],.12,6,1,true);t.props.push(post(q.x,q.z,.3,1))}}
  {const h=V.house('lau'),q=V.by('lau',(.38-.5)*h.l,h.d/2+.13);if(own(q.x,q.z)){const f=group(t.g,q.x,levels.get('lau'),q.z,q.a);s.frame(q.x,levels.get('lau'),q.z,q.a);for(const e of [-1.1,1.1])s.box(F.colours.iron,e,2.66,.3,.03,.03,.6);s.box(0xf0ebe0,0,2.4,.6,2.7,.44,.06);sign(f,'KOLONIAALKAUP',0,2.4,.645,2.5,.36,'#f0ebe0','#2a1c1a')}}
  // Road signs to the gate, the same brown boards as Vargamäe's.
  for(const q of V.signs)if(own(q.x,q.z)){const y=ground(q.x,q.z),w=q.text.length*.2+.5;s.frame(q.x,y,q.z,q.a);for(const e of [-1,1])s.box(0x6b6e70,e*w*.36,1.15,-.04,.07,2.3,.07);s.box(0x6e4426,0,2,0,w,.56,.05);sign(group(t.g,q.x,y,q.z,q.a),q.text,0,2,.035,w-.1,.46,'#6e4426','#ffffff');t.props.push(post(q.x,q.z,.3,1.5))}
  // The gate: two posts, a beam, the name.
  const E=V.entrance
  if(own(E.x,E.z)){
    const a=E.a,y=put(E.x,E.z,a),L=E.w;for(const e of [-1,1]){s.box(wood,e*L/2,2.1,0,.42,4.4,.42);s.pole(wood,[e*L/2,3,0],[e*(L/2-1.2),4.15,0],.11,5);add(E.x+e*L/2*Math.cos(a),E.z-e*L/2*Math.sin(a),.5,.5,y+4,a)}s.box(wood,0,4.25,0,L+1.6,.4,.36);F.boards(s,L+1.4,.7,4.45,.45,{over:.25,snow})
    const g=group(t.g,E.x,y,E.z,a);for(const e of [0,Math.PI]){const f=group(g,0,3.72,0,e);sign(f,'VABAÕHUMUUSEUM',0,0,.1,5.4,.62,'#4a4036',ink)}s.box(wood,0,3.72,0,5.6,.76,.14)
  }
  // A board with its name before each thing to see, towards the way one comes by.
  for(const q of V.sights)if(own(q.x,q.z)){
    const [x,z,a]=V.plate(q,ways,(x,z)=>headingOf(-x,-z)),y=put(x,z,a),w=Math.min(2.6,q.name.length*.1+.35);for(const e of [-1,1])s.box(F.colours.oldLog,e*(w/2-.08),.6,-.05,.08,1.4,.08);s.box(wood,0,1.2,0,w,.42,.06);t.props.push(post(x,z,.3,1.4))
    sign(group(t.g,x,y,z,a),q.name,0,1.2,.036,w-.1,.32,'#4a4036',ink)
  }
  for(const q of V.boardsAt)if(own(q.x,q.z)){
    const y=put(q.x,q.z,q.a);for(const e of [-1,1])s.box(wood,e*1.15,1.15,-.06,.13,2.5,.13);s.box(0xe6dfc9,0,1.4,0,2.2,1.35,.07);s.box(wood,0,.68,.02,2.3,.1,.12);F.boards(s,2.6,.5,2.2,.35,{over:.22,snow});add(q.x,q.z,2.4,.3,y+2.3,q.a)
    // The plan itself: ways and houses in little.
    const [mx,mz]=[-5490,455],k=2.05/900,P=(x,z,o)=>[(x-mx)*k,1.4-(z-mz)*k*.78,o];for(const h of V.houses)if(h.l>9){const [u,v,o]=P(h.x,h.z,.045);s.box(0x8c3b2a,u,v,o,.045,.03,.02,0,h.a)}
    for(const p of V.ponds){const [u,v,o]=P(...p[0],.045);s.box(0x4d7f95,u,v,o,.05,.06,.015)}{const [u,v,o]=P(q.x,q.z,.06);s.box(0xd8231f,u,v,o,.05,.05,.03,0,.785)}
    sign(group(t.g,q.x,y,q.z,q.a),'VABAÕHUMUUSEUMI PLAAN',0,2.02,.04,1.9,.16,'#4a4036',ink);if(late())yield
  }
  yield
  if(s.at.length){built.set(t.x+','+t.z,s.triangles);yield* meshOf(s,t.g,'Vabaõhumuuseum')}
  yield
  const trees=[...V.birches.map(q=>[...q.slice(0,2),'birch',q[2]]),...V.oaks.map(q=>[...q,'oak',1.25])].filter(([x,z])=>own(x,z));if(trees.length)grove(t.g,trees,ground,(x,z,top)=>t.props?.push(post(x,z,.3,top)))
})
