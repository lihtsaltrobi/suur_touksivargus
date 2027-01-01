// B2321: the trails drawn. Each tile puts its decks, its tower, its boards' stands and the marks into one sheet (old-farm-kit.js), a draw call a tile;
// the words on a board are signs of the shared atlas. Where things stand is hike-rules.js, what carries one hike-ground.js.
import {group,sign} from './art.js'
import {floors} from './clearings.js'
import {post,railing,slab} from './props-rules.js'
import {terrain,waterLevel} from './streets.js'
import {waterbed} from './sea.js'
import {classAt,BOG} from './landcover-rules.js'
import {waysBy} from './squares-rules.js'
import {nearer} from './shapes.js'
import {among} from './roadway.js'
import {late} from './build-steps.js'
import {now} from './season.js'
import {sheetMesh} from './vargamae-art.js'
import * as K from './old-farm-kit.js'
import {STAIR,carries} from './hike-rules.js'
import {decks,onDeck} from './hike-ground.js'

const W=0x9a8a70,DARK=0x6f6250,PANEL=0x3c5a3e
// The keeper of the trails is made up, as every firm of the town.
export const keeper='Metsaradade Amet'
const km=t=>(t.length/1000).toFixed(1).replace('.',',')+' km'

// One post with a painted band: the trail goes here.
function mark(s,q,y,colour,snow){s.frame(q.x,y,q.z,q.a);s.box(DARK,0,.5,0,.1,1.15,.1);s.box(colour,0,.92,0,.115,.16,.115);if(snow)s.box(K.colours.snow,0,1.1,0,.13,.06,.13)}
// A learning board: a slanted panel on two posts, low enough for a child. +z is the side one reads it from.
export function stand(s,snow){
  for(const e of [-1,1])s.box(DARK,e*.42,.36,-.14,.09,1.3,.09)
  const P=(u,v)=>[u*.56,1.02+v*.26,-.02-v*.17],o=.035
  s.quad(P(-1,-1),P(1,-1),P(1,1),P(-1,1),PANEL);s.quad(P(1,-1),P(-1,-1),P(-1,1),P(1,1),DARK,.8)
  const on=(e,u,v)=>{const [x,y,z]=P(u,v);return [x,y+e*.54,z+e*.84]},T=(u0,u1,v0,v1,c,e=o)=>s.quad(on(e,u0,v0),on(e,u1,v0),on(e,u1,v1),on(e,u0,v1),c)
  // A drawn corner and lines of words, too small to read from afar: E reads them.
  T(-.92,-.2,-.86,.3,0xd8cfae);T(-.59,-.53,-.74,-.45,0x8a6a4a,.045)
  for(const v of [-.55,-.3,-.05])s.tri(on(.05,-.78+(v+.55)*.16,v),on(.05,-.34-(v+.55)*.16,v),on(.05,-.56,v+.32),0x6f8d46)
  for(let i=0;i<5;i++)T(-.1,.9-(i===4?.4:0),.22-i*.22,.3-i*.22,0xd9dccb)
  if(snow)s.box(K.colours.snow,0,1.31,-.2,1.16,.05,.1)
}
function tower(s,t,w,base,ground,snow){
  s.frame(w.x,base,w.z,w.a)
  const r=STAIR.run/2,lanes=w.lanes*STAIR.wide,end=w.flights.at(-1),foot=(u,v)=>{const [x,z]=w.to(u,v);return ground(x,z)-base-.4}
  const rail=(u0,v0,y0,u1,v1,y1)=>{
    const l=Math.hypot(u1-u0,v1-v0),n=Math.max(1,Math.round(l/1.5)),at=(f,h)=>[u0+(u1-u0)*f,y0+(y1-y0)*f+h,v0+(v1-v0)*f]
    for(const [h,q] of [[STAIR.rail,.05],[.68,.03],[.36,.03]])s.pole(W,at(0,h),at(1,h),q,4,1)
    for(let i=0;i<=n;i++)s.pole(DARK,at(i/n,-.05),at(i/n,STAIR.rail),.045,4)
  }
  const floor=(u0,u1,v0,v1,y)=>{const n=Math.round((u1-u0)/.3),d=(u1-u0)/n;for(let i=0;i<n;i++)s.box(W,u0+(i+.5)*d,y-.03,(v0+v1)/2,d-.03,.06,v1-v0,0,0,.76+.36*s.r());for(const v of [v0+.08,v1-.08])s.box(DARK,(u0+u1)/2,y-.16,v,u1-u0,.2,.12);if(snow)s.box(K.colours.snow,(u0+u1)/2,y+.02,v0+.3,u1-u0,.06,.6)}
  floor(-w.half,w.half,w.back,w.front,0)
  // The posts that carry it, from the ground to the roof or the rail.
  const top=w.top?w.floor+w.eaves:w.floor+STAIR.rail
  for(const u of [-w.half+.1,0,w.half-.1])for(const v of [w.back+.1,w.size/2-.02])s.pole(DARK,[u,foot(u,v),v],[u,u||!w.top?u?top:w.floor:top,v],.11,6)
  for(const u of [-w.half+.06,w.half-.06])s.pole(DARK,[u,foot(u,w.front),w.front-.06],[u,(w.n>1||u>0?Math.max(...w.flights.filter(f=>f.dir*u>0).map(f=>f.y1),0):0)+STAIR.rail,w.front-.06],.1,6)
  // Crossed braces under the platform.
  for(let y=.2;y<w.floor-1.2;y+=2.45)for(const e of [-1,1]){const h=Math.min(w.floor-.2,y+2.3);s.pole(W,[e*(w.half-.1),y,w.back+.1],[-e*.05,h,w.back+.1],.05,4);s.pole(W,[w.half*e-.1*e,y,w.back+.1],[w.half*e-.1*e,h,w.size/2-.05],.05,4)}
  floor(-w.half,w.half,w.back,w.size/2,w.floor)
  for(const f of w.flights){
    const [a,b]=w.laneAt(f.lane),n=Math.round(w.rise/.19),x0=-r*f.dir
    for(let i=0;i<n;i++)s.box(W,x0+f.dir*(i+.5)*STAIR.run/n,f.y0+(i+1)*w.rise/n-.03,(a+b)/2,STAIR.run/n+.04,.05,b-a-.08,0,0,.78+.34*s.r())
    for(const v of [a+.05,b-.05])for(const h of [-.16])s.pole(DARK,[x0,f.y0+h,v],[-x0,f.y1+h,v],.08,4)
    rail(x0,b-.04,f.y0,-x0,b-.04,f.y1);rail(x0,a+.04,f.y0,-x0,a+.04,f.y1)
    const u0=f.dir>0?r:-w.half,u1=f.dir>0?w.half:-r,V=w.size/2;floor(u0,u1,V,w.front,f.y1)
    const e=f.dir*(w.half-.04);rail(e,V,f.y1,e,w.front-.04,f.y1);rail(u0,w.front-.04,f.y1,u1,w.front-.04,f.y1)
    if(f!==end)rail(u0,V+.02,f.y1,u1,V+.02,f.y1);else if(w.lanes>1){const [c,d]=w.laneAt(1-f.lane);rail(f.dir*r,c,f.y1,f.dir*r,d,f.y1)}
  }
  const F=w.floor,B=w.back+.04,V=w.size/2-.02,[o0,o1]=end.dir>0?[-w.half,r]:[-r,w.half]
  rail(-w.half,B,F,w.half,B,F);for(const e of [-1,1])rail(e*(w.half-.04),B,F,e*(w.half-.04),V,F);rail(o0,V,F,o1,V,F)
  s.box(DARK,0,F+.45,w.back+.5,2.6,.08,.36);for(const e of [-1,1])s.box(DARK,e*1.05,F+.2,w.back+.5,.1,.42,.3)
  if(!w.top)return
  // The roof: four slopes of board with a wide edge.
  const y=F+w.eaves,h=w.top-y,U=w.half+.45,V0=w.back-.45,V1=w.size/2+.45,m=(V0+V1)/2,R=Math.max(.3,U-(V1-V0)/2),c=snow?K.colours.snow:0x6b6257,lift=snow?.08:0
  const p=[[-U,y+lift,V1],[U,y+lift,V1],[U,y+lift,V0],[-U,y+lift,V0]],q=[[-R,y+h,m],[R,y+h,m]]
  s.quad(p[0],p[1],q[1],q[0],c,1);s.tri(p[1],p[2],q[1],c,.84);s.quad(p[2],p[3],q[0],q[1],c,.94);s.tri(p[3],p[0],q[0],c,.88)
  s.quad(p[3],p[2],p[1],p[0],W,.6);for(const v of [w.back+.1,w.size/2-.02])s.box(DARK,0,y-.08,v,w.half*2+.3,.16,.16)
}
// What stops a walker in the tower: rails along every open side, a boarded side under the lowest flight, and the posts.
function stops(t,w,base){
  const r=STAIR.run/2,end=w.flights.at(-1),bar=(u0,v0,u1,v1,low,top)=>{const a=w.to(u0,v0),b=w.to(u1,v1);t.railings.push(railing(...a,...b,.08,base+top,base+low))}
  const level=(u0,v0,u1,v1,y)=>bar(u0,v0,u1,v1,y,y+STAIR.rail)
  for(const f of w.flights){
    const [a,b]=w.laneAt(f.lane),x0=-r*f.dir,V=w.size/2
    for(let i=0;i<4;i++)for(const v of [a+.02,b-.02]){const y=f.y0+i*w.rise/4;bar(x0+f.dir*i*STAIR.run/4,v,x0+f.dir*(i+1)*STAIR.run/4,v,f.k?y:0,y+w.rise/4+STAIR.rail)}
    // Nobody walks in under the lowest flight from its high end.
    if(!f.k)bar(f.dir*(r-.05),a,f.dir*(r-.05),b,0,f.y1-.5)
    const u0=f.dir>0?r:-w.half,u1=f.dir>0?w.half:-r,e=f.dir*w.half
    level(e,V,e,w.front,f.y1);level(u0,w.front,u1,w.front,f.y1)
    if(f!==end)level(u0,V,u1,V,f.y1);else if(w.lanes>1){const [c,d]=w.laneAt(1-f.lane);level(f.dir*r,c,f.dir*r,d,f.y1)}
  }
  const F=w.floor,V=w.size/2,[o0,o1]=end.dir>0?[-w.half,r]:[-r,w.half]
  // The lowest braces, as far as they are at the height of a body.
  if(F>1.4)for(const e of [-1,1]){const u=e*(w.half-.1),B=w.back+.1;bar(u,B,u,B+.6*(V-B),0,1.8);bar(u,B,u*.4,B,0,1.8)}
  level(-w.half,w.back,w.half,w.back,F);for(const e of [-1,1])level(e*w.half,w.back,e*w.half,V,F);level(o0,V,o1,V,F)
  for(const u of [-w.half+.1,0,w.half-.1])for(const v of [w.back+.1,V-.02]){const [x,z]=w.to(u,v);t.props.push(post(x,z,.13,base+(u?F:F-.3)))}
  for(const u of [-w.half+.06,w.half-.06]){const [x,z]=w.to(u,w.front-.06);t.props.push(post(x,z,.1,base+STAIR.rail))}
}
// Contiguous pieces as lines, so that the planks run on over their seams.
function runs(list){const out=[];for(const p of list){const l=out.at(-1),e=l?.line.at(-1);if(l&&l.half===p.half&&l.lay===p.lay&&Math.hypot(e[0]-p.x,e[1]-p.z)<.02)l.line.push([p.u,p.v]);else out.push({half:p.half,lay:p.lay,line:[[p.x,p.z],[p.u,p.v]]})}return out}

