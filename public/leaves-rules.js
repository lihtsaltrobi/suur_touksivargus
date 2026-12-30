// B1267: falling leaves. Pure rules for leaves.js and the tests.
// In the air: in autumn yellow, orange, red and brown leaves come off the street and park trees near the camera and
// swirl down in the wind; in summer now and then a green one; none in winter and spring. More of them and carried
// further when it blows, down faster in rain. They settle on the ground for a while, where a passing car or a running
// player kicks them up again. All of them are one instanced draw, up to `caps` of them by the quality level.
// On the ground: in autumn the litter under the trees, along the pavement's edge and in the gutter, placed from the
// tile's own data (the same for every player), one mesh a tile; darker when the street is wet.
import {autumn as crowns,evergreen,leafColour,browned} from './tree-rules.js'
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v))

// --- the season
// How many come down, as a share of autumn's.
export const seasonShare={autumn:1,summer:.1,spring:0,winter:0}
export const share=season=>seasonShare[season]??0
// Daylight colours (Lambert-lit, the leaf texture's veins on top). Autumn: yellow, gold, orange, red, brown and the odd
// one still yellow-green; summer: green ones and a few gone yellow early.
export const palettes={
  autumn:[0xe8b820,0xf0c83a,0xd9921c,0xd8641a,0xc0461c,0xa8301c,0x8a3a1e,0x7a4a24,0xb7b23a],
  summer:[0x5f9a2e,0x4c8a2a,0x7fae3a,0x6d9e34,0xb0b03c]
}
// Birches turn yellow, the others any of it.
export const birchPalette=[0xe8b820,0xf0c83a,0xd9b42a,0xc79a2a,0xb7b23a]
// On the ground they are older, browner and partly trodden.
export const litterPalettes={
  autumn:[0xd2a536,0xc79a2a,0xb8641e,0x9c3a1e,0x8a4a22,0x7a4a24,0x5e3c22,0xa8822e,0xe0b02c],
  summer:[0x6f8a32,0x8a7a34,0x5c4a2a,0x7a6a30]
}
// B1277: the other species their own crown colours (tree-rules.js autumn): linden yellow, maple orange and red, oak rust.
export const palette=(season,kind)=>!share(season)?[]:season!=='autumn'?palettes[season]||[]:
  kind==='birch'?birchPalette:kind&&kind!=='broadleaf'&&crowns[kind]?crowns[kind]:palettes.autumn
// The leaf shapes on the atlas (leaves.js): 0 a birch's oval, 1 a maple's, 2 an oak's, 3 a linden's heart. All of one
// tree are of one shape: B1277 a maple's, oak's and linden's their own, a rowan's and willow's narrow ones the oval.
export const shapes=4
const shapeKinds={birch:0,rowan:0,willow:0,maple:1,oak:2,linden:3}
export const shapeOf=(kind,x,z)=>shapeKinds[kind]??1+Math.floor(hash(x,z,7)*3)%3
// Conifers (spruce, pine) keep their needles; a bush's leaves stay in it.
export const sheds=kind=>!evergreen(kind)&&kind!=='bush'

// --- in the air
// How windy, 0..1, from the wind's strength (wind-rules.js strength: about .45 calm to 2 in a storm).
export const windy=wind=>clamp((wind-.5)/1.2)
// Leaves a second off one tree.
export const perTree=({season,wind=.45,rain=0})=>share(season)*(.3+1*windy(wind))*(1+.3*clamp(rain))
// The most in the air and on the ground at once by the quality level (0 best .. 4; 2 and up is a low setting).
export const caps=[600,520,360,240,150]
export const cap=level=>caps[clamp(Math.round(level)||0,0,4)]
// How far from the camera trees shed them; none further away.
export const reach=level=>level>=2?36:50
// Fewer as the camera rises over the street, none from 60 m up.
export const high=h=>clamp((60-h)/30)
// Leaves a second around the camera: each tree in reach sheds, but never more than the cap renews in about 12 s.
export const rate=({season,wind,rain,trees=0,level=0,height=0})=>Math.min(perTree({season,wind,rain})*trees,cap(level)/12)*high(height)
// How fast one sinks in m/s: a dry leaf glides, a wet one drops.
export const sink=(rain=0)=>.75+1.6*clamp(rain/.6)
// The share of the wind a leaf moves with across the ground.
export const carry=.85
// Seconds one lies on the ground before it goes (shrinking away over `fade`).
export const rest=10,fade=1.2

