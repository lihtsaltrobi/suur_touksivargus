// B1458: draws a street house from its landmarks.json "house" plan (townhouse-rules.js) instead of the generic block:
// each block's storeys in its own wall material and colour with the windows in their real size and rhythm, shop
// windows and awnings, an attic band, the plinth, a cornice, a flat roof behind a parapet or a hipped one with
// dormers, and the doors at their points. The windows light up at night like the generic houses' (lit-windows.js).
// Walls, plinths and roofs are a few sheets a house; doors and dormers are boxes batched with the tile.
import {T,group,box,cyl,orb,spire} from './art.js'
import {snowy} from './winter.js'
import {maskFor,glowing} from './lit-windows.js'
import {own,HOME,SHOP} from './night-rules.js'
import {roomOf,kindOf,NO_ROOM} from './room-rules.js'
import {distance} from './landmark-rules.js'
import {roofRise,inset,columnsOf,gableTop,piers,wallParts} from './townhouse-rules.js'
import {within} from './roadway.js'
import {grimy} from './grime.js'
import {wetted} from './wet.js'
import {varied} from './material-variety.js'
import {TOWNHOUSE} from './grime-rules.js'
import {paper,brief} from './paper.js'
import {late} from './build-steps.js'

const px=32,mats=new Map()
const once=(key,make)=>mats.get(key)||mats.set(key,make()).get(key)
// A seeded random per texture, so a wall looks the same in every game.
const seeded=text=>{let r=[...text].reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619),2166136261)>>>0;return ()=>(r=Math.imul(r^r>>>15,2246822507)+0x6d2b79f5>>>0)/4294967296}
const shade=(c,l)=>'#'+new T.Color(c).offsetHSL(0,0,l).getHexString()

