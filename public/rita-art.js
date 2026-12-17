// B1402: Meie Toidukaubad (Rita pood) in Varbola after Karl's photos: a one-storey house in dark brown-olive
// horizontal boards on a concrete plinth, a steep grey corrugated roof, the lower annex with the black door and
// steps, the white banner with pink "meie toidukaubad" and flowers on the road gable under a small green RITA
// sign, white windows (one blue), an AC unit, a few broadleaf trees. Inside: yellowish tiles, a plank ceiling on
// beams with tube lights, shelves with yellow price tags, the counter with till and scales, a yellow ice-cream
// chest, drinks fridges under red and blue panels (made-up names), crates, water, a bin of woolly socks, a cart.
// Boards, tin, tiles and planks are canvas textures; boxes are batched, so the house is a handful of draws.
import {T,group,box,cyl,orb,sign,ink,batch,figure} from './art.js'
import {grove} from './grove.js'
import {post} from './props-rules.js'
import {outline,frame,world,main,annex,door,front} from './rita-rules.js'

let cache=null
export function paint(w,h,draw,repeat=true){
  const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h)
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4
  if(repeat)t.wrapS=t.wrapT=T.RepeatWrapping
  return t
}
// One canvas per look, made once and kept: uv in metres, so a 1 m texture repeats along any wall.
function looks(){
  if(cache)return cache
  const boards=paint(64,64,(c,w,h)=>{
    // Five 20 cm boards a metre, each lapping over the one below with a dark shadow line.
    for(let i=0;i<5;i++){const y=i*h/5;c.fillStyle=['#7d6c47','#776642','#82704a','#74633f','#7b6a45'][i];c.fillRect(0,y,w,h/5)
      c.fillStyle='#4c4129';c.fillRect(0,y+h/5-3,w,3);c.fillStyle='#958459';c.fillRect(0,y,w,1)}
  })
  const tin=paint(64,64,(c,w,h)=>{
    c.fillStyle='#a9afb5';c.fillRect(0,0,w,h)
    for(let x=0;x<w;x+=8){c.fillStyle='#8f959c';c.fillRect(x,0,2,h);c.fillStyle='#c5cace';c.fillRect(x+4,0,2,h)}
  })
  const tiles=paint(128,128,(c,w,h)=>{
    // 30 cm tiles in pale beige and a deeper yellow, in rows as in the photo, grey grout.
    c.fillStyle='#9a9384';c.fillRect(0,0,w,h)
    for(let j=0;j<4;j++)for(let i=0;i<4;i++){c.fillStyle=j===2?'#d9b45e':(i+j)%3?'#d6cbb1':'#cfc2a4';c.fillRect(i*32+1,j*32+1,30,30)}
  })
  const planks=paint(64,64,(c,w,h)=>{
    for(let i=0;i<6;i++){c.fillStyle=i%2?'#b07a45':'#a66f3c';c.fillRect(0,i*h/6,w,h/6);c.fillStyle='#6e4626';c.fillRect(0,i*h/6,w,1)}
  })
  const mat=(map,o={})=>new T.MeshStandardMaterial({map,roughness:.9,side:T.DoubleSide,...o})
  cache={boards:mat(boards),tin:mat(tin,{roughness:.6,metalness:.3}),tiles:mat(tiles,{side:T.FrontSide,roughness:.7}),planks:mat(planks),
    banner:new T.MeshStandardMaterial({map:banner(),roughness:.9}),rita:new T.MeshStandardMaterial({map:ritaSign(),roughness:.8}),
    tube:new T.MeshBasicMaterial({color:0xfdfcf4})}
  return cache
}
function flower(c,x,y,r,col){
  c.fillStyle=col;for(let i=0;i<5;i++){const a=i*1.2566;c.beginPath();c.arc(x+Math.cos(a)*r*.55,y+Math.sin(a)*r*.55,r*.48,0,7);c.fill()}
  c.fillStyle='#f6d36b';c.beginPath();c.arc(x,y,r*.28,0,7);c.fill()
}
// The big white banner: pink "meie" over "toidukaubad", pink and peach flowers scattered round it.
function banner(){
  return paint(512,320,(c,w,h)=>{
    c.fillStyle='#fbf8f4';c.fillRect(0,0,w,h)
    const spots=[[40,40,22],[470,36,18],[30,280,26],[480,286,20],[120,250,12],[400,250,14],[250,24,10],[200,296,11],[455,160,13],[56,160,12]]
    spots.forEach(([x,y,r],i)=>flower(c,x,y,r,i%2?'#f3a7b8':'#f6c2a6'))
    c.fillStyle='#d42e6b';c.textAlign='center';c.textBaseline='middle'
    c.font='900 150px Georgia, serif';c.fillText('meie',w/2,h*.4,w*.78)
    c.font='900 64px Georgia, serif';c.fillText('toidukaubad',w/2,h*.78,w*.8)
  },false)
}
function ritaSign(){
  return paint(256,128,(c,w,h)=>{
    c.fillStyle='#f4f6f2';c.fillRect(0,0,w,h);c.strokeStyle='#c9cec7';c.lineWidth=6;c.strokeRect(3,3,w-6,h-6)
    c.textAlign='center';c.textBaseline='middle';c.fillStyle='#1f9a45';c.font='900 84px Arial';c.fillText('RITA',w/2,h*.42,w*.86)
    c.fillStyle='#2b6b3e';c.font='700 24px Arial';c.fillText('P O O D',w/2,h*.84)
  },false)
}
// Quads and triangles in one geometry, uv in metres: s along the wall, y up.
export function sheet(){
  const pos=[],uv=[],idx=[]
  const put=(p,t)=>{pos.push(...p);uv.push(...t)}
  return {
    quad(a,b,c,d,ta,tb,tc,td){const n=pos.length/3;put(a,ta);put(b,tb);put(c,tc);put(d,td);idx.push(n,n+1,n+2,n,n+2,n+3)},
    tri(a,b,c,ta,tb,tc){const n=pos.length/3;put(a,ta);put(b,tb);put(c,tc);idx.push(n,n+1,n+2)},
    mesh(material){
      const g=new T.BufferGeometry()
      g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
      g.setIndex(idx);g.computeVertexNormals()
      const m=new T.Mesh(g,material);m.userData.tileGeometry=true;m.castShadow=m.receiveShadow=true;return m
    }
  }
}
// A wall from (u0,v0) to (u1,v1), floor y0 to eaves y1, with an optional gable peak in its middle.
export function wall(s,[u0,v0],[u1,v1],y0,y1,peak=0){
  const l=Math.hypot(u1-u0,v1-v0)
  s.quad([u0,y0,v0],[u1,y0,v1],[u1,y1,v1],[u0,y1,v0],[0,y0],[l,y0],[l,y1],[0,y1])
  if(peak)s.tri([u0,y1,v0],[u1,y1,v1],[(u0+u1)/2,y1+peak,(v0+v1)/2],[0,y1],[l,y1],[l/2,y1+peak])
}
// A pitched roof: two slopes from the eaves (with overhang o) up to a ridge along u (along='u') or v.
function roof(s,g,{u0,u1,v0,v1},y,rise,along,o,ends=[o,o]){
  const span=along==='u'?v1-v0:u1-u0,half=span/2,k=rise/half,drop=o*k,slope=Math.hypot(half+o,rise+drop)
  const [a0,a1]=along==='u'?[u0-ends[0],u1+ends[1]]:[v0-ends[0],v1+ends[1]],l=a1-a0
  for(const d of [-1,1]){
    const c=along==='u'?(v0+v1)/2:(u0+u1)/2,e=c+d*(half+o)
    const P=(a,b,h)=>along==='u'?[a,h,b]:[b,h,a]
    s.quad(P(a0,e,y-drop),P(a1,e,y-drop),P(a1,c,y+rise),P(a0,c,y+rise),[0,0],[l,0],[l,slope],[0,slope])
  }
  const c=along==='u'?(v0+v1)/2:(u0+u1)/2
  along==='u'?box(g,0x8f959c,(a0+a1)/2,y+rise+.04,c,l,.12,.3):box(g,0x8f959c,c,y+rise+.04,(a0+a1)/2,.3,.12,l)
}
// A window on the wall at u (facing ±u) or v (facing ±v): white frame, glass, a sill, a mullion.
function windowOn(g,axis,at,n,s,y,w,h,glass=0x2c3a44){
  const P=(off,ww,hh,dd,c,yy=y)=>axis==='u'?box(g,c,at+n*off,yy,s,dd,hh,ww):box(g,c,s,yy,at+n*off,ww,hh,dd)
  P(.03,w+.16,h+.16,.06,0x5a4b30);P(.06,w,h,.06,0xf4f4f0);P(.08,w-.14,h-.14,.04,glass)
  P(.09,.06,h-.14,.04,0xf4f4f0);P(.1,w+.12,.06,.16,0xe9e9e4,y-h/2-.06)
}
// Built by the tile that holds the shop's front. Returns the front for the door prompt (shops.js).
export function ritaHouse(t,solid){
  const m=looks(),grounds=outline.map(([x,z])=>t.height(x,z)),yb=Math.min(...grounds),f=Math.max(...grounds)-yb+.45
  const g=group(t.g,frame.x,yb,frame.z,frame.a);g.name='Meie Toidukaubad'
  const s=sheet(),r=sheet(),M=main,A=annex,E=f+M.eaves,Ea=f+A.eaves
  // Concrete plinth under both parts, down into the ground.
  box(g,0x9d9a92,(M.u0+M.u1)/2,(f-.6)/2,(M.v0+M.v1)/2,M.u1-M.u0+.1,f+.6,M.v1-M.v0+.1)
  box(g,0x9d9a92,(A.u0+A.u1)/2,(f-.6)/2,(A.v0+A.v1)/2,A.u1-A.u0+.1,f+.6,A.v1-A.v0+.1)
  // Board walls: the two 14 m gables with their tall peaks, the long sides, the annex and its gable.
  wall(s,[M.u1,M.v0],[M.u1,M.v1],f,E,M.rise);wall(s,[M.u0,M.v1],[M.u0,M.v0],f,E,M.rise)
  wall(s,[M.u0,M.v0],[M.u1,M.v0],f,E)
  wall(s,[M.u1,M.v1],[A.u1,M.v1],f,E);wall(s,[A.u0,M.v1],[M.u0,M.v1],f,E)
  wall(s,[A.u1,A.v0],[A.u1,A.v1],f,Ea);wall(s,[A.u0,A.v1],[A.u0,A.v0],f,Ea);wall(s,[A.u1,A.v1],[A.u0,A.v1],f,Ea,A.rise)
  g.add(s.mesh(m.boards))
  // Grey tin: the main roof's ridge runs across, the annex roof runs into its slope.
  roof(r,g,M,E,M.rise,'u',.45);roof(r,g,{...A,v0:12},Ea,A.rise,'v',.35,[0,.35])
  g.add(r.mesh(m.tin))
  // Dark corner boards and the trim under the eaves.
  for(const [u,v,h] of [[M.u0,M.v0,M.eaves],[M.u1,M.v0,M.eaves],[M.u0,M.v1,M.eaves],[M.u1,M.v1,M.eaves],[A.u0,A.v1,A.eaves],[A.u1,A.v1,A.eaves]])
    box(g,0x5c4c2f,u,f+h/2,v,.16,h,.16)
  // The road gable (+u): banner, RITA sign, blue window, white window, AC unit with its pipes.
  const G=M.u1
  // The banner's top follows under the roof edge, its corner where the slope comes down to it.
  const ban=new T.Mesh(new T.PlaneGeometry(4.6,2.9),m.banner);ban.userData.tileGeometry=true;ban.position.set(G+.08,E+1.2,8.6);ban.rotation.y=Math.PI/2;g.add(ban)
  box(g,0xdedbd2,G+.05,E+1.2,8.6,.04,3,4.7)
  const rs=new T.Mesh(new T.PlaneGeometry(1.2,.62),m.rita);rs.userData.tileGeometry=true;rs.position.set(G+.08,E+3.2,9);rs.rotation.y=Math.PI/2;g.add(rs)
  windowOn(g,'u',G,1,8.3,f+1.45,.95,1.45,0x2d5fb8)
  windowOn(g,'u',G,1,2.4,f+1.45,.85,1.35)
  box(g,0xf2f2ee,G+.2,f+2.05,6.6,.32,.62,.88);cyl(g,0x9aa0a4,G+.37,f+2.05,6.75,.42,.02,.42).rotation.z=Math.PI/2
  box(g,0xf2f2ee,G+.07,(f+2.36+E+1.2)/2,6.1,.08,E+1.2-f-2.36,.08)
  // The back gable and the long sides: a few white windows.
  for(const v of [4,10])windowOn(g,'u',M.u0,-1,v,f+1.45,.9,1.4)
  for(const u of [2.2,5,7.9])windowOn(g,'v',M.v0,-1,u,f+1.45,.9,1.4)
  for(const u of [8.2,9.3])windowOn(g,'v',M.v1,1,u,f+1.45,.55,1.4)
  windowOn(g,'u',A.u1,1,17.4,f+1.4,.8,1.2)
  // The entrance: black door in the annex gable, two concrete steps out from it.
  box(g,0x1c1c1e,door.u,f+door.h/2,A.v1+.04,door.w,door.h,.08);box(g,0xb8b8b4,door.u+.36,f+1.02,A.v1+.11,.05,.18,.05)
  box(g,0x5c4c2f,door.u,f+door.h+.06,A.v1+.06,door.w+.2,.1,.12)
  for(const [k,h] of [[0,f],[1,f*.5]])box(g,0xa9a69e,door.u,h/2-.15,A.v1+.225+k*.45,1.8,h+.3,.45)
  // Trees round the lot, bare-ish broadleaves and a birch, clear of the house and the road.
  const trees=[[-6,3],[-7.5,13],[3,-7],[-4,24],[-3,-9]].map(([u,v])=>{const q=world(u,v);return [q.x,q.z,u===-7.5?'birch':'broadleaf']})
  grove(t.g,trees,(x,z)=>t.height(x,z),(x,z,top)=>t.props?.push(post(x,z,.3,top)))
  // Walls the player bumps into: main house, annex, steps.
  const ring=(u0,v0,u1,v1)=>[[u0,v0],[u1,v0],[u1,v1],[u0,v1]].map(([u,v])=>{const q=world(u,v);return [q.x,q.z]})
  const lineSolid=(line,h)=>({line,h,minX:Math.min(...line.map(q=>q[0])),maxX:Math.max(...line.map(q=>q[0])),minZ:Math.min(...line.map(q=>q[1])),maxZ:Math.max(...line.map(q=>q[1]))})
  t.solids.push(lineSolid(ring(M.u0,M.v0,M.u1,M.v1),yb+E+M.rise),lineSolid(ring(A.u0,A.v0,A.u1,A.v1),yb+Ea+A.rise))
  for(const [k,h] of [[0,f],[1,f*.5]]){const st=world(door.u,A.v1+.225+k*.45);t.solids.push(solid(st.x,st.z,1.8,.45,yb+h,frame.a))}
  return {x:front.x,y:t.height(front.x,front.z),z:front.z,a:front.a,building:true}
}