// A pine of the bog: a hundred years old and not much taller than a door. A bent stem, and needles in round tufts all the way up. far: fewer corners.
const NEEDLE=[0x5a6f3a,0x6a7a3c,0x4c6236,0x75803e],BARK=0x6e5644
export function bogPine(s,x,y,z,tall,r,snow,far=false){
  s.frame(x,y,z,r()*6.3);const lean=(r()-.5)*.4,m=[lean*.5*tall,tall*.5,(r()-.5)*.2*tall],e=[lean*tall*.4,tall*.92,m[2]*.3],w=.02+.022*tall
  s.pole(BARK,[0,-.15,0],m,w,far?3:4,.85);if(!far)s.pole(BARK,m,e,w*.65,3)
  const n=far?3:Math.round(4+Math.min(4,tall*1.3)),sides=far?4:5,wide=tall*(.2+.08*r())
  for(let i=0;i<n;i++){
    // From a third of the way up to the top, narrower above; each tuft a little off the stem.
    const f=i/(n-1),h=tall*(.34+.6*f),a=i*2.4+r(),R=i===n-1?0:wide*(1.15-.75*f)*(.7+.5*r()),q=tall*(far?.27:.2)*(1.1-.35*f)*(.8+.4*r()),sx=f<.6?m[0]*f/.6:e[0],sz=f<.6?m[2]*f/.6:e[2],c=[sx+Math.cos(a)*R,h,sz+Math.sin(a)*R],C=NEEDLE[Math.floor(r()*4)]
    if(!far&&R>.12)s.pole(BARK,[sx,h-.12*tall,sz],c,.014,3,.8)
    const P=Array.from({length:sides},(_,k)=>{const b=k*2*Math.PI/sides+a,o=q*(.8+.4*r());return [c[0]+Math.cos(b)*o,c[1]+(r()-.5)*q*.3,c[2]+Math.sin(b)*o]}),top=[c[0]+(r()-.5)*q*.4,c[1]+q*.8,c[2]],low=[c[0],c[1]-q*.45,c[2]]
    for(let k=0;k<sides;k++){const o=P[(k+1)%sides];s.tri(P[k],top,o,snow&&k%3?K.colours.snow:C,.86+.34*r());s.tri(P[k],o,low,C,.66)}
  }
}
// Pines stand in belts with open moss between them: a slow wave over the bog, 0 open to 1 thick.
const belt=(x,z)=>{const v=.5+.28*Math.sin(x/37+Math.sin(z/53)*1.7)+.28*Math.sin(z/29+Math.sin(x/61)*2.1);return Math.max(0,Math.min(1,v))}
// The pines of the bog's cells on this tile, fewer and plainer far from the trail, in its sheet: no draw call of their own.
function* pines(t,s,ground,snow){
  for(let j=0;j<30;j++)for(let i=0;i<30;i++){
    if(+t.cover?.[j*30+i]!==BOG)continue
    const X=t.x-150+i*10,Z=t.z-150+j*10,r=K.random((X*7919^Z*104729)>>>0||1);r();r()
    const close=nearTrail(t,X+5,Z+5,75),thick=belt(X,Z),n=Math.floor((close?2.6:1.5)*thick+r())
    for(let k=0;k<n;k++){
      const x=X+.5+9*r(),z=Z+.5+9*r(),tall=.7+(.8+2.1*thick)*r()
      if(waterbed(t,x,z)||waterbed(t,x+.9,z)||waterbed(t,x-.9,z)||among(t.keep,x,z)||waysBy(t.ways,x,z).some(w=>nearer(w.line,x,z,w.width/2+1)))continue
      bogPine(s,x,ground(x,z),z,tall,r,snow,!close);if(tall>1.5)t.props.push(post(x,z,.12,ground(x,z)+tall*.8))
    }
    if(late())yield
  }
}
// Sedge along the edge of a pool near the trail, in clumps, leaning over the water. The dark wet rim under it is painted (hike-paint-rules.js).
const SEDGE=[0x74884a,0x8a9455,0x66783f],STRAW=[0xa3955c,0x8f8250,0xb0a268]
function* banks(t,s,ground,snow){
  const tones=snow||now.season==='autumn'?STRAW:SEDGE
  for(const ring of (t.ponds||[]).flat()){
    const r=K.random((Math.round(ring[0])*7919^Math.round(ring[1])*104729)>>>0||1);r();r()
    for(let k=0;k<ring.length;k+=2){
      const x0=ring[k],z0=ring[k+1],m=(k+2)%ring.length,dx=ring[m]-x0,dz=ring[m+1]-z0,l=Math.hypot(dx,dz)
      if(l<.05||!nearTrail(t,x0+dx/2,z0+dz/2,55+l/2))continue
      // Out of the water, whichever way the ring runs.
      let nx=dz/l,nz=-dx/l;if(waterbed(t,x0+dx/2+nx,z0+dz/2+nz)){nx=-nx;nz=-nz}
      for(let i=0,n=Math.max(1,Math.round(l/.55));i<n;i++){
        // Thick here, open there.
        if(r()>.25+.75*belt(x0*6,z0*6))continue
        const f=(i+r())/n,u=x0+dx*f,v=z0+dz*f,level=waterLevel(t,u-nx,v-nz)??waterLevel(t,u-nx*2.5,v-nz*2.5)??-Infinity
        // The water is cut 2 m past the tile's border: that edge is no shore.
        if(Math.abs(u-t.x)>150||Math.abs(v-t.z)>150||onDeck(t,u,v)||waysBy(t.ways||[],u,v).some(w=>nearer(w.line,u,v,w.width/2+.5)))continue
        // Where the ground comes up through the water.
        let a=-2.4,b=2.4;if(ground(u+nx*b,v+nz*b)<level||ground(u+nx*a,v+nz*a)>level)a=b=0
        for(let q=0;q<5&&b>a;q++){const c=(a+b)/2;if(ground(u+nx*c,v+nz*c)<level)a=c;else b=c}
        const c=(a+b)/2-.1+.6*r(),X=u+nx*c,Z=v+nz*c,y=Math.max(ground(X,Z),level-.1)-.03,lean=Math.atan2(-nz,-nx);s.frame()
        for(let q=0,m=5+Math.floor(r()*4);q<m;q++){
          const g=lean+(r()-.5)*3.6,h=(snow?.22:.3)+.34*r(),L=.08+.24*r(),U=Math.cos(g),V=Math.sin(g),e=X+(r()-.5)*.3,o=Z+(r()-.5)*.3,w=.014,A=[e-V*w,y,o+U*w],B=[e+V*w,y,o-U*w],D=[e+U*L,y+h,o+V*L],C=tones[q%3],kk=.8+.4*r()
          s.tri(A,B,D,C,kk);s.tri(B,A,D,C,kk*.85)
        }
      }
      if(late())yield
    }
  }
}
const nearTrail=(t,x,z,d)=>t.hikes.trails.some(q=>q.near(x,z).d<d)