// A new leaf in a tree's crown. tree: {x,z,width,top} (top: the crown's top over the ground at y). rand() in 0..1.
export function spawn(rand,tree,{season='autumn',y=0,kind='broadleaf',breeze=[0,0]}={}){
  const r=2.2*(tree.width||1)*Math.sqrt(rand()),a=rand()*6.283,top=tree.top||6
  // B1277: in autumn mostly the colour of the tree's own crown (tree.colour, grove.js), so the leaves match it.
  const colours=palette(season,kind),pick=rand(),c=season==='autumn'&&tree.colour!=null?leafColour(kind,tree.colour,pick,rand()):
    colours[Math.floor(pick*colours.length)]??0x7a4a24
  return {x:tree.x+Math.cos(a)*r,y:y+top*(.5+.4*rand()),z:tree.z+Math.sin(a)*r,
    vx:breeze[0]*carry,vy:0,vz:breeze[1]*carry,
    phase:rand()*6.283,freq:1.3+rand()*1.4,swing:.45+rand()*.4,spin:(rand()-.5)*5,ry:rand()*6.283,rx:0,rz:0,
    size:.2+rand()*.1,cell:shapeOf(kind,tree.x,tree.z),colour:c,bright:.82+rand()*.3,age:0,down:false,left:rest}
}
// One step of a leaf in the air: it relaxes towards the wind plus its own swinging glide and sinks, swinging less and
// sinking faster in rain; in a strong wind the gusts hold it up a little longer. t: its own clock (seconds).
// Exact for any dt (the drag is an exponential).
export function fly(l,dt,t,breeze=[0,0],{rain=0,wind=.45}={}){
  const w=windy(wind),wet=clamp(rain/.6),s=l.swing*(1-.6*wet)*(1+.8*w),q=t*l.freq+l.phase
  const tx=breeze[0]*carry+Math.cos(q)*s,tz=breeze[1]*carry+Math.sin(q*.83)*s
  const ty=-sink(rain)*(1+.35*Math.sin(q*2))+w*.55*(.5+.5*Math.sin(t*.7+l.phase*1.7))
  // Just kicked up, it rides the car's wake a moment before the air takes it again.
  const wake=l.wake>0,k=1-Math.exp(-(wake?1.2:2.2)*dt)
  l.vx+=(tx-l.vx)*k;l.vz+=(tz-l.vz)*k;l.vy+=(ty-l.vy)*(1-Math.exp(-(wake?.9:3)*dt))
  if(wake)l.wake-=dt
  l.x+=l.vx*dt;l.y+=l.vy*dt;l.z+=l.vz*dt
  // It rocks from side to side as it glides, and turns slowly about itself.
  l.rx=.9*Math.sin(q)*(1-.5*wet);l.rz=.5*Math.cos(q*.83);l.ry+=l.spin*dt
  l.age+=dt
}
// On the ground at `ground`: it lies flat there and its time starts to run out.
export function land(l,ground){
  if(l.down||l.y>ground+.02)return false
  l.y=ground+.02;l.vx=l.vy=l.vz=0;l.rx=l.rz=0;l.down=true;l.left=rest
  return true
}
// Seconds left for one on the ground; false once it is gone.
export function lie(l,dt){l.left-=dt;return l.left>0}
// How big it shows: full size, shrinking away in its last `fade` seconds on the ground.
export const shown=l=>l.size*(l.down?clamp(l.left/fade):1)

// --- kicked up
// Who kicks: one going faster than this (m/s), within this radius of a leaf. A car's reach grows with its speed.
export const kickSpeed=3
export const kickReach=({speed=0,foot=false})=>foot?1.3:Math.min(4,2.2+speed*.08)
// A leaf near a passing car or a running player: thrown up and along in the way it goes, the harder the closer and
// faster. src: {x,z,vx,vz,foot}. True when it kicked; leaves.js lets one source kick a leaf once a pass (`again`).
export const again=.6
export function kick(l,src){
  const speed=Math.hypot(src.vx||0,src.vz||0)
  if(speed<kickSpeed)return false
  const reach=kickReach({speed,foot:src.foot}),dx=l.x-src.x,dz=l.z-src.z,d=Math.hypot(dx,dz)
  if(d>reach)return false
  const f=1-d/reach,push=(src.foot?.35:.5)*f,out=(src.foot?.6:1.2)*f/Math.max(d,.3)
  l.vx+=src.vx*push+dx*out;l.vz+=src.vz*push+dz*out
  l.vy=Math.max(l.vy,Math.min(src.foot?1.8:4.5,(src.foot?.6:1.3)+speed*.14)*f)
  if(l.down){l.down=false;l.y+=.05;l.left=rest}
  l.wake=.8
  return true
}
// Leaves a second a fast car throws up from the litter it drives over, from the leaves lying under it (count in the
// litter cell, leaves.js), and those a running player's step kicks up.
export const throwRate=({speed=0,lying=0,foot=false})=>speed<kickSpeed||lying<=0?0:
  foot?Math.min(3,lying/6)*clamp((speed-3.5)/3)*2:Math.min(1,lying/14)*clamp((speed-kickSpeed)/10)*40

