// B1438: the Vikerrong trains (a made-up operator) as transit vehicles for buses.js, and the inside of one car,
// built only for the car the rider is in. Outside: the Balti jaam shapes from trains-art.js. Inside, after the
// Elron Škoda and FLIRT units: 2+2 seats facing in bays with window tables, an aisle, vestibules with wide sliding
// doors, luggage racks, poles, light strips, screens with the next stop, a WC and a bike and wheelchair corner.
import {T,box,cyl,group,batch,sign,painted} from './art.js'
import {coach,farther} from './trains-art.js'
import {trainSets,car,flip,opens,floor as F,ceil,half,aisle} from './trainride-rules.js'
import {lookOf} from './train-inside-rules.js'

const glow=new T.MeshBasicMaterial({color:0xffd996}),white=new T.MeshBasicMaterial({color:0xfff6dc}),red=new T.MeshBasicMaterial({color:0xe8202a})
const lamp=new T.MeshBasicMaterial({color:0xfffbf0}),ceilingPaint=new T.MeshBasicMaterial({color:0xcfd0cc,side:T.DoubleSide}),plane=new T.PlaneGeometry()
const trim=0x9aa3ab,pole=0xf2b705,orange=0xf07c1e
// B1556: the 1st class glass partitions and the round ceiling lights.
const glass=new T.MeshLambertMaterial({color:0xd6e6ea,transparent:true,opacity:.32,depthWrite:false}),disc=new T.CircleGeometry(.075,16).rotateX(Math.PI/2),boxGeo=new T.BoxGeometry()
// The cars outside: one per section, turned so the cab of the first looks ahead (-z) and of the last back.
function outside(mode){
  const set=trainSets[mode]
  return function build(root,ref,to,i){
    const g=group(root),cab=i===0||i===set.n-1,{skin,open,lit,lamps,far}=coach(set.look,set.L,cab),body=group(g)
    body.rotation.y=flip(set,i)<0?Math.PI/2:-Math.PI/2
    const add=(geo,m)=>{const q=new T.Mesh(geo,m);q.userData.tileGeometry=false;body.add(q);return q}
    const s=add(skin,painted);s.castShadow=s.receiveShadow=true
    const panes=lit?add(lit,glow):{};panes.visible=false
    if(lamps)add(lamps,i===0?white:red)
    // B1815: the doors open on the platform side while the train stands at a station (doorway.js): the car's own mesh takes
    // that shape. side: +1 right of travel, which is the shape's larger z once turned to the front, and its smaller at the back.
    // B1840: which(n): whether the car's door n opens; the others stay shut.
    let was='',key='',on=[],side=1,lod=0
    const show=()=>{const now=lod?'far'+lod:key;if(now!==was){was=now;s.geometry=lod?far[lod-1]:key?open(side*(f<0?1:-1),on.map(z=>z*f)):skin}}
    const f=flip(set,i),places=car(set,i).doors
    const doors=(at,which)=>{side=at;on=side?places.filter((z,n)=>which(n)):[];key=on.length?side+':'+on:'';show()}
    if(far)doors.distance=d=>{lod=farther(d,lod);show()}
    // B1821: in the black over the windscreen, along its slope; the hand-built nose has it floating before it as it was.
    if(i===0&&far){const [z,y]=set.look==='skoda'?[2.17,3.54]:[1.18,3.48];sign(g,ref+'  '+to,0,y,-set.L/2+z,1.3,.24,'#101418','#ffb21e').rotation.set(.8,Math.PI,0)}
    else if(i===0)sign(g,ref+'  '+to,0,3.25,-set.L/2+.4,1.6,.26,'#101418','#ffb21e',true)
    g.userData.train={skin:s,panes,doors}
    return g
  }
}
export const trainKinds={}
// lit: whether the windows glow (trainride.js sets it from the daylight).
export const lights={on:false}
for(const mode of [16,32]){
  const set=trainSets[mode]
  trainKinds[mode]={name:'Vikerrong',title:'train',lamps:set.look==='skoda'?'skoda':'flirt',length:set.L,sections:set.n,side:0,floor:F,tag:1.9,rail:true,build:outside(mode),
    update(v){
      const at=v.wait>0?v.next-1:-1,side=at>=0?v.r.sides?.[at]??1:0
      for(const [i,part] of v.parts.entries()){const t=part.userData.train;if(!t)continue;t.panes.visible=lights.on;t.doors(side,n=>opens(v.r,at,i*2+n))}
    }}
}
// The screens every car shows: line, next stop and when. B1556: as in Elron's cars, a strip of orange LED letters on
// black hangs from the ceiling over each vestibule (material), and a white and blue screen on the end walls (info)
// also gives the speed and the temperature outside (extra).
export function screen(){
  const make=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;return {c,map,material:new T.MeshBasicMaterial({map})}}
  const led=make(512,128),board=make(512,256)
  let last='',lines='',at=0
  return {material:led.material,info:board.material,map:led.map,draw(top,main,right,extra=''){
    const key=top+main+right+extra,now=performance.now()
    // The speed changes all the time: the screen follows it twice a second.
    if(key===last||top+main+right===lines&&now-at<500)return
    last=key;lines=top+main+right;at=now
    let x=led.c.getContext('2d')
    x.fillStyle='#090909';x.fillRect(0,0,512,128)
    x.fillStyle='#ff9b21';x.font='700 21px DM, Arial';x.textBaseline='middle';x.fillText(top,12,18,488)
    x.font='800 48px DM, Arial';x.fillText(main,12,80,370)
    x.font='700 30px DM, Arial';x.textAlign='right';x.fillText(right,500,82,130);x.textAlign='left'
    led.map.needsUpdate=true
    x=board.c.getContext('2d')
    x.fillStyle='#f3f5f7';x.fillRect(0,0,512,256)
    x.fillStyle='#1d4f91';x.fillRect(0,0,512,56)
    x.fillStyle='#ffffff';x.font='700 25px DM, Arial';x.textBaseline='middle';x.fillText(top,14,29,484)
    x.fillStyle='#1d2a3a';x.font='800 46px DM, Arial';x.fillText(main,14,112,484)
    x.fillStyle='#1d4f91';x.font='700 32px DM, Arial';x.fillText(right,14,182,200)
    x.fillStyle='#1d2a3a';x.textAlign='right';x.fillText(extra,498,182,290);x.textAlign='left'
    x.fillStyle='#1d4f91';x.fillRect(0,236,512,20)
    board.map.needsUpdate=true
  }}
}
// The inside of car i of a train of this mode, in the section's own frame, and its door leaves to slide.
// display: a screen() whose materials the screens share. first: the car of a 1st class ticket (B1556).
export function inside(mode,i,display,first=false){
  const set=trainSets[mode],c=car(set,i),L=set.L,g=new T.Group(),moving=new T.Group(),leaves=[]
  const k=lookOf(first),{cloth,wall}=k,accent=k.head
  g.name='train-inside'
  const top=ceil,wx=half+.05
  // Floor, ceiling and its light strips.
  box(g,k.floor,0,F-.03,0,half*2+.1,.06,L-.3)
  box(g,k.stripe,0,F+.001,0,.7,.004,L-.6)
  // The ceiling lit evenly, as the strips light it.
  const roof=new T.Mesh(plane,ceilingPaint);roof.rotation.x=Math.PI/2;roof.position.set(0,top,0);roof.scale.set(half*2+.1,L-.3,1);moving.add(roof)
  // B1556: one long light down the middle, round lights set into the ceiling either side, and a dome camera per car.
  {const m=new T.Mesh(plane,lamp);m.rotation.x=Math.PI/2;m.position.set(0,top-.005,0);m.scale.set(.3,L-1.2,1);moving.add(m)}
  const spots=[];for(let z=-L/2+1.1;z<L/2-1;z+=1.6)for(const x of [-.78,.78])spots.push([x,z])
  const downs=new T.InstancedMesh(disc,lamp,spots.length),at=new T.Matrix4()
  spots.forEach(([x,z],n)=>downs.setMatrixAt(n,at.makeTranslation(x,top-.006,z)));moving.add(downs)
  cyl(g,0xe9eaec,.35,top-.02,0,.07,.03,.07);cyl(g,0x22262b,.35,top-.05,0,.04,.04,.04)
  // Walls: below the windows, above them, pillars between the panes, and open door gaps.
  const doorGap=d=>c.doors.some(z=>Math.abs(z-d)<.8)
  const runs=[];let from=-L/2+.15
  for(const z of c.doors){runs.push([from,z-.75]);from=z+.75}
  runs.push([from,L/2-.15])
  for(const d of [-1,1]){
    const x=d*wx
    for(const [u,v] of runs)if(v>u){
      box(g,wall,x,(F+1.55)/2,(u+v)/2,.08,1.55-F,v-u)
      box(g,trim,x-d*.05,1.56,(u+v)/2,.06,.04,v-u)
    }
    box(g,wall,x,(2.62+top)/2,0,.08,top-2.62,L-.3)
    // A pillar between the bays, so each pair of facing seats has its own window.
    const posts=new Set(c.seats.filter(q=>q.side===d&&q.window).map(q=>Math.round((q.z-q.face*.32)*100)/100))
    for(const z of posts)if(!doorGap(z))box(g,0x3b4148,x,2.09,z,.1,1.06,.16)
    // Luggage racks over the seats, with their front rail.
    for(const [u,v] of c.racks)if(v-u>.6){
      box(g,0xa9b4bd,d*(half-.22),2.66,(u+v)/2,.42,.025,v-u)
      cyl(g,0x8c959e,d*(half-.43),2.68,(u+v)/2,.04,v-u,.04).rotation.x=Math.PI/2
      // Coat hooks under the rack.
      for(let z=u+.5;z<v-.3;z+=.95)box(g,0x8c959e,d*(half-.04),2.52,z,.06,.03,.03)
    }
  }
  // Vestibules: yellow sill, poles either side of the doors, both door leaves (they slide), steps.
  for(const z of c.doors){
    box(g,0xffc72b,0,F+.002,z,half*2,.006,.08)
    for(const d of [-1,1]){
      box(g,0xffc72b,d*(half-.06),F+.003,z,.12,.006,1.5)
      for(const s of [-1,1])cyl(g,pole,d*(half-.28),(F+top)/2,z+s*.92,.045,top-F,.045)
      for(const s of [-1,1]){
        const leaf=new T.Group();leaf.position.set(d*(wx-.01),0,z+s*.37);moving.add(leaf)
        box(leaf,0xc4c9cd,0,(F+2.62)/2,0,.05,2.62-F,.72)
        box(leaf,0x3d5566,0,1.95,-s*.04,.06,1.1,.4)
        box(leaf,0x2a2e35,0,F+.9,-s*.34,.07,1.2,.04)
        leaves.push({leaf,z,s,d,n:c.doors.indexOf(z)})
      }
      // The open-door button by each door.
      box(g,0x2f9e4c,d*(wx-.06),1.55,z+.95,.03,.12,.12)
    }
    // A pole in the middle of the vestibule.
    cyl(g,pole,0,(F+top)/2,z,.045,top-F,.045)
  }
  // Seats: cushion, back with an orange headrest cover, a pedestal; tables at the window between facing seats.
  const w=(half-.32)/2
  for(const s of c.seats){
    box(g,cloth,s.x,F+.44,s.z,w-.04,.13,.46)
    box(g,cloth,s.x,F+.86,s.z-s.face*.25,w-.04,.74,.1)
    box(g,accent,s.x,F+1.17,s.z-s.face*.27,w-.1,.16,.11)
    // 1st class: orange stripes down both sides of the back.
    if(k.stripes)for(const e of [-1,1])box(g,0xd8691c,s.x+e*(w/2-.05),F+.84,s.z-s.face*.195,.018,.62,.01)
    box(g,0x2d3137,s.x,F+.2,s.z,.08,.38,.3)
    if(!s.window)box(g,0x6b7179,s.x-s.side*(w/2-.04),F+.62,s.z,.05,.06,.36)
    if(s.window&&s.face<0){
      const back=c.seats.find(q=>q.window&&q.side===s.side&&q.face>0&&q.z<s.z&&s.z-q.z<2)
      // 1st class: a big table across both seats on one leg, with a socket at the wall.
      if(back&&k.tables){
        const mid=(s.z+back.z)/2,bx=s.side*(aisle+(half-aisle)/2)
        box(g,0x3a3d42,bx,F+.74,mid,half-aisle-.12,.035,.56);cyl(g,0x6b7179,bx,F+.37,mid,.05,.74,.05)
        box(g,0x1c1f23,s.side*(half-.04),F+.8,mid,.02,.07,.12)
      }
      else if(back)box(g,0x8a8f96,s.side*(half-.18),F+.74,(s.z+back.z)/2,.34,.03,.5)
    }
    // A grab handle on the aisle corner of every seat back.
    if(!s.window)box(g,0xb9c0c7,s.x-s.side*(w/2-.06),F+1.28,s.z-s.face*.25,.05,.05,.12)
  }
  // The WC: a rounded room with a sliding door and its sign.
  if(c.wc){
    const {x,z,hx,hz}=c.wc
    box(g,0xdfe3e6,x,(F+top)/2,z,hx*2,top-F,hz*2)
    box(g,0x9aa6b0,x+hx+.01,(F+2.2)/2,z,.03,2.2-F,.9)
    box(g,0x2f9e4c,x+hx+.02,2.3,z+.52,.03,.06,.06)
    sign(g,'WC',x+hx+.025,2.45,z,.36,.22,'#1d3047','#ffffff').rotation.y=Math.PI/2
  }
  // The bike and wheelchair corner: tip-up seats along the wall, bike hooks and a floor sign.
  if(c.bikes){
    const {z0,z1}=c.bikes
    for(const d of [-1,1])for(let z=z0+.5;z<z1-.3;z+=.8){
      box(g,cloth,d*(half-.08),F+.85,z,.06,.42,.42)
      box(g,0x2d3137,d*(half-.12),F+.6,z,.08,.06,.38)
    }
    for(let z=z0+.6;z<z1-.4;z+=1.1)box(g,0x6b7179,half-.3,2.2,z,.4,.05,.05)
    sign(g,'RATAS  ·  RATASTOOL',half-.02,1.85,(z0+z1)/2,1.4,.22,'#1d3047','#ffffff').rotation.y=-Math.PI/2
    sign(g,'RATAS  ·  RATASTOOL',-half+.02,1.85,(z0+z1)/2,1.4,.22,'#1d3047','#ffffff').rotation.y=Math.PI/2
  }
  // The ends: a cab wall with its door, or the gangway to the next car with the operator's name over it.
  for(const e of [-1,1]){
    const cab=e<0?i===0:i===set.n-1,z=e<0?(cab?c.front-.12:-L/2+.12):(cab?c.back+.12:L/2-.12)
    if(cab){box(g,0x3b4148,0,(F+top)/2,z,half*2,top-F,.06);box(g,0x5d646c,0,(F+2.3)/2,z-e*.04,.8,2.3-F,.03)}
    else for(const d of [-1,1])box(g,wall,d*(half+.5)/2,(F+top)/2,z,half-.5,top-F,.08)
    if(!cab)box(g,wall,0,(2.4+top)/2,z,1.1,top-2.4,.08)
    const label=sign(g,'VIKERRONG',0,2.68,z-e*.05,.9,.16,'#f07c1e','#ffffff');if(e>0)label.rotation.y=Math.PI
    // B1556: the white and blue screen on the end wall, beside the door.
    const info=new T.Mesh(plane,display.info);info.scale.set(.62,.31,1);info.position.set(.95,2.12,z-e*.075);if(e>0)info.rotation.y=Math.PI;moving.add(info)
    box(g,0x2a2f36,.95,2.12,z-e*.05,.68,.37,.03)
  }
  // B1556: 1st class is behind glass at each vestibule: frosted panes from the wall to the aisle, a frame and the
  // brown band with its name over the aisle, facing the seats.
  if(first)for(const z of c.doors)for(const s of [-1,1]){
    const pz=z+s*.98
    for(const d of [-1,1]){
      const pane=new T.Mesh(boxGeo,glass);pane.position.set(d*(aisle+(half-aisle)/2+.02),(F+2.45)/2,pz);pane.scale.set(half-aisle-.04,2.45-F,.03);moving.add(pane)
      box(g,0x9aa1a8,d*(aisle+.03),(F+2.45)/2,pz,.05,2.45-F,.05)
    }
    box(g,0x9aa1a8,0,2.47,pz,half*2,.05,.05)
    const band=sign(g,'ESIMENE KLASS',0,2.62,pz+s*.03,1.1,.18,'#4a3426','#ffffff');if(s<0)band.rotation.y=Math.PI
  }
  batch(g)
  // Screens over each vestibule, both ways; they share the display.
  for(const z of c.doors)for(const s of [-1,1]){
    const m=new T.Mesh(plane,display.material);m.scale.set(.92,.23,1);m.position.set(0,top-.24,z+s*1.0);m.rotation.y=s>0?0:Math.PI;moving.add(m)
    box(moving,0x1c2026,0,top-.24,z+s*1.0-s*.02,.98,.28,.03)
  }
  g.add(moving)
  g.userData.leaves=leaves
  return g
}
// Door leaves at open (0 shut, 1 open) on side (+1 right); the far side stays shut.
export function slide(g,open,side,which=()=>true){
  for(const {leaf,z,s,d,n} of g.userData.leaves)leaf.position.z=z+s*(.37+(d===side&&which(n)?open*.72:0))
}
