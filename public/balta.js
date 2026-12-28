import {group,box,cyl,orb,sign,ink,white,walkerSteps} from './art.js'
import {late} from './build-steps.js'
import {terrain} from './streets.js'
import {sway} from './hinge.js'
import {folk,isDown} from './folk.js'
import {hall,front,gunStall,farmStall} from './market-front.js'
import {gunStall as stallName,shops as brands} from './parody-names.js'
import {crown} from './shop-looks.js'
import {choir} from './station-anthem-state.js'
import {lines as anthem,lineAt} from './station-anthem-rules.js'
import {jaam,platforms,between,topAt} from './platform-rules.js'
import {platformSteps as decksOfBalti} from './platform-art.js'
import {concourse} from './floor-slabs.js'

// Balti jaam, its market and the Kopli tram stop, built by hand after the real
// place. Each frame is a site origin and heading fitted to the OpenStreetMap
// footprints: local x runs along the building, local z across it.
export const frames={
  jaam, // Station building, x along the tracks to the buffers, z to Toompuiestee
  turg:hall, // Market hall, x towards the station, z away from Kopli
  aida:{x:-17,z:-346,a:.093}, // Old limestone storehouse wing along Kopli
  tram:{x:217,z:-292.5,a:.087}, // Kopli tram stop
  tell:{x:-100,z:-224,a:0} // Telliskivi creative city sign on Reisijate
}
export function world({x,z,a},u,v){
  return [x+u*Math.cos(a)+v*Math.sin(a),z-u*Math.sin(a)+v*Math.cos(a)]
}
export function local({x,z,a},X,Z){
  const dx=X-x,dz=Z-z
  return [dx*Math.cos(a)-dz*Math.sin(a),dx*Math.sin(a)+dz*Math.cos(a)]
}
// Generic LoD2 or OSM footprints whose centre falls here are replaced.
export const footprints=[
  ['jaam',-52,62,-19,21], // Station building with its northeast wing
  ['jaam',71,102,-48,-1], // Former suburban waiting pavilion
  ['turg',-84,76,-36,49], // Market hall
  ['aida',-43,44,-7,10] // Storehouse wing
]
// B1982: the tiles ask this thousands of times, nearly always far from all four: their outer box, for r up to SKIRT.
const SKIRT=12,outer=footprints.reduce((o,[f,u0,u1,v0,v1])=>{
  for(const u of [u0,u1])for(const v of [v0,v1]){const [x,z]=world(frames[f],u,v);o[0]=Math.min(o[0],x);o[1]=Math.max(o[1],x);o[2]=Math.min(o[2],z);o[3]=Math.max(o[3],z)}
  return o
},[Infinity,-Infinity,Infinity,-Infinity])
export function covered(X,Z,r=0){
  const s=SKIRT*1.5
  if(r<=SKIRT&&(X<outer[0]-s||X>outer[1]+s||Z<outer[2]-s||Z>outer[3]+s))return false
  return footprints.some(([f,u0,u1,v0,v1])=>{
    const [u,v]=local(frames[f],X,Z)
    return u>u0-r&&u<u1+r&&v>v0-r&&v<v1+r
  })
}
export function excluded(line){
  const ring=line.filter((p,i)=>i===0||p[0]!==line[i-1][0]||p[1]!==line[i-1][1])
  if(ring.length>1&&ring[0][0]===ring.at(-1)[0]&&ring[0][1]===ring.at(-1)[1])ring.pop()
  const x=ring.reduce((s,p)=>s+p[0],0)/ring.length,z=ring.reduce((s,p)=>s+p[1],0)/ring.length
  return covered(x,z)
}
export const owns=(t,x,z)=>Math.round(x/300)*300===t.x&&Math.round(z/300)*300===t.z