floors.push(function* rajad(t){
  const h=t.hikes;if(!h)return
  const s=new K.Sheet(),ground=(x,z)=>terrain(t,x,z),snow=now.season==='winter',d=decks(t),owns=(x,z)=>x>=t.x-150&&x<t.x+150&&z>=t.z-150&&z<t.z+150
  // What the map has there as scrub is heather and pines of ours.
  if(h.bog)t.details=t.details.filter(q=>q[0]!=='shrub'&&q[0]!=='tree'||classAt(t.cover,t.x-150,t.z-150,q[1],q[2])!==BOG)
  const top=(x,z)=>(d&&carries(d,x,z))??ground(x,z),foot=q=>top(q.x,q.z)
  if(d){
    for(const p of d.list)for(let a=0;a<p.l;a+=1.6)t.keep.push([p.x+p.dx*a,p.z+p.dz*a,p.half+.9])
    const mine=d.list.filter(p=>owns((p.x+p.u)/2,(p.z+p.v)/2))
    for(const l of runs(mine)){
      // In lengths, so that one long deck is not one long step of the build.
      for(let i=0;i<l.line.length-1;i+=8){K.boardwalk(s,l.line.slice(i,i+9),ground,0,{wide:l.half*2,lay:l.lay,top,snow,tone:W});if(late())yield}
    }
    for(const {w,y} of d.bases){
      for(let u=-w.half;u<=w.half;u+=2)for(let v=w.back;v<=w.front;v+=2)t.keep.push([...w.to(u,v),2.4])
      if(owns(w.x,w.z)){s.frame();tower(s,t,w,y,ground,snow);stops(t,w,y);if(late())yield}
    }
  }
  for(const trail of h.trails){
    for(const q of trail.marks)if(owns(q.x,q.z)){const y=ground(q.x,q.z);mark(s,q,y,trail.mark.colour,snow);t.props.push(post(q.x,q.z,.07,y+1.1));t.keep.push([q.x,q.z,.8])}
    for(const b of trail.boards)if(owns(b.x,b.z)){
      // On a deck the board stands at the deck's height, its posts reach down.
      const deck=trail.kindAt(b.on)==='boards',y=deck?top(trail.place(b.on).x,trail.place(b.on).z):ground(b.x,b.z)
      s.frame(b.x,y,b.z,b.a);stand(s,snow);if(deck)for(const e of [-1,1])s.box(DARK,e*.42,-.55,-.14,.09,.9,.09)
      const g=group(t.g,b.x,y,b.z,b.a),m=sign(g,b.title,0,1.235,-.125,1,.085,'#3c5a3e','#ffffff');m.rotation.x=-.58
      t.props.push(slab(b.x,b.z,1,.2,y+1.3,b.a));t.keep.push([b.x,b.z,1.5])
    }
    const q=trail.head
    if(owns(q.x,q.z)){
      const y=ground(q.x,q.z);s.frame(q.x,y,q.z,q.a)
      for(const e of [-1,1])s.pole(DARK,[e*1.25,-.3,0],[e*1.25,2.45,0],.08,6)
      s.box(PANEL,0,1.55,0,2.4,1.3,.06);for(const e of [-1,1])s.box(snow?K.colours.snow:0x6b6257,0,2.5,e*.2,2.9,.05,.5,0,0,1,0);s.box(DARK,0,2.44,0,2.8,.08,.12)
      const g=group(t.g,q.x,y,q.z,q.a),w=q=>Math.min(2.25,q.length*.13+.2)
      sign(g,trail.name,0,1.95,.04,w(trail.name),.27,'#3c5a3e','#ffffff');sign(g,km(trail)+(trail.round?' · ring':' · ühe otsa pikkus'),0,1.6,.04,1.9,.19,'#3c5a3e','#f2e3b0')
      sign(g,trail.rule||'Püsi laudteel. Raba paraneb aeglaselt.',0,1.3,.04,2.2,.16,'#3c5a3e','#ffffff');sign(g,keeper,0,1.03,.04,1.2,.13,'#3c5a3e','#cfd8c4')
      t.props.push(slab(q.x,q.z,2.6,.2,y+2.4,q.a));t.keep.push([q.x,q.z,2.2])
    }
    if(late())yield
  }
  if(h.bog){yield* banks(t,s,ground,snow);yield* pines(t,s,ground,snow)}
  if(s.at.length)sheetMesh(s,t.g,'Matkarada')
})