// The wall surface of a material over w x h pixels.
function surface(g,material,c,w,h,rand){
  const rect=(col,x,y,a,b)=>{g.fillStyle=col;g.fillRect(x,y,a,b)}
  rect(c,0,0,w,h)
  if(material==='plaster')for(let i=0;i<w*h/700;i++)rect(rand()<.5?'#00000007':'#ffffff0c',rand()*w,rand()*h,3+rand()*14,2+rand()*6)
  if(material==='stone'){
    // Rubble limestone: courses of uneven blocks, each its own shade, in pale mortar.
    for(let y=0;y<h;){
      const row=6+rand()*7
      for(let x=-rand()*20;x<w;){const bw=10+rand()*18;rect(shade(c,(rand()-.5)*.09),x+1,y+1,bw-1.5,row-1.5);x+=bw}
      y+=row
    }
  }
  if(material==='brick'){
    for(let y=0,k=0;y<h;y+=4,k++){
      for(let x=k%2?-4:0;x<w;x+=8)rect(shade(c,(rand()-.5)*.06),x+.5,y+.5,7,3)
      rect('#ffffff18',0,y,w,.6)
    }
  }
  if(material==='panel'||material==='blank'){rect('#00000026',0,0,1.5,h);rect('#00000020',0,h-1.5,w,1.5);rect('#ffffff14',0,h/2,w,1)}
}
// One window: frame, glass with a lighter sky at the top, a centre post, a transom and a sill; moulded when surround.
function pane(g,light,x,y,w,h,look,lit){
  const rect=(col,a,b,c,d)=>{g.fillStyle=col;g.fillRect(a,b,c,d)},f=.09*px
  if(look.surround){rect(shade(look.trim,.02),x-.2*px,y-.2*px,w+.4*px,h+.3*px);rect(shade(look.trim,-.06),x-.32*px,y-.42*px,w+.64*px,.18*px)}
  // B1779: a round head: only what lies under its arc is painted, in the frame's, the glass's and the light's canvas alike.
  const arched=(c,r,a,b,wd,ht)=>{c.beginPath();c.moveTo(a,b+ht);c.lineTo(a,b+r);c.arc(a+r,b+r,r,Math.PI,0);c.lineTo(a+wd,b+ht);c.closePath()}
  if(look.round){
    g.fillStyle=shade(look.trim,look.surround?.02:-.03);arched(g,w/2+.28*px,x-.28*px,y-.28*px,w+.56*px,h+.28*px);g.fill()
    g.save();arched(g,w/2+f,x-f,y-f,w+2*f,h+2*f);g.clip()
    light.g.save();arched(light.g,w/2,x,y,w,h);light.g.clip()
  }
  rect(look.frame,x-f,y-f,w+2*f,h+2*f)
  const grad=g.createLinearGradient(x,y,x+w*.4,y+h)
  if(lit){grad.addColorStop(0,'#f1c27a');grad.addColorStop(1,'#9c6a3e')}else{grad.addColorStop(0,'#6f8aa3');grad.addColorStop(.45,'#2e3f50');grad.addColorStop(1,'#3b5164')}
  g.fillStyle=grad;g.fillRect(x,y,w,h)
  const bars=[[x+w/2-1.5,y,3,h],[x,y+h*.32,w,2.5]]
  for(const b of bars)rect(look.frame,...b)
  rect(shade(look.trim,.04),x-f-2,y+h+f,w+2*f+4,.1*px)
  light.pane(x,y,w,h,bars)
  if(look.round){g.restore();light.g.restore();rect(shade(look.trim,.04),x-f-2,y+h+f,w+2*f+4,.1*px)}
}
// B1245: the room behind the windows of such a wall (room-rules.js), from the same places as its picture below.
function roomBehind(look,kind,height,row){
  if(kind==='plain')return NO_ROOM
  const bay=look.bay,k=128/bay,v=128/height,q=(x,y,w,h,more)=>roomOf(kindOf(row),[x*k,w*k,y*v,h*v],{bay,storey:height,margin:0,...more})
  if(look.material==='glass')return roomOf(kindOf(row),[0,128/row[3],0,128],{perBay:row[3],cells:1,bay,storey:height,margin:0})
  if(kind==='shop'){const w=Math.min(bay-.5,bay*.82);return q((bay-w)/2,.55,w,height-1.05)}
  const [w,h]=kind==='attic'?[Math.min(1,look.window[0]),Math.min(.8,height*.45)]:look.window
  if(look.material==='ribbon')return q(0,Math.max(.15,(height-h)*.55),bay,h)
  return q((bay-w)/2,height-Math.min(.85,Math.max(.25,height-h-.35))-h,w,h)
}
// A wall texture four bays wide and one storey high: kind 'window', 'plain', 'shop' or 'attic'.
function wallMaterial(look,kind,height){
  const key=[kind,look.material,look.wall,look.frame,look.trim,look.window,look.bay,height.toFixed(2),look.surround,look.round].join('|')
  return once(key,()=>{
    const bay=look.bay*px,c=paper(Math.round(bay*4),Math.max(8,Math.round(height*px))),g=c.getContext('2d'),light=maskFor(c),w=c.width,h=c.height
    const glassy=look.material==='glass'
    const paint=()=>{
      const rand=seeded(key)
      surface(g,glassy?'plain':look.material,look.wall,w,h,rand)
      for(let i=0;i<4&&kind!=='plain';i++){
        const x0=i*bay
        if(glassy){
          // Curtain wall: glass from floor to floor in 1.5 m panes between mullions.
          const n=Math.max(1,Math.round(look.bay/1.5)),pw=bay/n
          for(let k=0;k<n;k++)pane(g,light,x0+k*pw+3,4,pw-6,h-10,{...look,surround:false,frame:'#9aa4aa'},(i+k)%7===3)
          continue
        }
        if(kind==='shop'){
          // A shop window in a dark frame under a fascia, its door in the middle bay.
          const sw=Math.min(bay-.5*px,bay*.82),top=.55*px,bottom=h-.35*px
          g.fillStyle='#2d2b29';g.fillRect(x0+(bay-sw)/2-4,top-4,sw+8,bottom-top+4)
          pane(g,light,x0+(bay-sw)/2,top,sw,bottom-top-.15*px,{...look,surround:false,frame:'#3a3633'},i%2===1)
          continue
        }
        const [ww,wh]=kind==='attic'?[Math.min(1,look.window[0]),Math.min(.8,height*.45)]:look.window
        if(look.material==='ribbon'){
          // A band of glass the whole bay wide, posts at the bay edges and in the middle.
          const top=Math.max(.15,(height-wh)*.55)*px
          g.fillStyle=look.frame;g.fillRect(x0,top-.08*px,bay,wh*px+.16*px)
          g.fillStyle='#24323e';g.fillRect(x0+2,top,bay-4,wh*px)
          const grad=g.createLinearGradient(0,top,0,top+wh*px);grad.addColorStop(0,'#7a93a8aa');grad.addColorStop(.5,'#2a3946');grad.addColorStop(1,'#3d5468aa')
          g.fillStyle=grad;g.fillRect(x0+2,top,bay-4,wh*px)
          g.fillStyle=look.frame;g.fillRect(x0+bay/2-1.5,top,3,wh*px)
          light.pane(x0+2,top,bay-4,wh*px,[[x0+bay/2-1.5,top,3,wh*px]])
          continue
        }
        // Punched windows with the sill some 0.85 m over the floor, less in a low storey.
        const sill=Math.min(.85,Math.max(.25,height-wh-.35)),y=(height-sill-wh)*px
        pane(g,light,x0+(bay-ww*px)/2,y,ww*px,wh*px,look,false)
      }
    }
    paint()
    const map=new T.CanvasTexture(c),glow=light.texture();map.wrapS=T.RepeatWrapping;map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
    brief([map,glow],()=>{light.blank();paint()}) // B1982
    const row=glassy?[.4,0,.6,Math.max(1,Math.round(look.bay/1.5))]:kind==='shop'?SHOP:HOME
    return varied(wetted(grimy(glowing(new T.MeshStandardMaterial({map,side:T.DoubleSide,roughness:look.material==='glass'?.25:.9,metalness:look.material==='glass'?.25:0}),glow,[row],[roomBehind(look,kind,height,row)],-1,{live:true,margin:0})),'building'),'building') // B1244, B1238: each townhouse its own (its group's place)
  })
}
// B1982: the plain colours are written into the corners: each was a paint and so a draw of its own, three to six a house.
const plain=kind=>once('plain'+kind,()=>{const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.85,side:T.DoubleSide});return varied(wetted(grimy(kind?snowy(m,kind):m),'building'),'building')})
const flat=(c,kind)=>once('flat'+c+kind,()=>({paint:plain(kind),tone:new T.Color(c).toArray()}))