const stone=0xc4bca9,trim=0xe9e2d1,dolo=0x8a8375,slate=0x585c63,glass=0x33465d,steel=0x3d434b
const limestone=0xd2cdc1,roof=0x4b4f56,wood=0xb88a5c
function rect(t,f,u,v,w,d,h){
  const o=frames[f],[x,z]=world(o,u,v)
  t.solids.push({x,z,w,d,h,a:o.a,c:Math.cos(o.a),s:Math.sin(o.a)})
}
// B1465: a canopy or awning one walks under; it only keeps rain and snow off.
function cover(t,f,u,v,w,d,h){
  const o=frames[f],[x,z]=world(o,u,v)
  ;(t.covers??=[]).push({x,z,w,d,h,a:o.a,c:Math.cos(o.a),s:Math.sin(o.a)})
}
// A group at a frame point, standing on the ground model, if this tile owns it.
function anchor(t,f,u,v){
  const o=frames[f],[x,z]=world(o,u,v)
  if(owns(t,x,z))return group(t.g,x,terrain(t,x,z),z,o.a)
}
// Faces turn so that local +z points out of the wall.
const face=(g,x,z,a,y=0)=>group(g,x,y,z,a)
function opening(f,x,y,w,h,arch,door){
  box(f,trim,x,y+h/2,.05,w+.5,h+.4,.12)
  box(f,glass,x,y+h/2,.12,w,h,.1)
  if(arch){
    cyl(f,trim,x,y+h,.05,w+.5,.12,w+.5).rotation.x=Math.PI/2
    cyl(f,glass,x,y+h,.12,w,.1,w).rotation.x=Math.PI/2
    box(f,trim,x,y+h+w/2+.1,.1,.5,.6,.2)
  }
  if(door)box(f,0x3b2f2b,x,y+1.4,.2,w*.8,2.8,.08)
  else box(f,trim,x,y-.12,.2,w+.4,.18,.32)
}
// A pitched roof: a box turned 45° and squashed into a rhombus. Its lower half
// stays inside the walls, its ends form the gables.
function gable(g,c,x,y,z,len,w,rise){
  const r=group(g,x,y,z);r.scale.y=2*rise/w
  box(r,c,0,0,0,len,w/Math.SQRT2,w/Math.SQRT2).rotation.x=Math.PI/4
}
function clock(f,y){
  cyl(f,ink,0,y,.1,2.3,.12,2.3).rotation.x=Math.PI/2
  cyl(f,white,0,y,.18,2,.1,2).rotation.x=Math.PI/2
  box(f,ink,0,y+.3,.25,.12,.65,.04)
  box(f,ink,.22,y,.25,.5,.1,.04)
}

