// B1431: Jõgeva's station surroundings and town centre built on their OSM outlines (jogeva-rules.js) instead of the
// generic blocks: the old station house under a low tin gable with the JÕGEVA board to the tracks, the supermarket
// with its glass front and the made-up chain's red sign (never the real logo), Kaubahall, the cultural centre and the
// municipal building with their real names, and the paved square between them with benches, lamps and a few trees.
// Walls are one canvas bay a house repeated along each wall, roofs one mesh each: a handful of draws a house.
import {T,group,box,cyl,sign} from './art.js'
import {brandSign} from './brand-sign.js'
import {grove} from './grove.js'
import {post,slab} from './props-rules.js'
import {seat} from './bench-rules.js'
import {furnish} from './verges.js'
import {paint,sheet} from './rita-art.js'
import {houses,square,squareMiddle,benches,lamps,trees,owner} from './jogeva-rules.js'
import {within} from './busstation-rules.js'

const px=32,cache=new Map()
const wallTop=h=>h.roof==='gable'?h.eaves:h.top
const bayOf=(h,front)=>h.ground==='shop'?(front?4:6):3.6
// One bay of a house's wall over its full height: plinth, ground floor, the storeys' windows, the parapet band.
function facade(h,front){
  const key=h.id+(front?'+':'')
  if(cache.has(key))return cache.get(key)
  const top=wallTop(h),bay=bayOf(h,front),flat=h.roof!=='gable',W=Math.round(bay*px),H=Math.round(top*px)
  const map=paint(W,H,(c,w,ht)=>{
    const Y=y=>ht-y*px,rect=(col,x,y0,ww,y1)=>{c.fillStyle=col;c.fillRect(x*px,Y(y1),ww*px,(y1-y0)*px)}
    rect(h.wall,0,0,bay,top)
    rect('#8b8780',0,0,bay,.45)
    const parapet=flat?.6:0,sh=(top-parapet)/h.storeys
    if(flat)rect(h.trim,0,top-parapet,bay,top)
    for(let k=0;k<h.storeys;k++){
      const y=k*sh
      if(k===0&&h.ground==='shop'){
        // Shop glass to the street, plain cladding with a coloured band elsewhere.
        const g1=Math.min(sh-.8,4.2)
        if(front){rect(h.trim,0,g1,bay,g1+.35);rect('#2c3f4c',.12,.45,bay-.24,g1);rect('#6f8796',.12,g1-.5,bay-.24,g1-.42)}
        else rect(h.trim,0,4,bay,4.3)
        // Tall single storeys get cladding joints above the glass.
        if(sh>6)for(let j=g1+1.6;j<sh-.3;j+=1.6)rect('rgba(0,0,0,.12)',0,j,bay,j+.05)
        continue
      }
      if(k===0&&h.ground==='lobby'&&front){rect('#2c3f4c',.2,.45,bay-.4,Math.min(sh-.5,3.4));continue}
      const ww=h.ground==='shop'?bay-.6:Math.min(1.5,bay*.42),wh=h.ground==='shop'?Math.min(2.2,sh*.45):Math.min(1.7,sh*.48),sill=y+(k?Math.max(.9,(sh-wh)/2):.9)
      rect('#f2efe6',(bay-ww)/2-.08,sill-.08,ww+.16,sill+wh+.08)
      rect('#33464f',(bay-ww)/2,sill,ww,sill+wh)
      rect('#f2efe6',bay/2-.03,sill,.06,sill+wh)
    }
  })
  map.wrapT=T.ClampToEdgeWrapping
  const m=new T.MeshStandardMaterial({map,roughness:.85,side:T.DoubleSide})
  cache.set(key,m)
  return m
}
let shared
function looks(){
  return shared??={
    roof:new T.MeshStandardMaterial({color:0x6a6d70,roughness:.95,side:T.DoubleSide}),
    tin:new T.MeshStandardMaterial({color:0x4e5458,roughness:.55,metalness:.25,side:T.DoubleSide}),
    pavers:new T.MeshStandardMaterial({map:paint(128,128,(c,w,h)=>{
      // 40 cm concrete slabs in a few greys with dark joints.
      c.fillStyle='#77756f';c.fillRect(0,0,w,h)
      for(let j=0;j<5;j++)for(let i=0;i<5;i++){c.fillStyle=['#b3b0a8','#a9a69e','#bcb9b1','#a4a199'][(i*3+j*2)%4];c.fillRect(i*25.6+1,j*25.6+1,23.6,23.6)}
    }),roughness:.9,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2})
  }
}
const bounds=line=>({minX:Math.min(...line.map(p=>p[0])),maxX:Math.max(...line.map(p=>p[0])),minZ:Math.min(...line.map(p=>p[1])),maxZ:Math.max(...line.map(p=>p[1]))})
// Flat roof: the outline triangulated just under the parapet.
function flatRoof(s,line,mx,mz,y){
  const pts=line.slice(0,-1).map(([x,z])=>new T.Vector2(x-mx,z-mz))
  for(const [a,b,c] of T.ShapeUtils.triangulateShape(pts,[]))s.tri(...[a,b,c].map(i=>[pts[i].x,y,pts[i].y]),...[a,b,c].map(i=>[pts[i].x,pts[i].y]))
}
// The station: the outline as a rectangle along its long side, a low gable with the ridge along it, eaves out 0.5 m.
function gable(h,g,walls,mx,mz){
  const L=h.line,[p1,p2]=[L[1],L[2]],l=Math.hypot(p2[0]-p1[0],p2[1]-p1[1]),U=[(p2[0]-p1[0])/l,(p2[1]-p1[1])/l],V=[-U[1],U[0]]
  const uv=L.slice(0,-1).map(([x,z])=>[(x-mx)*U[0]+(z-mz)*U[1],(x-mx)*V[0]+(z-mz)*V[1]])
  const u0=Math.min(...uv.map(p=>p[0])),u1=Math.max(...uv.map(p=>p[0])),v0=Math.min(...uv.map(p=>p[1])),v1=Math.max(...uv.map(p=>p[1]))
  const P=(u,y,v)=>[u*U[0]+v*V[0],y,u*U[1]+v*V[1]],E=h.eaves,rise=h.top-h.eaves,vc=(v0+v1)/2,half=(v1-v0)/2,o=.5,drop=o*rise/half
  // Gable triangles over the short walls, the same plaster as the walls.
  for(const u of [u0,u1])walls.tri(P(u,E,v0),P(u,E,v1),P(u,h.top,vc),[0,1],[(v1-v0)/3.6,1],[half/3.6,h.top/E])
  const r=sheet()
  for(const [a,b] of [[v0-o,vc],[v1+o,vc]])r.quad(P(u0-o,E-drop,a),P(u1+o,E-drop,a),P(u1+o,h.top,b),P(u0-o,h.top,b),[0,0],[1,0],[1,1],[0,1])
  g.add(r.mesh(looks().tin))
  box(g,0x3f4448,...P((u0+u1)/2,h.top+.05,vc),u1-u0+1,.12,.24).rotation.y=Math.atan2(-U[1],U[0])
}
function house(t,h){
  const [mx,mz]=h.middle,yb=Math.min(...h.line.map(([x,z])=>t.height(x,z))),g=group(t.g,mx,yb,mz)
  g.name=h.name
  const top=wallTop(h),walls={plain:sheet(),front:sheet()},fronts=new Set(h.signs.map(s=>s.x+','+s.z))
  for(let i=1;i<h.line.length;i++){
    const [x,z]=h.line[i-1],[u,v]=h.line[i],len=Math.hypot(u-x,v-z),front=fronts.has((x+u)/2+','+(z+v)/2),bay=bayOf(h,front)
    const s0=-(len%bay)/2/bay,s1=s0+len/bay,lo=-.6/top
    walls[front?'front':'plain'].quad([x-mx,-.6,z-mz],[u-mx,-.6,v-mz],[u-mx,top,v-mz],[x-mx,top,z-mz],[s0,lo],[s1,lo],[s1,1],[s0,1])
  }
  if(h.roof==='gable')gable(h,g,walls.plain,mx,mz)
  else{const r=sheet();flatRoof(r,h.line,mx,mz,top-.35);g.add(r.mesh(looks().roof))}
  g.add(walls.plain.mesh(facade(h,false)));g.add(walls.front.mesh(facade(h,true)))
  for(const [k,s] of h.signs.entries()){
    const x=s.x-mx+s.nx*.16,z=s.z-mz+s.nz*.16,a=Math.atan2(s.nx,s.nz)
    const m=s.brand?brandSign(g,{name:s.text,sign:s.brand.sign},x,s.y,z,s.w,s.h):sign(g,s.text,x,s.y,z,s.w,s.h,s.bg,s.fg)
    m.rotation.y=a
    if(k)continue
    // The way in under the first sign: glass doors and a flat canopy (a plain door and a little roof at the station).
    const door=h.roof==='gable'?[1.3,2.3,0x5a3c26]:[2.6,2.5,0x22323c],cy=h.roof==='gable'?2.55:Math.min(3.6,top/h.storeys-.3)
    box(g,door[2],s.x-mx+s.nx*.05,door[1]/2,s.z-mz+s.nz*.05,door[0],door[1],.1).rotation.y=a
    box(g,h.roof==='gable'?h.trim:0x3b4247,s.x-mx+s.nx*.8,cy,s.z-mz+s.nz*.8,door[0]+(h.roof==='gable'?.8:3),.18,1.6).rotation.y=a
    if(h.flag){
      // The Estonian flag on a pole by the door.
      const fx=s.x-mx+s.nx*3.5+s.nz*6,fz=s.z-mz+s.nz*3.5-s.nx*6
      cyl(g,0xd8d8d4,fx,4.6,fz,.12,9.2,.12)
      for(const [i,c] of [0x0072ce,0x121212,0xf4f4f4].entries())box(g,c,fx+s.nz*.85,8.85-i*.36,fz-s.nx*.85,1.6,.36,.03).rotation.y=a+Math.PI/2
    }
  }
  t.solids.push({line:h.line,h:yb+h.top,...bounds(h.line)})
}
// The square: slabs over the mapped park in 1.5 m cells, laid on the ground.
function paving(t){
  const [mx,mz]=squareMiddle,b=bounds(square),c=1.5,s=sheet(),hs=new Map()
  const y=(x,z)=>{const k=x+','+z;if(!hs.has(k))hs.set(k,t.height(x,z)+.07);return hs.get(k)}
  for(let x=b.minX;x<b.maxX;x+=c)for(let z=b.minZ;z<b.maxZ;z+=c){
    if(!within(square,x+c/2,z+c/2))continue
    const q=[[x,z],[x,z+c],[x+c,z+c],[x+c,z]] // wound to face up
    s.quad(...q.map(([u,v])=>[u-mx,y(u,v),v-mz]),...q.map(([u,v])=>[u/2.56,v/2.56]))
  }
  const m=s.mesh(looks().pavers);m.castShadow=false;group(t.g,mx,0,mz).add(m)
}
function furniture(t){
  for(const [x,z,a,side] of benches){
    const y=t.height(x,z),r=side>0?a:a+Math.PI
    furnish(group(t.g,x,y,z,r),1)
    t.props.push(slab(x,z,.62,1.9,y+.9,r))
    ;(t.benches??=[]).push(seat(x,z,r,0,0,y+.555,1.82,Math.PI/2))
  }
  for(const [x,z,a,side] of lamps){
    const y=t.height(x,z),r=Math.atan2(-side*Math.cos(a),side*Math.sin(a))
    furnish(group(t.g,x,y,z,r),0)
    t.props.push(post(x,z,.12,y+5.5))
    ;(t.lamps??=[]).push([x+Math.sin(r),y+5.13,z+Math.cos(r)])
  }
  grove(t.g,trees.map(([x,z])=>[x,z,'broadleaf']),(x,z)=>t.height(x,z),(x,z,top)=>t.props.push(post(x,z,.3,top)))
}
// Each house is built by the tile holding its middle, the square by the tile holding its own.
export function jogeva(t){
  if(Math.abs(t.x-97100)>600||Math.abs(t.z-74750)>600)return
  const mine=p=>{const [x,z]=owner(p);return x===t.x&&z===t.z}
  for(const h of houses)if(mine(h.middle))house(t,h)
  if(mine(squareMiddle)){paving(t);furniture(t)}
}
