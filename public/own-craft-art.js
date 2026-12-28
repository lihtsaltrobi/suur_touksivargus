// B2069: the shapes of the helicopters and boats of one's own (craft-types.js): three made-up helicopters, a rubber boat and a fast
// motor boat. A body is a skin over rings, its windows are pieces of the same skin a little further out, so they fit it. All that
// never moves is one mesh (bake), the two rotors one each; the shapes are made once and shared by all of a type and colour.
import {T,bake,group,box,cyl,orb,sign,piece,ink,white} from './art.js'

const steel=0x8d949c,dark=0x1c2430,glass=0x2f4354,black=0x15171b,orange=0xff6a1f
const canopy=new T.MeshStandardMaterial({color:0x9fdcff,transparent:true,opacity:.42,roughness:.2})
// Rings from the tail to the nose: [along, height of the middle, half the width, up from the middle, down from it, how square 0…1].
function onRing([x,y,w,up,down,k=.25],a){
  const c=Math.cos(a),s=Math.sin(a),p=1/(1+k*2),q=v=>Math.sign(v)*Math.abs(v)**p
  return [x,y+(s>0?up:down)*q(s),w*q(c)]
}
const mix=(a,b,f)=>Array.from({length:6},(_,i)=>(a[i]??.25)+((b[i]??.25)-(a[i]??.25))*f)
function ringAt(rings,x){
  for(let i=1;i<rings.length;i++)if(x<=rings[i][0]||i===rings.length-1){const a=rings[i-1],b=rings[i];return mix(a,b,Math.max(0,Math.min(1,(x-a[0])/(b[0]-a[0]))))}
}
function shape(corners){
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(corners.flat(),3));g.computeVertexNormals();return g
}
function skin(rings,n=14){
  const out=[],at=(i,k)=>onRing(rings[i],(k+.5)*2*Math.PI/n)
  for(let i=1;i<rings.length;i++)for(let k=0;k<n;k++){const a=at(i-1,k),b=at(i,k),c=at(i,k+1),d=at(i-1,k+1);out.push(a,b,c,a,c,d)}
  for(const [i,s] of [[0,1],[rings.length-1,-1]])for(let k=1;k<n-1;k++){const l=[at(i,0),at(i,k),at(i,k+1)];out.push(...(s>0?l:l.reverse()))}
  return shape(out)
}
// A window: the skin from x0 to x1 and from the angle a0 to a1 (0 at the right side, a quarter turn is the top), `by` further out.
function pane(rings,x0,x1,a0,a1,by=.025,slant=0){
  const out=[],m=Math.max(2,Math.ceil(Math.abs(x1-x0)/.35)),n=Math.max(2,Math.ceil(Math.abs(a1-a0)/.3))
  const at=(i,k)=>{
    const a=a0+(a1-a0)*k/n,x=x0+(x1-x0)*i/m+slant*(k/n-.5),r=ringAt(rings,x),wide=[...r];wide[2]+=by;wide[3]+=by;wide[4]+=by
    return onRing(wide,a)
  }
  for(let i=0;i<m;i++)for(let k=0;k<n;k++){const a=at(i,k),b=at(i+1,k),c=at(i+1,k+1),d=at(i,k+1);out.push(a,b,c,a,c,d)}
  if(a1<a0)for(let i=0;i<out.length;i+=3)[out[i],out[i+1]]=[out[i+1],out[i]]
  return shape(out)
}
const both=(rings,x0,x1,a0,a1,by,slant)=>[pane(rings,x0,x1,a0,a1,by,slant),pane(rings,x0,x1,Math.PI-a0,Math.PI-a1,by,slant)]
const made=new Map(),once=(key,make)=>{if(!made.has(key))made.set(key,make());return made.get(key)}