// Toompuiestee 37: two-storey limestone station of 1870, rebuilt in the 1960s
// with a flat roof and renovated in 2004. Risalits, pilasters, arched windows.
function* station(t){ // B1982: in steps, as the others below
  const g=anchor(t,'jaam',0,0);if(!g)return
  const L=73,D=36,H=11.5,c=.5,y=g.position.y
  box(g,dolo,0,-.6,c,L+.5,2.8,D+.5)
  box(g,stone,0,H/2,c,L,H,D)
  box(g,trim,0,5.6,c,L+.25,.3,D+.25)
  box(g,trim,0,H-.2,c,L+.5,.45,D+.5)
  box(g,slate,0,H+.15,c,L-.6,.3,D-.6)
  for(const s of [-1,1]){
    box(g,stone,0,H+.5,c+s*(D/2-.25),L,1,.5)
    box(g,stone,s*(L/2-.25),H+.5,c,.5,1,D)
  }
  // Long facades: Toompuiestee (+z) with the main entrance, platforms (-z).
  for(const s of [-1,1]){
    const wall=c+s*D/2,a=s>0?0:Math.PI
    const f=face(g,0,wall,a)
    for(const u of [14,18,22,26])for(const d of [-1,1]){
      if(late())yield
      opening(f,u*d,1.2,2.2,2.7,true);opening(f,u*d,6.6,2.2,3.2)
    }
    // Central risalit, raised above the parapet with a clock attic.
    const p=s>0?1.6:.3,r=face(g,0,wall+s*p,a)
    box(g,stone,0,7.5,wall+s*p/2,22,15,p)
    box(g,trim,0,14.8,wall+s*p/2,22.5,.45,p+.4)
    for(const d of [-1,1])box(r,trim,d*11,7.5,0,.7,15,.2)
    if(late())yield
    for(const u of [-7,0,7]){opening(r,u,.3,3.2,6.6,true,s>0);opening(r,u,9.4,2.6,1.6)}
    box(g,stone,0,16.2,wall+s*p/2,7.5,2.8,p)
    box(g,trim,0,17.7,wall+s*p/2,8,.35,p+.3)
    clock(r,16.2)
    const label=sign(g,'BALTI JAAM',0,12.4,wall+s*(p+.06),13,1.9,'#1d2a3a','#f6efe0')
    if(s<0)label.rotation.y=Math.PI
    // Corner risalits at both ends.
    const q=s>0?1:.3
    for(const d of [-1,1]){
      const u=d*(L/2-4.5),e=face(g,u,wall+s*q,a)
      box(g,stone,u,6.6,wall+s*q/2,9,13.2,q)
      box(g,trim,u,13,wall+s*q/2,9.4,.4,q+.3)
      for(const k of [-1,1])box(e,trim,k*4.5,6.6,0,.6,13.2,.2)
      opening(e,0,1.2,2.6,2.7,true);opening(e,0,6.6,2.6,3.2)
    }
  }
  // Short ends.
  for(const d of [-1,1]){
    if(late())yield
    const f=face(g,d*L/2,c,d*Math.PI/2)
    for(const v of [-13,-8.5,-4,4,8.5,13]){opening(f,v,1.2,2.2,2.7,true);opening(f,v,6.6,2.2,3.2)}
    opening(f,0,.3,3,3.6,true,true)
  }
  if(late())yield
  // Steel canopy over the platform-side doors.
  box(g,steel,0,4.6,c-D/2-1.1,40,.25,2.2);cover(t,'jaam',0,c-D/2-1.1,40,2.2,y+4.73)
  for(const u of [-19,-6.5,6.5,19])box(g,steel,u,5.2,c-D/2-.9,.15,1.3,.12).rotation.x=-.9
  // Northeast wing towards the buffers, with a glazed ground floor.
  box(g,dolo,48,-.6,-4.35,23.4,2.8,7.5)
  box(g,stone,48,3.8,-4.35,23,7.6,7.1)
  box(g,glass,48,2,-4.35,23.1,2.8,7.2)
  box(g,trim,48,7.75,-4.35,23.4,.3,7.4)
  for(let u=38;u<59;u+=3.4)box(g,trim,u,2,-4.35,.2,2.8,7.25)
  rect(t,'jaam',0,c,L,D,y+H+1)
  rect(t,'jaam',48,-4.35,23,7.1,y+7.6)
}