// Quads with uv and the room each storey's windows belong to (lit-windows.js).
// B1243: and the grime of the block being drawn (grime.js): the house's ground height and the strength.
function sheet(mark){
  const pos=[],uv=[],room=[],idx=[],dirt=[],tint=[]
  let tone=null
  const put=(p,t,r)=>{pos.push(...p);uv.push(...t);room.push(r);dirt.push(mark.foot,mark.k);if(tone)tint.push(...tone)}
  return {
    // The same sheet in one plain colour (flat()).
    toned(c){return {quad:(...q)=>{tone=c;this.quad(...q)},tri:(...q)=>{tone=c;this.tri(...q)}}},
    quad(a,b,c,d,ta,tb,tc,td,r=0){const n=pos.length/3;put(a,ta,r);put(b,tb,r);put(c,tc,r);put(d,td,r);idx.push(n,n+1,n+2,n,n+2,n+3)},
    tri(a,b,c,r=0){const n=pos.length/3;put(a,[a[0]/4,a[2]/4],r);put(b,[b[0]/4,b[2]/4],r);put(c,[c[0]/4,c[2]/4],r);idx.push(n,n+1,n+2)},
    mesh(material){
      const g=new T.BufferGeometry()
      g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
      g.setAttribute('room',new T.Float32BufferAttribute(room,1));g.setAttribute('grime',new T.Float32BufferAttribute(dirt,2))
      if(tone)g.setAttribute('color',new T.Float32BufferAttribute(tint,3))
      g.setIndex(idx);g.computeVertexNormals()
      const m=new T.Mesh(g,material);m.userData.tileGeometry=true;m.castShadow=m.receiveShadow=true;return m
    },
    get empty(){return !idx.length}
  }
}
const area=l=>l.reduce((s,p,k)=>k?s+l[k-1][0]*p[1]-p[0]*l[k-1][1]:0,0)/2
const solidOf=(line,h,more)=>({line,h,minX:Math.min(...line.map(p=>p[0])),maxX:Math.max(...line.map(p=>p[0])),minZ:Math.min(...line.map(p=>p[1])),maxZ:Math.max(...line.map(p=>p[1])),...more})