// Shelf goods in packet colours, and a yellow price tag under each on the shelf edge.
const goods=[0xd8312a,0xf2c230,0x2f7fd6,0xf4efe4,0x3f9a4a,0xe86f2a,0x7b4aa0,0xf7f7f2]
function shelfUnit(g,x,z,a,seed,two=false){
  const r=group(g,x,0,z,a),wood=0xeeeeea
  box(r,wood,0,.95,two?0:-.27,1.8,1.9,two?.06:.04)
  for(const d of [-.9,.9])box(r,wood,d,.95,0,.05,1.9,two?.9:.6)
  for(const y of [.12,.56,1,1.44,1.86])box(r,wood,0,y,0,1.8,.04,two?.9:.58)
  for(const side of two?[-1,1]:[1])for(let j=0;j<4;j++)for(let i=0;i<5;i++){
    const u=-.68+i*.34,y=.14+j*.44,h=.2+.06*((i+j+seed)%3),c=goods[(i*3+j+seed)%goods.length]
    box(r,c,u,y+h/2,side*.16,.28,h,.26)
    box(r,0xffd21f,u,y-.02,side*(two?.45:.3),.12,.06,.01)
  }
}
// The shop's room, 11 m square like the others (shops.js): counter at -z, the street door at +z.
export function ritaRoom(w,s,solid){
  const g=w.root,m=looks(),wallC=0xe9ebe6
  box(g,0xcfc6ae,0,-.12,0,11,.24,11)
  const floor=new T.Mesh(new T.PlaneGeometry(11,11),m.tiles);floor.rotation.x=-Math.PI/2;floor.position.y=.005
  const fuv=floor.geometry.attributes.uv;for(let i=0;i<fuv.count;i++)fuv.setXY(i,fuv.getX(i)*11/1.28,fuv.getY(i)*11/1.28)
  floor.userData.tileGeometry=true;floor.receiveShadow=true;g.add(floor)
  for(const d of [-1,1]){w.wall(5.3*d,0,.4,11,4,wallC);w.wall(0,5.3*d,11,.4,4,wallC)}
  // Plank ceiling on brown beams, white tube lights between them.
  const ceil=new T.Mesh(new T.PlaneGeometry(11,11),m.planks);ceil.rotation.x=Math.PI/2;ceil.position.y=3.3
  const cuv=ceil.geometry.attributes.uv;for(let i=0;i<cuv.count;i++)cuv.setXY(i,cuv.getX(i)*11,cuv.getY(i)*11/1.2)
  ceil.userData.tileGeometry=true;g.add(ceil)
  for(let z=-4.6;z<5;z+=1.5)box(g,0x7a4f2c,0,3.2,z,10.6,.2,.16)
  const tubes=new T.InstancedMesh(new T.BoxGeometry(.14,.06,1.2),m.tube,8);tubes.userData.tileGeometry=true
  let n=0;const o=new T.Object3D()
  for(const x of [-2.6,2.6])for(const z of [-3.85,-.85,2.15,3.65]){o.position.set(x,3.13,z);o.updateMatrix();tubes.setMatrixAt(n++,o.matrix)}
  g.add(tubes)
  // Street door under its sign.
  sign(g,'TÄNAVALE · X',0,2.6,5.05,2.6,.46,'#1f9a45').rotation.y=Math.PI
  box(g,0x1c1c1e,0,1.1,5.08,1.2,2.2,.06);box(g,0xb8b8b4,.45,1.05,5.02,.06,.22,.05)
  // Counter with the till and its screen, scales, and the clerk behind it.
  w.wall(0,-3.6,4.4,1,1.05,0xe7e4dc)
  box(g,0x9b8f7a,0,1.09,-3.6,4.5,.08,1.06)
  box(g,0x2a2d33,1.3,1.25,-3.7,.5,.2,.4);box(g,0x2a2d33,1.3,1.55,-3.85,.42,.34,.06);box(g,0x7fd8e8,1.3,1.55,-3.81,.36,.28,.01)
  box(g,0xe8e8e8,-.8,1.17,-3.55,.42,.08,.36);box(g,0xd6d6d6,-.8,1.45,-3.75,.3,.5,.06);box(g,0x88e07a,-.8,1.6,-3.71,.2,.1,.01)
  for(let i=0;i<6;i++)box(g,goods[i],-1.7+i*.12,1.2,-3.35,.08,.12,.08)
  const clerk=figure(g,2,{model:1,hair:3,skin:1});clerk.position.set(.2,0,-4.45);clerk.rotation.y=Math.PI
  sign(g,s.name.toUpperCase(),0,2.7,-5.08,4.6,.6,'#ffffff','#d42e6b')
  // Behind the counter, a wall shelf; along the left wall and down the aisle, shelf rows with yellow tags.
  for(const x of [-3.8,-1.9])shelfUnit(g,x,-4.75,0,3)
  for(const z of [-1.2,.7,2.6]){shelfUnit(g,-4.75,z,Math.PI/2,z*3|0);w.solids.push(solid(-4.75,z,.6,1.85,1.9))}
  for(const z of [.1,2]){shelfUnit(g,-2.3,z,Math.PI/2,(z*5|0)+1,true);w.solids.push(solid(-2.3,z,.9,1.85,1.9))}
  // Drinks fridges in the back right corner under a red and a blue header panel; made-up names only.
  for(const [x,c,label] of [[2.95,'#c8202a','VÄRSKE VAHT'],[4.4,'#1f4fb3','SINILIIV']]){
    // An open case with two glass doors in dark frames, so the bottles on its shelves show.
    const dark=0x2a2d33;w.solids.push(solid(x,-4.75,1.4,.7,2.2))
    box(g,dark,x,1.1,-5.07,1.4,2.2,.06);box(g,0xf3f6f7,x,1.1,-5.03,1.3,2,.02);box(g,dark,x,2.15,-4.75,1.4,.1,.7);box(g,dark,x,.12,-4.75,1.4,.24,.7)
    for(const d of [-.68,0,.68])box(g,dark,x+d,1.1,d?-4.75:-4.42,.05,2.2,d?.7:.04)
    for(let y=.62;y<2;y+=.4){box(g,0xc9ced2,x,y-.02,-4.75,1.3,.02,.6)
      for(let i=0;i<6;i++)for(const z of [-4.85,-4.6])cyl(g,[0xc8202a,0x3f9a4a,0x6a3a1a,0xf2c230,0x2f7fd6,0xe8e8e8][(i+Math.round(y*5))%6],x-.52+i*.21,y+.13,z,.07,.26,.07)}
    sign(g,label,x,2.45,-4.38,1.4,.42,c,'#ffffff')
  }
  // Crates of beer: three blue on a green one, and a pair beside; 5 l water bottles on the floor by the wall.
  for(const [x,z,k] of [[3.5,-3.2,4],[4.15,-3.2,2]])for(let i=0;i<k;i++){
    box(g,i===0?0x1f6b3a:0x1f4fd6,x,.16+i*.31,z,.42,.3,.32)
    for(let b=0;b<6;b++)cyl(g,0x3a2414,x-.13+(b%3)*.13,.2+i*.31,z-.07+(b>2?.14:0),.06,.26,.06)
  }
  w.solids.push(solid(3.8,-3.2,1.2,.5,1.3))
  for(let i=0;i<6;i++){const z=-2.2+i*.3;cyl(g,0xdfeaf2,4.85,.2,z,.24,.4,.24);cyl(g,0x2f6fd6,4.85,.43,z,.08,.06,.08)}
  // Yellow ice-cream chest with its glass lid and a made-up sign, the green bird-seed stand beside it.
  w.wall(4.5,.6,.9,1.7,.85,0xf2cf1f);box(g,0xbfe3f0,4.5,.87,.6,.8,.02,1.6)
  for(let i=0;i<8;i++)box(g,goods[i],4.35+(i%2)*.3,.8,-.1+i*.2,.22,.08,.16)
  sign(g,'JÄÄKARU',4.04,.5,.6,.9,.3,'#1f4fb3','#ffffff').rotation.y=-Math.PI/2
  w.wall(4.7,2.2,.5,1.2,1.3,0x2f9a4a);sign(g,'LINNUTOIT',4.44,1.05,2.2,1,.3,'#2f9a4a','#ffffff').rotation.y=-Math.PI/2
  // A wire bin of woolly socks with yellow price cards, and a shopping cart by the door.
  const bin=group(g,2.7,0,3.5,.1),wire=0x9aa0a6
  for(const [x,z,ww,dd] of [[0,-.4,1.2,.03],[0,.4,1.2,.03],[-.6,0,.03,.8],[.6,0,.03,.8]])for(const y of [.25,.55,.85])box(bin,wire,x,y,z,ww,.02,dd)
  for(const x of [-.6,.6])for(const z of [-.4,.4])box(bin,wire,x,.43,z,.03,.86,.03)
  for(let i=0;i<14;i++)orb(bin,[0x2a2a2e,0x6a6d72,0xeae4d8,0xd8402c,0x3a5a8a][i%5],-.45+(i%5)*.22,.72+(i%3)*.05,-.28+Math.floor(i/5)*.26,.3,.14,.18)
  for(const x of [-.25,.25])sign(bin,'€3',x,.98,-.43,.3,.22,'#ffd21f','#202838')
  w.solids.push(solid(2.7,3.5,1.3,.9,.9))
  const cart=group(g,3.2,0,1.6,.5)
  for(const [x,z,ww,dd] of [[0,-.45,.55,.02],[0,.45,.55,.02],[-.28,0,.02,.9],[.28,0,.02,.9]])for(const y of [.55,.75,.95])box(cart,wire,x,y,z,ww,.02,dd)
  box(cart,wire,0,.5,0,.55,.02,.9);box(cart,0xc8202a,0,1.05,.55,.6,.05,.05)
  for(const x of [-.25,.25])for(const z of [-.4,.4]){box(cart,wire,x,.25,z,.03,.45,.03);cyl(cart,ink,x,.05,z,.1,.04,.1).rotation.z=Math.PI/2}
  w.solids.push(solid(3.2,1.6,.7,1,1.1,.5))
  batch(g)
}