// The former suburban waiting pavilion, lit from above by arched skylights.
function* pavilion(t){
  const g=anchor(t,'jaam',86.7,-24.4);if(!g)return
  box(g,dolo,0,-.6,0,29.8,2.8,46)
  box(g,0xe5e1d7,0,3.4,0,29.5,6.8,45.5)
  for(const s of [-1,1]){
    box(g,glass,0,2.2,s*22.8,26,3,.12)
    box(g,glass,s*14.8,2.2,0,.12,3,42)
  }
  box(g,0xcfd2d4,0,6.9,0,30.2,.3,46.2)
  for(const u of [-10.5,-3.5,3.5,10.5]){
    if(late())yield
    cyl(g,0xa9c8d8,u,7,0,4.6,40,4.6).rotation.x=Math.PI/2
    for(let v=-18;v<=18;v+=4)cyl(g,0x6f7b86,u,7,v,4.7,.15,4.7).rotation.x=Math.PI/2
  }
  if(late())yield
  sign(g,'OOTEPAVILJON',-14.85,5.2,0,8,1.2,'#1d2a3a','#f6efe0').rotation.y=-Math.PI/2
  rect(t,'jaam',86.7,-24.4,29.5,45.5,g.position.y+7)
  if(late())yield
  burgerFront(g);burgerSolids(t,g.position.y)
}
// B1464: a player asked for a burger chain right behind the accordion player (busker-rules.js). The game's own
// made-up chain Burgerikunn (parody-names.js) with its crown, in warm fast-food colours and with no logo. Only the
// front: the restaurant with its menu and room is in the station's wing. u is the outside of the pavilion's glass,
// v0…v1 the front along the wall, door the middle of the door.
export const burger={u:71.86,v0:-20,v1:-8.6,door:-11.3,deep:.3}
export function burgerSolids(t,y){
  const {u,v0,v1,door,deep}=burger
  rect(t,'jaam',u-deep/2,(v0+v1)/2,deep,v1-v0,y+5.4)
  cover(t,'jaam',u-.9,door,1.2,2.4,y+2.9)
}
function burgerFront(g){
  const {u,v0,v1,door}=burger,W=v1-v0,mid=(v0+v1)/2,d=door-mid
  const brown=0x4a2717,red=0xc63a26,orange=0xf08c28,cream=0xf6e7c8,warm=0xf7cf86
  // Local x runs along the wall towards larger v, +z out of it.
  const f=face(g,u-86.7,mid+24.4,-Math.PI/2)
  box(f,brown,0,2.05,.1,W,4.7,.2)
  box(f,orange,0,4.2,.22,W+.2,.2,.16)
  box(f,red,0,4.85,.18,W+.2,1.1,.36)
  sign(f,brands.kunn.toUpperCase(),0,4.85,.37,W-2.4,.8,'#c63a26','#fff1d6')
  crown(f,0,5.4,.15,.75)
  // Windows onto a warm-lit room, a poster of the burger, and the door under a red canopy.
  for(const [x,w] of [[-3.95,2.7],[-.85,2.7],[4.8,1.2]]){box(f,cream,x,2,.22,w+.24,2.84,.08);box(f,warm,x,2,.25,w,2.6,.04)}
  box(f,cream,1.3,2,.22,1.2,1.6,.04)
  orb(f,0xe0a24a,1.3,2.3,.25,.8,.36,.1);box(f,0x6fbf3a,1.3,2.07,.25,.84,.06,.08)
  box(f,0x5a2e1a,1.3,1.96,.25,.78,.16,.08);box(f,0xd99a3e,1.3,1.8,.25,.74,.14,.08)
  sign(f,'KROONBURGER',1.3,1.45,.25,1.1,.22,'#f6e7c8','#c63a26')
  box(f,cream,d,1.3,.22,1.84,2.7,.08);box(f,0x2e1a10,d,1.25,.25,1.5,2.5,.04)
  box(f,warm,d,1.5,.28,1.1,1.4,.02);orb(f,0xffc83a,d+.5,1.2,.3,.1,.1,.1)
  const c=group(f,d,2.9,.3);c.rotation.x=.12
  box(c,red,0,0,.6,2.4,.1,1.2);box(c,orange,0,-.08,1.2,2.4,.2,.06)
}