// Each: the body's rings, the boom, what it stands on, its rotor. x forward, y from 1.43 m over what it stands on.
const D=Math.PI/180
const helis={
  saask:{
    body:[[-1.25,.02,.3,.42,.36],[-.75,.06,.6,.75,.62],[0,.06,.78,.98,.78],[.7,-.02,.78,.94,.74],[1.3,-.16,.6,.66,.56],[1.72,-.3,.26,.28,.26]],
    boom:[[-4.6,.52,.07,.08,.08],[-1.1,.2,.17,.2,.2]],
    windows:[],bubble:[.1,1.62,-24*D,204*D],mast:1.32,rotor:3.7,blades:2,tail:[-4.5,.55,.16,.62],fin:[-4.45,.62,.5,.95],skid:[2.7,.74],name:'SÄÄSK',plate:[-2.5,.34,.21,.9,.2]
  },
  kiil5:{
    body:[[-2.3,.42,.36,.42,.4],[-1.5,.2,.86,.86,.84,.4],[-.4,.08,1.05,1.06,.98,.45],[.9,.04,1.05,1.02,.96,.45],[1.8,-.12,.88,.78,.76,.35],[2.45,-.32,.5,.42,.48],[2.72,-.42,.2,.16,.2]],
    boom:[[-6,.95,.1,.13,.12],[-2,.55,.3,.32,.32]],
    windows:[[.98,2.34,38*D,142*D,-.0],[-1.25,-.28,8*D,50*D],[-.1,.8,2*D,50*D],[1,1.95,-6*D,34*D]],
    hump:[[-2.2,1.05,.3,.14,.4],[-1.4,1.16,.5,.3,.4,.4],[.1,1.16,.46,.32,.4,.4],[.75,1.05,.24,.14,.3]],
    mast:1.66,rotor:4.8,blades:3,tail:[-5.95,1,.2,.8],fin:[-5.9,1.05,.72,1.5],plane:[-4.9,.8,2.3],skid:[3.7,.92],name:'KIIL',plate:[-3.4,.68,.3,1.2,.3]
  },
  kotkas:{
    body:[[-3,.6,.4,.42,.42],[-2.1,.28,.98,.9,.92,.5],[-.6,.12,1.16,1.12,1.04,.6],[1.4,.1,1.16,1.08,1.02,.6],[2.4,-.08,1,.84,.84,.45],[3.2,-.34,.62,.46,.54,.3],[3.7,-.52,.2,.14,.18]],
    boom:[[-6.9,1.15,.12,.16,.14],[-2.7,.72,.36,.36,.36]],
    windows:[[1.75,3.06,40*D,140*D],[1.72,2.7,-2*D,34*D],[-1.75,-1.05,6*D,44*D],[-.85,-.15,6*D,44*D],[.05,.75,6*D,44*D],[.95,1.55,6*D,44*D]],
    hump:[[-2.8,1.14,.34,.16,.4],[-1.7,1.3,.66,.36,.5,.5],[.5,1.3,.62,.38,.5,.5],[1.35,1.14,.3,.16,.3]],
    mast:1.86,rotor:5.6,blades:4,tail:[-6.85,1.95,.22,.85],fin:[-6.75,1.2,.95,2.1],plane:[-6.6,2.55,2.7],wheels:true,name:'KOTKAS',plate:[-4,.84,.36,1.7,.32]
  }
}
// One of them standing at the root's own place, its nose along local -Z. {frame, rotor, tail} as airframe.js gives them.
export function heliModel(root,type,color){
  const q=helis[type],pale=(color>>16&255)*.3+(color>>8&255)*.59+(color&255)*.11>120,trim=type==='kotkas'?0xc9a24b:pale?0x1d2b44:white
  const frame=group(root,0,1.43,0,Math.PI/2),low=-1.36
  const hold=(name,make)=>once(type+name,make)
  // Under a bubble the skin ends behind the seats and goes on as a tub up to the glass, and as the nose.
  const cut=q.bubble?.[0],end=cut??q.body.at(-3)[0]
  piece(frame,hold('body',()=>skin(cut==null?q.body:[...q.body.filter(r=>r[0]<cut),ringAt(q.body,cut)])),color)
  piece(frame,hold('boom',()=>skin(q.boom,8)),type==='saask'?dark:color)
  if(q.hump)piece(frame,hold('hump',()=>skin(q.hump,10)),type==='kotkas'?color:trim)
  for(const [i,[x0,x1,a0,a1]] of q.windows.entries()){
    if(a1>90*D)piece(frame,hold('w'+i,()=>pane(q.body,x0,x1,a0,a1)),glass)
    else for(const [k,g] of hold('w'+i,()=>both(q.body,x0,x1,a0,a1)).entries())piece(frame,g,glass).name='aken'+k
  }
  // The stripe along both sides and the belly.
  for(const g of hold('stripe',()=>both(q.body,q.body[1][0],end,-16*D,-7*D,.02)))piece(frame,g,trim)
  piece(frame,hold('belly',()=>pane(q.body,q.body[1][0],q.body.at(-2)[0],-140*D,-40*D,.012)),type==='kotkas'?0x3a3f47:dark)
  // The fin, leaning back, the tail plane and the guard under it.
  const [fx,fy,fw,fh]=q.fin
  box(frame,color,fx-.18,fy+fh*.32,0,fw,fh,.1).rotation.z=.3
  box(frame,trim,fx-.18-fh*.18,fy+fh*.72,0,fw*.92,fh*.2,.115).rotation.z=.3
  if(q.plane){box(frame,color,q.plane[0],q.plane[1],0,.62,.07,q.plane[2]);for(const s of [-1,1])box(frame,trim,q.plane[0]-.06,q.plane[1]+.02,s*q.plane[2]/2,.8,.42,.06)}
  else box(frame,color,-3.6,.45,0,.42,.05,1.3)
  cyl(frame,steel,fx+.3,fy-.42,0,.05,1,.05).rotation.z=1.2
  // The mast, the exhausts, the lamps.
  cyl(frame,dark,0,(q.mast+.7)/2,0,.24,q.mast-.7,.24);cyl(frame,steel,0,q.mast-.1,0,.5,.1,.5)
  for(const s of [-1,1]){
    if(q.hump){const h=q.hump[1];cyl(frame,black,h[0]-.35,h[1]+.1,s*h[2]*.8,.26,.7,.26).rotation.z=1.45}
    orb(frame,s<0?0xf64b34:0x28ca9c,-.1,-.2,s*(q.body[3][2]+.03),.12,.1,.1)
  }
  if(!q.hump){box(frame,steel,-.55,.55,0,.9,.5,.8);cyl(frame,black,-1.05,.35,.34,.14,.7,.14).rotation.z=1.3}
  orb(frame,0xfff4d6,q.body.at(-2)[0]-.05,q.body.at(-2)[1]-q.body.at(-2)[4]*.8,0,.3,.22,.34)
  orb(frame,0xf64b34,q.tail[0]-.1,q.fin[1]+q.fin[3]*.86,0,.14,.14,.14)
  if(q.wheels){
    for(const s of [-1,1]){
      piece(frame,hold('pod'+s,()=>{const g=skin([[-1.75,-.92,.12,.12,.12],[-1.3,-.9,.3,.24,.26],[-.4,-.9,.3,.24,.26],[.2,-.92,.1,.1,.1]],8);g.translate(0,0,s*1.12);return g}),color)
      cyl(frame,steel,-.9,-1.12,s*1.16,.1,.4,.1);cyl(frame,black,-.9,low+.17,s*1.18,.46,.2,.46).rotation.x=1.57;cyl(frame,steel,-.9,low+.17,s*1.29,.22,.03,.22).rotation.x=1.57
    }
    cyl(frame,steel,2.25,-1.05,0,.1,.5,.1);for(const s of [-1,1])cyl(frame,black,2.25,low+.15,s*.14,.4,.14,.4).rotation.x=1.57
  }else{
    const [len,out]=q.skid
    for(const s of [-1,1]){
      cyl(frame,dark,.05,low,s*out,.1,len,.1).rotation.z=1.57
      cyl(frame,dark,len/2+.16,low+.12,s*out,.1,.46,.1).rotation.z=1.0
      for(const x of [-len*.24,len*.24]){const leg=cyl(frame,dark,x,-.98,s*(out-.16),.09,.9,.09);leg.rotation.x=s*-.42}
      box(frame,steel,.1,low+.06,s*out,.7,.03,.2)
    }
  }
  if(q.bubble){
    const [x0,x1,a0]=q.bubble
    piece(frame,hold('nose',()=>skin([ringAt(q.body,x1-.12),q.body.at(-1)])),color)
    for(const g of hold('tub',()=>both(q.body,x0,x1-.1,-42*D,a0,.03)))piece(frame,g,color)
    // The floor, two seats, the panel and the sticks.
    box(frame,dark,(x0+x1)/2,-.52,0,x1-x0-.1,.06,.94)
    for(const s of [-1,1]){box(frame,black,.42,-.36,s*.3,.46,.2,.46);box(frame,black,.2,.02,s*.3,.14,.72,.44);box(frame,steel,.86,-.3,s*.3,.05,.42,.05)}
    box(frame,black,1.28,-.24,0,.2,.42,.5)
  }
  bake(frame,'oma kopter '+type+color)
  if(q.bubble){
    const m=new T.Mesh(hold('bubble',()=>{const [a,b,c,d]=q.bubble;return pane(q.body,a,b,c,d,.05)}),canopy);m.userData.tileGeometry=true;m.renderOrder=1;frame.add(m)
  }
  const [px,py,pz,pw,ph]=q.plate,hex=c=>'#'+c.toString(16).padStart(6,'0'),back=type==='saask'?dark:color
  for(const s of [-1,1]){const l=sign(frame,q.name,px,py,s*(pz+.02),pw,ph,hex(back),hex(type==='saask'?0xf5f5f7:trim));l.rotation.y=s>0?0:Math.PI}
  const rotor=group(frame,0,q.mast,0),tail=group(frame,q.tail[0],q.tail[1],q.tail[2])
  for(let i=0;i<q.blades;i++){
    const blade=group(rotor,0,0,0,i*2*Math.PI/q.blades),r=q.rotor
    box(blade,ink,r/2,.02,0,r-.3,.055,.26);box(blade,trim,r-.3,.02,0,.34,.06,.265);box(blade,steel,.32,0,0,.6,.09,.13)
  }
  cyl(rotor,steel,0,.05,0,.34,.18,.34)
  for(let i=0;i<(q.blades>3?4:2);i++){const b=group(tail,0,0,0);b.rotation.z=i*Math.PI/(q.blades>3?4:2);box(b,ink,0,0,0,q.tail[3]*2,.14,.04);for(const d of [-1,1])box(b,trim,d*(q.tail[3]-.07),0,0,.14,.145,.045)}
  cyl(tail,steel,0,0,0,.2,.16,.2).rotation.x=1.57
  bake(rotor,'oma tiivik '+type+trim);bake(tail,'oma sabatiivik '+type+trim)
  return Object.assign(root,{frame,rotor,tail,name:'Kopter '+q.name})
}