// --- on the ground
// A repeatable 0..1 for a place and a key, so every player sees the same litter.
export function hash(x,z,k=0){
  let h=Math.imul(Math.round(x*16)|0,0x27d4eb2d)^Math.imul(Math.round(z*16)|0,0x165667b1)^Math.imul(k|0,0x9e3779b1)
  h=Math.imul(h^h>>>15,0x85ebca6b);h=Math.imul(h^h>>>13,0xc2b2ae35)
  return ((h^h>>>16)>>>0)/4294967296
}
// How much lies about, as a share of autumn's: in summer a few, in winter the snow covers it, in spring it is gone.
export const litterShare={autumn:1,summer:.08,spring:0,winter:0}
// most: leaves a tile draws; perTree: under a tree in autumn (fewer each under many); cell: the size of a litter cell (leaves.js kicks from
// it); fade: drawn fully to near metres from the camera, gone at far.
export const LITTER={most:12000,perTree:90,cell:4,fade:{near:40,far:80},lift:.085}
// One leaf on the ground: [x, z, turn, size, shape, colour, brightness].
function leafAt(x,z,k,season,shape){
  const colours=litterPalettes[season]||litterPalettes.autumn,c=colours[Math.floor(hash(x,z,k+3)*colours.length)]
  return {x,z,a:hash(x,z,k+1)*6.283,size:.26+hash(x,z,k+2)*.16,cell:shape??Math.floor(hash(x,z,k+4)*shapes),colour:c,bright:.75+hash(x,z,k+5)*.35}
}
// Under the trees: a ring that thins out past the crown and leans the way the wind blows (wind-rules.js, the city's
// one way). trees: [[x,z,width,kind,y,top,colour]]; ok(x,z) false where none may lie (another tile's ground, water).
// B1277: in autumn half of them the browned colour of the tree's own crown (grove.js), the rest of the litter's.
export function underTrees(trees,season,ok=()=>true,most=LITTER.most){
  const out=[],shedding=trees.filter(q=>sheds(q[3])).length
  // A tile of woods spreads its share thinner, so every tree has some.
  const n=Math.round(Math.min(LITTER.perTree,Math.max(1,Math.floor(most/Math.max(1,shedding))))*(litterShare[season]||0))
  if(!n)return out
  for(const [x,z,width=1,kind,,,colour] of trees){
    if(!sheds(kind))continue
    const r=2.6*width,shape=shapeOf(kind,x,z),own=season==='autumn'&&colour!=null?browned(colour):null
    for(let i=0;i<n&&out.length<most;i++){
      const u=hash(x,z,i*11+20),a=hash(x,z,i*11+21)*6.283,d=r*1.25*u**.7
      const px=x+Math.cos(a)*d+.94*u*1.1,pz=z+Math.sin(a)*d+.34*u*1.1
      if(!ok(px,pz))continue
      const leaf=leafAt(px,pz,i*11+22,season,hash(x,z,i)<.8?shape:undefined)
      if(own!=null&&hash(px,pz,i+9)<.5)leaf.colour=own
      out.push(leaf)
    }
  }
  return out
}
// In the gutters and along the pavement's edge: every 1.6 m along each side of a carriageway a little heap may lie,
// likelier with trees close by. ways: [{line,width}] (carriageways); walk(w) the pavement's width; near(x,z) the trees
// within 14 m; ok(x,z) as above. The gutter's heap lies 12..45 cm inside the kerb, the pavement's 25 cm..1 m onto it.
export function alongKerbs(ways,season,{walk=()=>0,near=()=>0,ok=()=>true,most=LITTER.most}={}){
  const out=[]
  for(const w of ways){
    const line=w.line||[],pave=walk(w)
    for(let i=1;i<line.length&&out.length<most;i++)alongPiece(out,line[i-1],line[i],w.width/2,pave,season,near,ok,most)
  }
  return out
}
// The same along one piece of a street from p to q, added to out until it has `most` (litter.js, a piece at a time).
export function alongPiece(out,p,q,half,pave,season,near,ok,most){
  const s=litterShare[season]||0,ax=p[0],az=p[1],len=Math.hypot(q[0]-ax,q[1]-az)
  if(!s||len<.5)return
  const dx=(q[0]-ax)/len,dz=(q[1]-az)/len
  for(let d=.8;d<len&&out.length<most;d+=1.6)for(let side=-1;side<2;side+=2){
    const cx=ax+dx*d,cz=az+dz*d,trees=Math.min(3,near(cx,cz))
    if(hash(cx,cz,side+40)>(.05+.24*trees)*s)continue
    const heap=2+Math.floor(hash(cx,cz,side+41)*(3+trees*2))
    for(let k=0;k<heap&&out.length<most;k++){
      const onPave=pave>.6&&hash(cx,cz,side*50+k)<.35,along=(hash(cx,cz,side*60+k)-.5)*1.4
      const off=onPave?half+.25+hash(cx,cz,side*70+k)*Math.min(.75,pave-.4):half-.12-hash(cx,cz,side*70+k)*.33
      const px=cx+dx*along-dz*off*side,pz=cz+dz*along+dx*off*side
      if(ok(px,pz))out.push(leafAt(px,pz,side*80+k,season))
    }
  }
}
// A wet leaf is darker: the share of its colour left at the city's wetness 0..1 (wet.js).
export const wetDark=wet=>1-.42*clamp(wet)
// The litter cell of a place, for kicking leaves up from what lies there.
export const cellOf=(x,z)=>Math.floor(x/LITTER.cell)+','+Math.floor(z/LITTER.cell)
// B2302: the same as one number, by which a tile counts its litter: no text for each leaf, nor for each wheel that asks.
export const cellKey=(x,z)=>Math.floor(x/LITTER.cell)*4194304+Math.floor(z/LITTER.cell)