// The platforms of tracks 3 to 9 and the room the trains leave them are in platform-rules.js (B1813).
export {platforms,between}
const rails=[-19.1,-29.2,-39,-48.7,-58.5,-67.8]
// Both speakers stand on the same level slab. Its centre may be in a
// different terrain tile from the boarding marker, even a few metres away.
export function speakerSpots(left,right,near,far){
  const v=-34.6
  if(v<near||v>=far)return []
  const mid=(left+right)/2
  return [16.3,17.85].flatMap((u,i)=>u>=left&&u<right?[{i,x:u-mid,z:v-(near+far)/2,at:world(frames.jaam,u,v)}]:[])
}
function* locals(t,g,spots){
  const people=group(t.dynamic,g.position.x,g.position.y,g.position.z,g.rotation.y)
  const lines=['Который час?','Уже пора!','Kas suitsu on?','Не курю.'],men=[]
  let words=[]
  for(const {i,x,z,at:[X,Z]} of spots){
    if(late())yield
    const actor=yield* walkerSteps(people,i+1,i?{model:0,skin:0,gear:1,hair:0,hairColor:6}:{model:0,skin:0,gear:3,hair:0,hairColor:6})
    actor.position.set(x,.015,z) // the boot sole extends 1.5 cm below the rig origin
    folk(actor,{name:'Jaama jutumees',lines:i?['Уже пора!','Не курю.']:['Который час?','Kas suitsu on?']}) // B1920
    // B1011: with a packet from Alma äri they sing, a hand on the heart and a cigarette in the other.
    const mid=x+.78,at=z
    men.push(actor);choir.down=()=>men.some(isDown)
    const smoke=group(actor.userData.joints.forearms[0],-.03,-.42,-.06)
    box(smoke,0xf6f3ea,0,0,-.08,.03,.03,.16);box(smoke,0xff6a2a,0,0,-.17,.034,.034,.03);smoke.visible=false
    const bubbles=[]
    for(const [k,text] of lines.entries()){
      bubbles.push(undefined)
      if(k%2!==i)continue
      if(late())yield
      const bubble=bubbles[k]=sign(people,text,x,2.38,z,2.8,.59,'#172233','#fff',true)
      bubble.name='station-chat'
    }
    t.traffic.push((time,x,z)=>{ // B1982: true from afar: asked now and then only (traffic-turns.js)
      const near=Math.hypot(x-X,z-Z),since=choir.at==null?-1:(choir.now()-choir.at)/1000,sung=since>=0&&!men.some(isDown)
      const active=!sung&&!isDown(actor)&&near<14&&time%5<3.6?Math.floor(time/5)%lines.length:-1
      bubbles.forEach((b,k)=>{if(b)b.visible=k===active})
      if(!i){
        const line=sung&&near<30?lineAt(since):-1
        if(line>=0&&!words.length)words=anthem.map(l=>sign(people,l.text,mid,2.5,at,3.8,.52,'#172233','#fff',true))
        words.forEach((b,k)=>{b.visible=k===line})
      }
      smoke.visible=sung
      actor.rotation.y=sung?(i?1:-1)*.35+Math.PI:(i?1:-1)*1.48+.13*Math.sin(time*2+i)
      actor.userData.animate(time+i,false)
      if(sung){
        const {arms,forearms,body}=actor.userData.joints
        arms[1].rotation.set(.62,.35,-.12);forearms[1].rotation.set(1.75,0,-.95);arms[0].rotation.set(.1,0,.1);forearms[0].rotation.set(.35,0,0)
        sway(body,.035*Math.sin(since*2.2+i))
      }else sway(actor.userData.joints.body,0)
      return near>150||undefined
    })
  }
}
// The rubber pads project another 15 cm towards the train. Match the collider to
// the full depth, including the pads, in the same station frame as the platforms.
export function buffers(t,g){
  for(const v of rails){
    const u=47.3,b=group(g,u-56,0,v+48.5)
    box(b,0xc13a2c,0,.6,0,.8,1.2,2.4)
    box(b,white,-.41,.75,0,.02,.25,2)
    for(const s of [-1,1]){
      cyl(b,ink,-.45,.75,s*.75,.35,.2,.35).rotation.z=Math.PI/2
      box(b,steel,0,.08,s*.75,.86,.16,.51)
      box(b,white,.404,.85,s*.77,.02,.16,.58)
    }
    rect(t,'jaam',u-.06,v,.98,2.4,g.position.y+1.2)
  }
}
function* tracks(t){
  // B1813: the platforms themselves, drawn by the tile their middle is in.
  yield* decksOfBalti(t,(t.decks||[]).filter(d=>d.id.startsWith('Balti ')&&owns(t,...world(frames.jaam,(d.u0+d.u1)/2,(d.near[d.near.length>>1]+d.far[d.far.length>>1])/2))))
  for(const [k,[u0,u1,v0,v1]] of platforms.entries()){
    const n=Math.ceil((u1-u0)/12.5),len=(u1-u0)/n
    for(let i=0;i<n;i++){
      const u=u0+len*(i+.5),edges=between(u-len/2,u+len/2,v0,v1);if(!edges)continue
      const [near,far]=edges,v=(near+far)/2,g=anchor(t,'jaam',u,v),deck=t.decks?.find(d=>d.id==='Balti '+(k+1));if(!g)continue
      if(deck)g.position.y=topAt(deck,u) // B1813: what stands on the platform, on its plane
      const spots=speakerSpots(u-len/2,u+len/2,near,far)
      if(spots.length)yield* locals(t,g,spots)
      if(late())yield
      // Modern platform canopies on a central row of columns.
      for(let c=-34;c<=38;c+=12){
        if(c<u-len/2||c>=u+len/2||c<u0+2||u1<30)continue
        const x=c-u
        cyl(g,steel,x,2.1,0,.32,4.2,.32)
        box(g,steel,x,4.1,0,.3,.3,4.2)
      }
      const a=Math.max(u-len/2,-36),b=Math.min(u+len/2,40)
      if(b>a&&u1>=30){
        for(const s of [-1,1])box(g,0x5d646c,(a+b)/2-u,4.3+.12,s*1.15,b-a,.14,2.4).rotation.x=s*.1
        cover(t,'jaam',(a+b)/2,v,b-a,4.8,g.position.y+4.55)
        box(g,0xffe9b0,(a+b)/2-u,4.18,0,b-a,.06,.25)
      }
    }
  }
  // The head concourse beyond the buffers, under a light steel and glass roof.
  if(late())yield
  const g=anchor(t,'jaam',concourse.u,concourse.v);if(!g)return
  buffers(t,g)
  box(g,0xbcb7ad,concourse.du,concourse.y,0,concourse.w,concourse.h,concourse.d) // B2049
  box(g,0xe6e8e6,0,6.4,0,30,.35,63);cover(t,'jaam',56,-48.5,30,63,g.position.y+6.7)
  box(g,0x9fbfd0,0,6.6,0,24,.08,58)
  for(let v=-27;v<=27;v+=6)box(g,0xe6e8e6,0,6.62,v,24.2,.1,.5)
  for(const u of [-12,0,12])for(const v of [24.2,14.3,4.7,-4.3,-13.7,-24.5]){
    cyl(g,steel,u,3.2,v,.4,6.4,.4)
    if(u>-12)rect(t,'jaam',56+u,-48.5+v,.4,.4,g.position.y+6.4)
  }
  sign(g,'BALTI JAAM',-14.9,5.4,0,12,1.6,'#1d2a3a','#f6efe0').rotation.y=-Math.PI/2
}