export function* townhouse(t,e){ // B1982: in steps
  const [mx,mz]=e.middle,yb=Math.min(...e.outline.map(([x,z])=>t.height(x,z))),g=group(t.g,mx,yb,mz)
  g.name=e.name
  const mark={foot:yb,k:TOWNHOUSE.other},sheets=new Map(),of=m=>sheets.get(m)||sheets.set(m,sheet(mark)).get(m),take=m=>m.tone?of(m.paint).toned(m.tone):of(m)
  const L=([x,z],y)=>[x-mx,y,z-mz]
  // A strip of wall between s0 and s1 metres along the edge a→c, y0 to y1, out metres in front of it.
  const strip=(m,a,c,s0,s1,y0,y1,u0,u1,r=0,out=0,n=[0,0])=>{
    const len=Math.hypot(c[0]-a[0],c[1]-a[1]),tx=(c[0]-a[0])/len,tz=(c[1]-a[1])/len
    const P=(s,y)=>L([a[0]+tx*s+n[0]*out,a[1]+tz*s+n[1]*out],y)
    take(m).quad(P(s0,y0),P(s1,y0),P(s1,y1),P(s0,y1),[u0,0],[u1,0],[u1,1],[u0,1],r)
  }
  for(const b of e.house.blocks){
    const sign=area(b.line)>0?-1:1,H=b.h
    mark.k=b.material==='glass'?TOWNHOUSE.glass:TOWNHOUSE.other
    // Storeys from the plinth up: the ground floor, the others, then the attic band under the eaves.
    const levels=[]
    for(let j=0;j<b.floors;j++){const y0=b.plinth+(j?b.ground+(j-1)*b.storey:0);levels.push([y0,y0+(j?b.storey:b.ground),j?'window':'ground'])}
    if(b.attic)levels.push([H-b.attic,H,'attic'])
    for(let i=1;i<b.line.length;i++){
      if(late())yield
      const a=b.line[i-1],c=b.line[i],len=Math.hypot(c[0]-a[0],c[1]-a[1])
      if(len<.05)continue
      const o=b.walls.get(i-1)||{},look={...b,material:o.material||b.material,wall:o.wall||b.wall,frame:o.frame||b.frame}
      const shop=o.shop??b.shop,margin=o.margin??b.margin,nx=(c[1]-a[1])/len*-sign,nz=(a[0]-c[0])/len*-sign
      // Windows between the margins in whole bays; the rest of the wall is plain.
      let s0=margin,s1=len-margin
      if(s1-s0<look.bay*.75||len<1.6){s0=0;s1=0}
      const bays=s1>s0?Math.max(1,Math.round((s1-s0)/look.bay)):0
      for(const [y0,y1,kind] of levels){
        if(late())yield
        const r=1+Math.floor(own(a[0]+c[0]+y0*.37,a[1]+c[1])*900)
        const plainLook=kind==='attic'?{...look,wall:b.atticColour,material:'plaster'}:kind==='ground'&&b.groundWall?{...look,wall:b.groundWall,material:look.material==='ribbon'?'plaster':look.material}:look
        const plain=wallMaterial(plainLook,'plain',y1-y0),upper=kind==='window'&&(b.arch||b.upper)?{...plainLook,window:b.upper||b.window,round:!!b.arch}:plainLook
        if(late())yield // a new look is a painted sheet of its own
        if(s0>0)strip(plain,a,c,0,s0,y0,y1,0,s0/look.bay/4)
        if(s1<len||!bays)strip(plain,a,c,bays?s1:0,len,y0,y1,0,(len-(bays?s1:0))/look.bay/4)
        if(!bays)continue
        const k=kind==='ground'?(shop?'shop':'window'):kind
        strip(wallMaterial(k==='shop'?plainLook:upper,k,y1-y0),a,c,s0,s1,y0,y1,0,bays/4,r)
        if(late())yield
        // An awning over each shop window.
        if(kind==='ground'&&shop&&b.awning)for(let q=0;q<bays;q++){
          const s=s0+(q+.5)*(s1-s0)/bays,x=a[0]+(c[0]-a[0])/len*s+nx*.7,z=a[1]+(c[1]-a[1])/len*s+nz*.7
          box(g,b.awning,x-mx,y1-.35,z-mz,Math.min(look.bay*.85,(s1-s0)/bays-.3),.5,1.3).rotation.y=Math.atan2(nx,nz)
        }
      }
      // B1779: the piers between the bays: a front and two sides, from the ground to the eaves.
      for(const s of piers(s0,s1,bays,b.pilaster)){
        const w=.55,p0=Math.max(0,Math.min(len-w,s-w/2)),m=flat(b.pilasterColour||b.trim),out=.2
        // Over a door the pier starts above it.
        const door=e.house.doors.find(d=>e.house.blocks[d.block]===b&&d.edge===i-1&&Math.abs((d.x-a[0])*(c[0]-a[0])/len+(d.z-a[1])*(c[1]-a[1])/len-s)<d.w/2+w),y0=door?door.h+.3:b.plinth
        strip(m,a,c,p0,p0+w,y0,H-.3,0,0,0,out,[nx,nz])
        for(const e of [p0,p0+w]){const q=[a[0]+(c[0]-a[0])/len*e,a[1]+(c[1]-a[1])/len*e];strip(m,q,[q[0]+nx*out,q[1]+nz*out],0,out,y0,H-.3,0,0)}
      }
      // Plinth (and the ground below a slope), cornice under the eaves.
      strip(flat(b.plinthColour),a,c,0,len,-.8,Math.max(.12,b.plinth),0,0,0,.02,[nx,nz])
      if(b.cornice)strip(flat(b.trim),a,c,-.1,len+.1,H-.32,H+.02,0,0,0,b.hip?.12:.06,[nx,nz])
      if(late())yield
      if(!b.hip){
        // A parapet round the flat roof.
        strip(wallMaterial({...look,material:look.material==='glass'||look.material==='ribbon'?'panel':look.material},'plain',.55),a,c,0,len,H,H+.55,0,len/look.bay/4)
        strip(flat(b.trim),a,c,0,len,H+.5,H+.62,0,0,0,.04,[nx,nz])
      }
    }
    if(late())yield
    // The roof: slopes from an eave just outside the walls up to the flat top, or a flat roof inside the parapet.
    const roof=take(flat(b.roofColour,'roof'))
    const tri=(ring,y)=>{
      const pts=ring.slice(0,-1).map(([x,z])=>new T.Vector2(x-mx,z-mz))
      for(let [p,q,s] of T.ShapeUtils.triangulateShape(pts,[])){
        if((pts[q].x-pts[p].x)*(pts[s].y-pts[p].y)-(pts[q].y-pts[p].y)*(pts[s].x-pts[p].x)>0)[q,s]=[s,q]
        roof.tri(...[p,q,s].map(i=>[pts[i].x,y,pts[i].y]))
      }
    }
    if(b.hip){
      // The slopes stand on the roof's own ring (the plan, or the plan simplified), its eave 0.4 m out.
      const ring=b.hip.ring,eave=inset(ring,-.4)||ring,top=H+b.hip.top,inner=b.hip.inner,own=b.hip.owner,ys=area(ring)>0?-1:1
      for(let i=1;i<eave.length;i++){
        const p=L(eave[i-1],H-.3),q=L(eave[i],H-.3),r=L(inner[own[i%(eave.length-1)]],top),s=L(inner[own[i-1]],top)
        if(own[i%(eave.length-1)]===own[i-1])roof.tri(p,q,s);else roof.quad(p,q,r,s,[p[0]/4,p[2]/4],[q[0]/4,q[2]/4],[r[0]/4,r[2]/4],[s[0]/4,s[2]/4])
      }
      tri(inner,top)
      if(ring!==b.line)tri(b.line,H-.05)
      // Dormers along the longer walls, set into the slope a metre in.
      if(b.dormers&&b.hip.d>1.4)for(let i=1;i<ring.length;i++){
        const a=ring[i-1],c=ring[i],len=Math.hypot(c[0]-a[0],c[1]-a[1])
        if(len<8)continue
        const n=Math.floor((len-3)/b.dormers),tx=(c[0]-a[0])/len,tz=(c[1]-a[1])/len,nx=tz*ys,nz=-tx*ys,turn=Math.atan2(-nx,-nz)
        for(let q=0;q<n;q++){
          if(late())yield
          const s=(len-(n-1)*b.dormers)/2+q*b.dormers,x=a[0]+tx*s+nx*1.1,z=a[1]+tz*s+nz*1.1,y=H+1.1*b.hip.k
          // B1779: none where a higher block of the house stands before the slope.
          if(e.house.blocks.some(o=>o!==b&&o.h>b.h&&(within(o.line,x,z)||distance(o.line,x,z)<1)))continue
          if(b.eyes){
            // B1779: a low round dormer: the half disc of its window, a frame round it and the tin running back into the slope.
            const at=(u,v,o)=>L([x+tx*u-nx*o,z+tz*u-nz*o],y+v),arc=(R,o)=>[...Array(9)].map((_,k)=>at(-Math.cos(k/8*Math.PI)*R,Math.sin(k/8*Math.PI)*R,o))
            const cover=arc(.85,.75),back=arc(.85,-1.4),rim=arc(.85,.7),glass=arc(.62,.73),tin=take(flat(b.roofColour,'roof')),frame=take(flat(b.trim)),dark=take(flat('#2c3a47'))
            for(let k=0;k<8;k++){tin.quad(cover[k],cover[k+1],back[k+1],back[k],[0,0],[1,0],[1,1],[0,1]);frame.tri(rim[k],rim[k+1],at(0,-.02,.7));dark.tri(glass[k],glass[k+1],at(0,.02,.73))}
            continue
          }
          box(g,b.roofColour,x-mx,y+.5,z-mz,1.6,1.5,1.4).rotation.y=turn
          box(g,b.frame,x-nx*.71-mx,y+.45,z-nz*.71-mz,1.05,1,.04).rotation.y=turn
          box(g,0x2c3a47,x-nx*.73-mx,y+.45,z-nz*.73-mz,.85,.8,.04).rotation.y=turn
        }
      }
      t.solids.push(solidOf(b.line,yb+top,{roofAt:(x,z)=>yb+H+roofRise(b,within(ring,x,z)?distance(ring,x,z):0)}))
    }else{
      tri(b.line,H+.08)
      t.solids.push(solidOf(b.line,yb+H+.08))
    }
  }
  // Doors: a frame, the leaf (or the dark opening of a gate), a step up to a raised plinth and a canopy.
  for(const d of e.house.doors){
    if(late())yield
    const b=e.house.blocks[d.block],turn=Math.atan2(d.nx,d.nz),at=(out,y,w,h,dd,c)=>box(g,c,d.x+d.nx*out-mx,y,d.z+d.nz*out-mz,w,h,dd).rotation.y=turn
    at(.05,d.h/2+.05,d.w+.3,d.h+.12,.12,b.trim)
    at(.1,d.h/2,d.w,d.h,.1,d.gate?'#26221f':d.colour)
    if(!d.gate&&d.w>1.1)at(.16,d.h/2,.06,d.h-.1,.04,b.trim)
    if(b.plinth>.35&&!d.gate)at(.45,.08,d.w+.8,.16,.9,b.plinthColour)
    if(d.canopy)at(.65,d.h+.35,d.w+.9,.14,1.3,'#3b3e40')
  }
  // B1779: gables: the wall going on above the eaves under a sloped or curved top, half a metre thick, with a trim along it.
  for(const q of e.house.gables){
    if(late())yield
    const b=e.house.blocks[q.block],y0=b.h+(b.hip?0:.55),top=gableTop(q.shape,q.w,q.rise),at=(s,o,y)=>L([q.x+q.tx*s+q.nx*o,q.z+q.tz*s+q.nz*o],y)
    const face=take(wallMaterial({...b,round:false},'plain',Math.max(1,q.rise))),cap=take(flat(b.trim)),scale=b.bay*4,t=y=>(y-y0)/Math.max(1,q.rise)
    // Under a sloped roof its face stands just before the eave and starts below it, so the wall runs on up.
    const front=b.hip?.45:.03,foot=b.hip?y0-.4:y0
    for(let k=1;k<top.length;k++){
      const [s,u]=top[k-1],[v,w]=top[k]
      for(const o of [front,-.5])face.quad(at(s,o,foot),at(v,o,foot),at(v,o,y0+w),at(s,o,y0+u),[s/scale,0],[v/scale,0],[v/scale,t(y0+w)],[s/scale,t(y0+u)])
      cap.quad(at(s,front+.12,y0+u+.05),at(v,front+.12,y0+w+.05),at(v,-.6,y0+w+.05),at(s,-.6,y0+u+.05),[0,0],[1,0],[1,1],[0,1])
      // Before a pitched roof the gable has a roof of its own, running back until it meets the slope.
      if(b.hip&&q.shape==='pitch'){const r=take(flat(b.roofColour,'roof')),back=q.rise/b.hip.k,up=k===1;r.tri(at(up?s:v,-.4,y0+.02),at(0,-.4,y0+q.rise),at(0,-Math.min(back,b.hip.d+.5),y0+q.rise))}
      cap.quad(at(s,front+.12,y0+u-.25),at(v,front+.12,y0+w-.25),at(v,front+.12,y0+w+.05),at(s,front+.12,y0+u+.05),[0,0],[1,0],[1,1],[0,1])
    }
  }
  // B1607: a clock tower out of the roof: the shaft in the wall colour, a cornice, a clock face on each side and an
  // eight-sided helm with a ball on top.
  const tw=e.house.tower
  if(tw){
    const {x,z,side,h,tip,eaves,a}=tw,c=Math.cos(a),s=Math.sin(a),X=x-mx,Z=z-mz
    box(g,tw.colour,X,(eaves+h)/2,Z,side,h-eaves,side).rotation.y=a
    box(g,tw.trim,X,h-.15,Z,side+.5,.3,side+.5).rotation.y=a
    box(g,tw.trim,X,eaves+(h-eaves)*.45,Z,side+.2,.25,side+.2).rotation.y=a
    if(tw.clock)for(const [dx,dz] of [[0,1],[0,-1],[1,0],[-1,0]]){
      // The face's middle on each side, turned with the tower: local (dx,dz) to world.
      const o=side/2+.06,ox=(dx*c+dz*s)*o,oz=(-dx*s+dz*c)*o,turn=a+Math.atan2(dx,dz),y=h-side*.42
      const face=cyl(g,'#f4efe3',X+ox,y,Z+oz,side*.55,.1,side*.55);face.rotation.set(Math.PI/2,turn,0,'YXZ')
      box(g,'#2a2724',X+ox*1.01,y+side*.09,Z+oz*1.01,.08,side*.2,.04).rotation.y=turn
      box(g,'#2a2724',X+ox*1.01,y,Z+oz*1.01,side*.15,.08,.04).rotation.y=turn
    }
    spire(g,tw.helm,X,h+(tip-h-.6)/2,Z,side*.92,tip-h-.6,side*.92).rotation.y=a+Math.PI/8
    orb(g,'#c9a23c',X,tip-.3,Z,.5,.5,.5)
    const sq=[[-1,-1],[1,-1],[1,1],[-1,1],[-1,-1]].map(([u,v])=>[x+(u*c+v*s)*side/2,z+(-u*s+v*c)*side/2])
    t.solids.push(solidOf(sq,yb+h))
  }
  // B1607: a portico: a step, columns from it to the eaves, the entablature and a pediment with its two roof slopes.
  const po=e.house.portico
  if(po){
    const turn=Math.atan2(po.nx,po.nz),H=po.h,W=po.w/2+.3,D=po.depth+.2,r=Math.min(.6,po.w/po.columns/4)
    const at=(sAlong,out,y)=>L([po.x+po.tx*sAlong+po.nx*out,po.z+po.tz*sAlong+po.nz*out],y)
    const mid=(out,y,w,h,d,col)=>{const [px,,pz]=at(0,out,0);box(g,col,px,y,pz,w,h,d).rotation.y=turn}
    mid(po.depth/2,.2,po.w+.8,.4,po.depth+.6,'#b9b3a8')
    for(const [cx,cz] of columnsOf(po)){
      cyl(g,po.colour,cx-mx,(H-1.1+.4)/2,cz-mz,r*2,H-1.1-.4,r*2)
      box(g,po.colour,cx-mx,.55,cz-mz,r*2.4,.3,r*2.4).rotation.y=turn
      box(g,po.colour,cx-mx,H-1.25,cz-mz,r*2.5,.3,r*2.5).rotation.y=turn
    }
    mid(po.depth/2,H-.55,po.w+.6,1.1,D,po.colour)
    const ped=take(flat(po.colour)),roofs=take(flat(e.house.blocks[0].roofColour,'roof')),top=H+po.rise
    ped.tri(at(-W,D,H),at(W,D,H),at(0,D,top))
    roofs.quad(at(-W-.2,D+.2,H-.05),at(0,D+.2,top+.1),at(0,-.2,top+.1),at(-W-.2,-.2,H-.05),[0,0],[1,0],[1,1],[0,1])
    roofs.quad(at(W+.2,D+.2,H-.05),at(0,D+.2,top+.1),at(0,-.2,top+.1),at(W+.2,-.2,H-.05),[0,0],[1,0],[1,1],[0,1])
  }
  // B1763: its street and number go on the wall by its street (house-signs.js), clear of what is painted there.
  for(const row of t.addresses||[]){
    if(row.length<5||!row[3]||!within(e.outline,row[0],row[1]))continue
    const b=e.house.blocks.find(b=>within(b.line,row[0],row[1]))||e.house.blocks[0]
    t.numbered?.push({line:b.line,address:row,y:yb,top:yb+b.h,parts:w=>wallParts(e.house,b,w.i)})
  }
  for(const [m,s] of sheets)if(!s.empty)g.add(s.mesh(m))
}