// ---- Boats: y = 0 is the sailor's feet at the origin, the water lies .12 under it (boat-rules.js ride, surface); the bow is at -Z.
// A hull from rings [z, half beam at the keel line's chine, chine height, half beam at the rail, rail height, keel height].
function hullSkin(rings,inner){
  const out=[],ring=([z,cb,cy,rb,ry,ky])=>inner?[[-rb,ry,z],[-cb,cy,z],[cb,cy,z],[rb,ry,z]]:[[rb,ry,z],[cb,cy,z],[0,ky,z],[-cb,cy,z],[-rb,ry,z]]
  for(let i=1;i<rings.length;i++){const a=ring(rings[i-1]),b=ring(rings[i]);for(let k=1;k<a.length;k++)out.push(a[k-1],a[k],b[k],a[k-1],b[k],b[k-1])}
  const s=ring(rings[0]);for(let k=1;k<s.length-1;k++)out.push(s[0],s[k+1],s[k])
  return shape(out)
}
// The rail between the outside and the inside.
function rim(outer,inner){
  const out=[]
  for(let i=1;i<outer.length;i++)for(const s of [1,-1]){
    const p=(r)=>[s*r[3],r[4],r[0]],a=p(outer[i-1]),b=p(outer[i]),c=p(inner[i]),d=p(inner[i-1]),l=[a,b,c,a,c,d]
    out.push(...(s>0?l:l.reverse()))
  }
  return shape(out)
}
function tubeOf(points,r){return new T.TubeGeometry(new T.CatmullRomCurve3(points.map(q=>new T.Vector3(...q))),28,r,9,false).toNonIndexed()}
const nool=[[3.7,1.02,-.16,1.16,.5,-.5],[2.4,1.06,-.16,1.2,.52,-.54],[0,1.04,-.14,1.2,.58,-.56],[-1.6,.86,-.08,1.08,.66,-.5],[-2.8,.5,.06,.74,.74,-.3],[-3.45,.18,.28,.36,.8,.05],[-3.72,.02,.62,.08,.84,.5]]
const well=[[3.4,.92,.02,1,.5],[2.4,.94,.02,1.04,.52],[0,.92,.02,1.04,.58],[-1.1,.8,.02,.98,.63]]
function wheelAndPanel(g,z,y,wide){box(g,dark,0,y,z,wide,.5,.4);box(g,black,0,y+.27,z+.06,wide*.86,.06,.3);cyl(g,black,0,y+.2,z+.3,.4,.05,.4).rotation.x=1.15;cyl(g,steel,0,y+.2,z+.24,.08,.16,.08).rotation.x=1.15}
function outboard(g,x,z,c,s=1){
  box(g,c,x,.62*s,z,.46*s,.6*s,.56*s);box(g,dark,x,.3*s,z,.4*s,.1,.5*s);box(g,steel,x,-.02,z+.02,.2,.62,.28);box(g,dark,x,-.36,z+.06,.12,.3,.36)
}
export function boatHull(o,type,color=type==='rib'?0xf2a900:0xf5f5f7){
  const hold=(name,make)=>once(type+name,make)
  if(type==='rib'){
    const L=2.3,run=[[.82,.2,2.25],[.86,.2,1],[.86,.2,-.6],[.72,.24,-1.45],[.4,.34,-2],[0,.42,-2.14]]
    piece(o,hold('hull',()=>hullSkin([[2.05,.62,-.2,.78,.12,-.36],[0,.62,-.2,.8,.12,-.4],[-1.3,.42,-.1,.6,.18,-.3],[-2,.06,.12,.14,.3,.04]])),0x3a3f47)
    box(o,0x8a8d91,0,-.03,.25,1.4,.05,3.5);box(o,0x8a8d91,0,.05,-1.55,.7,.05,.7)
    for(const s of [1,-1]){
      piece(o,hold('tube'+s,()=>tubeOf(run.map(([x,y,z])=>[x*s,y,z]),.215)),color)
      piece(o,hold('line'+s,()=>tubeOf(run.map(([x,y,z])=>[x*s*1.2,y+.02,z-(z<-1.3?.17:0)]),.05)),dark)
      orb(o,color,s*.82,.2,2.3,.43,.43,.5);cyl(o,dark,s*.82,.2,1.75,.45,.1,.45).rotation.x=1.57;cyl(o,dark,s*.86,.2,.2,.45,.1,.45).rotation.x=1.57
      for(const z of [-.5,.7])box(o,black,s*.86,.425,z,.07,.035,.42)
    }
    wheelAndPanel(o,-.62,.55,.62);box(o,dark,0,.18,-.62,.5,.5,.34);box(o,0x9fc4d6,0,1.0,-.78,.6,.32,.03).rotation.x=-.35
    box(o,black,0,.3,.95,.62,.5,.7);box(o,0x3a3f47,0,.72,1.24,.6,.42,.1)
    for(const s of [-1,1])cyl(o,steel,s*.42,.95,1.8,.05,1.5,.05)
    cyl(o,steel,0,1.7,1.8,.05,.89,.05).rotation.z=1.57;orb(o,white,0,1.78,1.8,.12,.12,.12)
    outboard(o,0,2.32,0x1c2430,.95)
    bake(o,'oma paat '+type+color)
    for(const s of [-1,1]){const l=sign(o,'HÜLJES',s*1.085,.21,.75,.95,.2,'#'+color.toString(16).padStart(6,'0'),color===0xf2a900?'#172233':'#ffffff');l.rotation.y=s*Math.PI/2}
    return o
  }
  const trim=color===0xf5f5f7?0x0f3d73:white
  piece(o,hold('hull',()=>hullSkin(nool)),color)
  piece(o,hold('under',()=>hullSkin(nool.map(([z,cb,cy,,,ky])=>[z,cb,cy-.02,cb+.03,cy+.1,ky-.01]))),0x16202e)
  piece(o,hold('band',()=>{const at=f=>nool.map(([z,cb,cy,rb,ry])=>[cb+(rb-cb)*f+.012,cy+(ry-cy)*f,z]),a=at(.62),b=at(.82),out=[];for(let i=1;i<a.length;i++)for(const s of [1,-1]){const m=([x,y,z])=>[x*s,y,z],l=[m(b[i-1]),m(a[i-1]),m(a[i]),m(b[i-1]),m(a[i]),m(b[i])];out.push(...(s>0?l:l.reverse()))}return shape(out)}),trim)
  piece(o,hold('well',()=>hullSkin(well.map(r=>[...r,0]),true)),0xe4dfd3)
  piece(o,hold('rim',()=>rim(nool.slice(0,4).map((r,i)=>[i===0?3.7:well[i][0],0,0,r[3]+(i===3?.03:0),r[4]]),well.map(r=>[r[0],0,0,r[3],r[4]]))),0xf2f3ef)
  // The fore deck over the bow, rising a little to its middle, and the after deck by the engines.
  piece(o,hold('deck',()=>{const d=[[-1.1,1.1,.63],...nool.slice(3).map(r=>[r[0],r[3],r[4]])],out=[];for(let i=1;i<d.length;i++)for(const s of [1,-1]){const [z,w,y]=d[i-1],[u,v,t]=d[i],l=[[0,y+.12*w,z],[s*w,y,z],[s*v,t,u],[0,y+.12*w,z],[s*v,t,u],[0,t+.12*v,u]];out.push(...(s>0?l:l.reverse()))}out.push([-1.1,.63,-1.1],[1.1,.63,-1.1],[0,.76,-1.1]);out.push([-.98,.02,-1.1],[.98,.63,-1.1],[-.98,.63,-1.1],[-.98,.02,-1.1],[.98,.02,-1.1],[.98,.63,-1.1]);return shape(out)}),0xf2f3ef)
  box(o,0xf2f3ef,0,.44,3.1,2.06,.1,.72);box(o,0xc89b62,0,.035,1.1,1.8,.03,3.9)
  for(const x of [-.6,-.2,.2,.6])box(o,0x8a5a3a,x,.053,1.1,.025,.01,3.8)
  // The windscreen: three slanted panes in a frame.
  piece(o,hold('screen',()=>shape([[-.66,.72,-1.35],[.66,.72,-1.35],[.56,1.28,-.92],[-.66,.72,-1.35],[.56,1.28,-.92],[-.56,1.28,-.92],...[1,-1].flatMap(s=>{const l=[[s*.66,.72,-1.35],[s*1.02,.64,-.35],[s*.92,1.04,-.3],[s*.66,.72,-1.35],[s*.92,1.04,-.3],[s*.56,1.28,-.92]];return s>0?l:l.reverse()})])),glass)
  box(o,steel,0,1.29,-.91,1.16,.04,.05)
  for(const s of [-1,1]){
    box(o,trim,s*.52,.32,.85,.62,.56,.62);box(o,white,s*.52,.78,1.14,.62,.5,.14);box(o,trim,s*.52,.8,1.06,.4,.36,.05)
    box(o,steel,s*1.12,.67,1.6,.04,.04,2);box(o,steel,s*.42,.92,-2.35,.035,.035,1.5).rotation.y=s*.28
    for(const z of [-1.75,-2.9])cyl(o,steel,s*(z<-2?.24:.6),.84,z,.03,.24,.03)
    orb(o,s<0?0xf64b34:0x28ca9c,s*.24,.82,-3.2,.1,.08,.16);orb(o,dark,s*1.24,.3,2.9,.16,.44,.16);orb(o,dark,s*1.25,.34,.6,.16,.44,.16)
    outboard(o,s*.4,3.92,trim===white?0xf2f3ef:0x15171b,1.02)
  }
  box(o,trim,0,.32,2.4,1.86,.52,.5);box(o,white,0,.74,2.62,1.86,.36,.12)
  wheelAndPanel(o,-.72,.72,.7)
  // The low mast over the seats with its lamp.
  for(const s of [-1,1])cyl(o,steel,s*1.03,1.08,2.05,.06,1.15,.06).rotation.x=-.25
  cyl(o,steel,0,1.64,1.9,.06,2.06,.06).rotation.z=1.57;orb(o,orange,0,1.74,1.9,.14,.14,.14)
  bake(o,'oma paat '+type+color)
  for(const s of [-1,1]){const l=sign(o,'NOOL',s*1.2,.18,1.5,1.3,.3,'#'+color.toString(16).padStart(6,'0'),color===0xf5f5f7?'#0f3d73':'#ffffff');l.rotation.set(0,s*Math.PI/2,0);l.rotation.order='YXZ';l.rotation.x=.2}
  return o
}