// Balti Jaama Turg (2017): three 1870s limestone storehouses joined by a
// saw-tooth row of dark grey steel gables. Bays: centre z, start and end x.
const bays=[[-24.75,-57,71],[-4.25,-68,60],[16.25,-78,45],[36.75,-72,38]]
function* market(t){
  const g=anchor(t,'turg',0,0),y=g?.position.y
  if(g){
    const E=7.5,R=5.5,W=20.5
    for(const [i,[z,x0,x1]] of bays.entries()){
      if(late())yield
      const len=x1-x0,x=(x0+x1)/2
      box(g,dolo,x,-.7,z,len+.4,2.6,W+.4)
      box(g,i?0xbfb9ad:limestone,x,(E-2)/2,z,len,E+2,W)
      gable(g,roof,x,E,z,len+.2,W+1.2,R)
      box(g,0x3a3d42,x,E+.02,z,len+.4,.15,W+1.4)
      // Glazed gable end towards the station, wood ceiling showing through.
      const f=face(g,x1,z,Math.PI/2)
      box(f,glass,0,2.6,.08,W-3,4.6,.1)
      box(f,wood,0,5.6,.07,W-3,1.2,.08)
      for(let k=-3;k<=3;k++)box(f,ink,k*(W-3)/6,2.6,.15,.15,4.6,.06)
      const back=face(g,x0,z,-Math.PI/2)
      box(back,glass,0,2.4,.08,W-6,3.8,.1)
    }
    // The storehouse front along Kopli: small windows in light limestone.
    const f=face(g,7,-35,Math.PI)
    for(let x=-60;x<=60;x+=4){
      if(Math.abs(x+20)<2||Math.abs(x-20)<2)continue
      if(late())yield
      opening(f,x,1.4,1.3,1.8,true,Math.abs(x)%40===0);opening(f,x,4.9,1.3,1.5)
    }
    for(const x of [-21,19])box(f,dolo,x,3.5,.2,1.4,9,.4)
    // The courtyard side: wooden posts under the roof edge and shopfronts.
    const s=face(g,front.x,front.z,0)
    for(let x=-front.width/2;x<=front.width/2;x+=front.bay)box(s,wood,x,3.75,.4,.5,7.5,.5)
    box(s,glass,0,2.2,.08,front.width,3.4,.1)
    if(late())yield
    sign(g,'BALTI JAAMA TURG',60.35,5.7,-4.25,15,1.7,'#2d3138','#f3eee3').rotation.y=Math.PI/2
    sign(g,'TURG',7,6.3,-35.4,8,1.6,'#2d3138','#f3eee3').rotation.y=Math.PI
    bays.forEach(([z,x0,x1])=>rect(t,'turg',(x0+x1)/2,z,x1-x0,20.5,y+E))
    // Market stalls in the courtyard.
    const awning=[[0xc8443a,white],[0x2f7d5b,white],[0xe0a231,0x6b3d2a]]
    for(let i=0;i<6;i++){
      if(late())yield
      const x=-44+i*12,z=53,[c1,c2]=awning[i%3],stall=group(g,x,0,z)
      box(stall,wood,0,.5,0,3,1,1.4)
      for(let k=0;k<6;k++)box(stall,k%2?c2:c1,-1.25+k*.5,2.45,.2,.5,.12,1.9).rotation.x=.25
      for(const d of [-1,1])box(stall,ink,d*1.45,1.2,.9,.1,2.4,.1)
      if(x===farmStall.u){
        // B1564: Talutoodang buys the farm produce of Lapitalu: potato sacks, milk, eggs and a bag of wool on the counter.
        for(const [x,c] of [[-1,0xb89a63],[-.45,0xb89a63]])orb(stall,c,x,1.2,-.1,.5,.42,.45)
        for(let k=0;k<3;k++)box(stall,0xf2f2ec,.1+k*.22,1.16,-.2,.16,.3,.12)
        box(stall,0xd9c08f,.85,1.06,-.1,.4,.12,.3);box(stall,0xeeeeea,1.15,1.2,.1,.36,.4,.36)
        sign(stall,'TALUTOODANG',0,2.95,1.05,2.8,.42,'#3f5d2a','#f4ffe8')
        sign(stall,'OSTAME KARTULIT · PIIMA · MUNE · VILLA',0,.55,.71,2.6,.3,'#3f5d2a','#f4ffe8')
      }else for(let k=0;k<5;k++)orb(stall,[0xd94a30,0xf0c330,0x6fa83a,0xe4842b,0x8a3b6c][(i+k)%5],-1.1+k*.55,1.12,-.1,.42,.36,.42)
      rect(t,'turg',x,z,3,1.4,y+1);cover(t,'turg',x,z+.2,3,1.9,y+2.7)
    }
    if(late())yield
    // B1449: Padrunipunker, an army-surplus stall in olive canvas: crates, a jerrycan and a rack of rifles.
    const {u,v}=gunStall,gs=group(g,u,0,v),olive=0x4d5a34
    box(gs,0x6b5a3a,0,.5,0,3,1,1.4)
    for(let k=0;k<6;k++)box(gs,k%2?0x7d8752:olive,-1.25+k*.5,2.45,.2,.5,.12,1.9).rotation.x=.25
    for(const d of [-1,1])box(gs,ink,d*1.45,1.2,.9,.1,2.4,.1)
    for(const [x,w] of [[-.9,.7],[.05,.9]])box(gs,olive,x,1.12,-.1,w,.24,.5)
    box(gs,0x2f3a24,.95,1.3,-.1,.42,.6,.2)
    for(let k=0;k<3;k++)box(gs,ink,-1+k*.35,1.75,-.55,.08,1.3,.06).rotation.z=.08
    sign(gs,stallName.toUpperCase(),0,2.95,1.05,2.8,.42,'#2f3a24','#f2d27a')
    sign(gs,'RELVAD · GRANAADID · DROONID',0,.55,.71,2.6,.3,'#2f3a24','#f2d27a')
    rect(t,'turg',u,v,3,1.4,y+1);cover(t,'turg',u,v+.2,3,1.9,y+2.7)
  }
  const h=anchor(t,'aida',.5,-.3)
  if(h){
    box(h,dolo,0,-.7,0,85.4,2.6,11)
    box(h,limestone,0,2.5,0,85,9,10.6)
    gable(h,roof,0,7,0,85.2,11.6,3.8)
    const f=face(h,0,-5.3,Math.PI)
    for(let x=-39;x<=39;x+=4.4){if(late())yield;opening(f,x,1.3,1.3,1.8,true,Math.abs(x)<3);opening(f,x,4.6,1.2,1.4)}
    rect(t,'aida',.5,-.3,85,10.6,h.position.y+7)
  }
}

// Kopli tram stop: two island platforms with glass shelters either side of the line. B2139: the shelters and the posts
// stand on the far half of the platforms, clear of the trams' roofs, whose tracks are not quite square to them.
function* tramStop(t){
  const g=anchor(t,'tram',0,0);if(!g)return
  for(const s of [-1,1]){
    if(late())yield
    box(g,0xb9b6ae,0,.05,s*5.1,40,.3,4)
    box(g,0xffbd22,0,.21,s*3.25,40,.02,.15)
    const f=group(g,-4,0,s*6.3,s>0?0:Math.PI)
    for(const x of [-3,3])for(const z of [-.7,.7])box(f,steel,x,1.3,z,.12,2.6,.12)
    box(f,0x2c3440,0,2.66,0,6.6,.14,1.9);cover(t,'tram',-4,s*6.3,6.6,1.9,g.position.y+2.73)
    box(f,0xa6c7d6,0,1.45,.68,6,2.1,.05).userData.glass=true // B1245
    box(f,wood,0,.5,.45,5,.1,.45)
    sign(f,'Balti jaam',0,2.86,-.96,3.6,.5,'#163c78','#ffffff').rotation.y=Math.PI
    cyl(g,steel,9,1.6,s*5.85,.12,3.2,.12)
    box(g,0x163c78,9,3,s*5.85,.6,.6,.06)
  }
  if(late())yield
  sign(g,'TRAMM 1 · 2',9,3.65,-5.85,1.7,.45,'#163c78','#ffffff').rotation.y=Math.PI
}

// The way into Telliskivi creative city: a painted sign on Reisijate.
function* telliskivi(t){
  const g=anchor(t,'tell',0,0);if(!g)return
  for(const d of [-1,1]){
    box(g,0x2b2b31,d*3.5,2.6,0,.4,5.2,.4)
    rect(t,'tell',d*3.5,0,.4,.4,g.position.y+5.2)
  }
  box(g,0x2b2b31,0,4.7,0,7.6,1.4,.3)
  for(const [i,c] of [0xe94f37,0xf5c33b,0x3fa7d6,0x59c38f,0xa960c9].entries())box(g,c,-3+i*1.5,5.55,0,1.5,.3,.32)
  for(const s of [-1,1]){
    if(late())yield
    sign(g,'TELLISKIVI',0,4.75,s*.17,7,1.1,'#1f1f25','#ffe35c').rotation.y=s>0?0:Math.PI
  }
  if(late())yield
  sign(g,'LOOMELINNAK',0,3.9,.17,4.6,.55,'#e94f37','#ffffff')
}

export function* balta(t){
  for(const part of [station,pavilion,tracks,market,tramStop,telliskivi]){yield* part(t);yield}
}
