// B2090: how the two big projects look, step by step (project-rules.js stepOf): the hoarding and the pit, the frame under its crane, the walls, the
// facade, and the house or harbour that is open. Everything that stands still is gathered into a few draws (batch), the crane's arm is one more.
// Each builder also says what stops a body: `block` for what one walks into, `floor` for what one walks on. u, v: project-rules.js at().
import {group,box,cyl,orb,spire,lit,sign,batch,bake} from './art.js'
import {LAMP,ROOM,SIGN} from './lit-rules.js'

const concrete=0xa9aaa5,raw=0x8d8f8c,steel=0x4b545c,dark=0x20262b,yellow=0xffca28,wood=0xa8794a,earth=0x6b5138,mud=0x4a3a2a,white=0xeef0ec,red=0xc9473b,blue=0x2f5f86,orange=0xe08a2e
export const storey=3.1,base=.3,lobby=4.2
export const levelOf=i=>base+(i>0?lobby+(i-1)*storey:0) // the floor of the i-th storey over the plot
const W=20,D=16
// A hoarding of whole panels from (u0,v0) to (u1,v1) along one of the two axes. low(u,v): the ground there.
function fence(o,u0,v0,u1,v1){
  const long=Math.hypot(u1-u0,v1-v0),n=Math.max(1,Math.round(long/4)),along=u1!==u0
  for(let i=0;i<n;i++){
    const f=(i+.5)/n,u=u0+(u1-u0)*f,v=v0+(v1-v0)*f,w=long/n,y=o.low(u,v)
    box(o.g,i%2?0x3d6f96:0x376689,u,y+1.05,v,along?w-.06:.1,2.1,along?.1:w-.06);box(o.g,i%4===1?yellow:white,u,y+1.72,v,along?w-.06:.13,.24,along?.13:w-.06)
    box(o.g,steel,u-(along?w/2:0),y+1.1,v-(along?0:w/2),.14,2.3,.14)
    o.block(u,v,along?w:.16,along?.16:w,y+2.1)
  }
}
// The way in, shut with a boom, the board beside it and the site's hut. dir: which way out is.
function gate(o,u,v,dir){
  const y=o.low(u,v);for(const d of [-2.6,2.6]){box(o.g,yellow,u+d,y+1.3,v,.3,2.6,.3);lit(o.g,0xffb347,LAMP,u+d,y+2.7,v,.18,.16,.18);o.block(u+d,v,.34,.34,y+2.6)}
  for(let i=0;i<7;i++)box(o.g,i%2?white:red,u-2.2+i*.72,y+1.02,v,.72,.13,.1);o.block(u,v,5,.14,y+1.1)
  const hu=u+7.4,hv=v-dir*3.4,h=o.low(hu,hv)
  box(o.g,0xd8dcd6,hu,h+1.35,hv,5.4,2.5,2.4);box(o.g,steel,hu,h+2.66,hv,5.6,.12,2.6);box(o.g,dark,hu-1.6,h+1.15,hv+dir*1.21,.95,2,.04);lit(o.g,0xbfd9e6,ROOM,hu+.9,h+1.65,hv+dir*1.22,1.7,.9,.03);o.block(hu,hv,5.4,2.4,h+2.7)
}
export function board(o,u,v,dir,title,line,posts=true){
  const y=o.low(u,v)
  if(posts)for(const d of [-1.9,1.9]){box(o.g,steel,u+d,y+1.6,v,.12,3.2,.12);o.block(u+d,v,.2,.2,y+3)}
  box(o.g,0x173a52,u,y+2.75,v+dir*.09,4.6,1.7,.08);box(o.g,yellow,u,y+3.63,v+dir*.09,4.7,.08,.12)
  const turned=(m)=>{if(dir<0)m.rotation.y=Math.PI;return m}
  turned(sign(o.g,title,u,y+3.05,v+dir*.15,4.3,.62,'#173a52','#ffffff'));turned(sign(o.g,line,u,y+2.3,v+dir*.15,4.3,.4,'#173a52','#ffca28'))
}
function mast(o,u,v,top){
  const y=o.low(u,v),n=Math.ceil((top-y)/3)
  box(o.g,concrete,u,y+.3,v,3.2,.7,3.2);o.block(u,v,3.2,3.2,y+.66)
  for(const a of [-.62,.62])for(const b of [-.62,.62])box(o.g,yellow,u+a,(top+y)/2,v+b,.14,top-y,.14)
  for(let i=0;i<n;i++){const h=y+(i+.5)*(top-y)/n;for(const s of [-1,1]){box(o.g,orange,u+s*.62,h,v,.06,.08,1.3);box(o.g,orange,u,h+.8,v+s*.62,1.3,.08,.06);const b=box(o.g,yellow,u,h,v+s*.62,.07,3.1,.07);b.rotation.z=s*.38}}
  o.block(u,v,1.5,1.5,top)
  // The arm turns by itself high over everybody: one draw.
  const g=group(o.moving,u,top,v);g.name='Kraana'
  box(g,yellow,0,.8,0,1.5,1.6,1.5);box(g,0xbfd9e6,.95,.6,.6,.9,1.3,.9);box(g,yellow,0,3.2,0,.3,3.4,.3)
  for(const s of [-.4,.4])box(g,yellow,10,1.75,s,22,.14,.12);box(g,yellow,10,2.55,0,22,.12,.12);for(let i=0;i<11;i++){const b=box(g,orange,i*2,2.15,0,.07,1.05,.07);b.rotation.z=i%2?.6:-.6}
  box(g,yellow,-4.4,1.75,0,7,.2,.9);box(g,concrete,-7,1.2,0,1.8,1.7,1.3);const t=box(g,dark,9.5,3.6,0,19.4,.06,.06);t.rotation.z=-.11
  box(g,dark,15,-2.2,0,.05,7.6,.05);box(g,red,15,-6.1,0,.5,.5,.5);box(g,wood,15,-6.9,0,2.6,.5,.7)
  bake(g,'project-crane');o.arm=g
}
function digger(o,u,v,a){
  const y=o.low(u,v),g=group(o.g,u,y,v,a)
  for(const s of [-1,1])box(g,dark,0,.45,s*1.05,3.6,.85,.55);box(g,yellow,0,1.35,0,2.6,.9,2.1);box(g,yellow,.55,2.2,-.45,1.2,1.2,1);box(g,0xbfd9e6,.98,2.3,-.45,.4,.8,.9)
  const b=box(g,yellow,2.7,2.6,.4,3.6,.36,.36);b.rotation.z=.5;const c=box(g,yellow,4.8,2.3,.4,.32,2.6,.32);c.rotation.z=.28;box(g,dark,4.4,.95,.4,.9,.7,1)
  o.block(u,v,4,4,y+2.6);o.block(u+4.4*Math.cos(a)+.4*Math.sin(a),v-4.4*Math.sin(a)+.4*Math.cos(a),1.5,1.5,y+1.7)
}

// ---- The tower house.
function windows(o,i,q){
  const y=levelOf(i),h=i?storey:lobby,glow=q.at==='earn',fine=q.fine
  const face=(n,w,put)=>{
    for(let j=0;j<n;j++){
      const c=(j-(n-1)/2)*w,wide=fine?w-.16:w*.62,high=fine||!i?h-.55:1.75,home=glow&&(i*7+j*3+n)%5!==0
      put(c,y+(fine||!i?h/2:h/2+.1),wide,high,home,fine?(i+j)%3?0x7fb4cf:0x9fcadd:0x8fb3c4)
    }
  }
  const pane=(u,yy,v,w,h2,d,on,c)=>on?lit(o.g,c,ROOM,u,yy,v,w,h2,d):box(o.g,c,u,yy,v,w,h2,d)
  for(const s of [-1,1]){
    face(6,W/6,(c,yy,w,h2,on,t)=>pane(c,yy,s*(D/2+.06),w,h2,.08,on,t))
    face(5,D/5,(c,yy,w,h2,on,t)=>pane(s*(W/2+.06),yy,c,.08,h2,w,on,t))
  }
  // The slab's edge between the storeys, and what the facade is made of.
  if(fine){box(o.g,white,0,y+h-.12,0,W+.5,.24,D+.5);for(const s of [-1,1])for(const d of [-1,1])box(o.g,white,s*(W/2+.1),y+h/2,d*(D/2+.1),.34,h,.34)}
  else{
    box(o.g,i%4===3?0xd9a441:0xe9dfc8,0,y+h/2,0,W+.06,h,D+.06)
    if(i)for(const s of [-1,1])box(o.g,wood,s*(W/2-1.5),y+h/2,D/2+.1,1.1,h-.1,.1)
  }
  if(i>1&&i%2===0&&i<q.units-1)for(const c of fine?[-5,5]:[-5,0,5]){box(o.g,concrete,c,y+.02,D/2+.75,2.9,.14,1.3);box(o.g,fine?0xbfd9e6:steel,c,y+.6,D/2+1.38,2.9,1,.05)}
}
export function tower(o,q,k){
  const {g,low}=o,top=levelOf(q.units),site=['permit','pit','frame','facade','down'].includes(q.at),gu=k.gate.u,F=22
  if(q.at==='raise')return board(o,gu-6,F,1,q.name,'Siia tuleb tornmaja · otsime osanikke')
  if(site){
    fence(o,-F,-F,F,-F);fence(o,-F,-F,-F,F);fence(o,F,-F,F,F);fence(o,-F,F,gu-2.6,F);fence(o,gu+2.6,F,F,F);gate(o,gu,F,1);board(o,gu-7.4,F,1,q.name,q.at==='down'?'Krunt vabaneb peagi':'Ehitavad osanikud ise',false)
  }
  if(q.at==='permit'){
    // Surveyor's pegs and a tripod: the work has not begun yet.
    for(const a of [-1,1])for(const b of [-1,1]){const u=a*W/2,v=b*D/2,y=low(u,v);box(g,red,u,y+.5,v,.08,1,.08);box(g,white,u,y+.95,v,.3,.16,.03)}
    const y=low(3,12);for(const a of [0,2.1,4.2]){const l=box(g,yellow,3+Math.cos(a)*.3,y+.7,12+Math.sin(a)*.3,.05,1.5,.05);l.rotation.set(Math.sin(a)*.35,0,-Math.cos(a)*.35)}box(g,orange,3,y+1.5,12,.3,.28,.3)
  }
  if(q.at==='pit'||q.at==='frame'&&q.up<3){
    // The pit: a dark bottom behind a bank of earth and sheet piles.
    box(g,mud,0,.04,0,W+3,.1,D+3);for(const s of [-1,1]){box(g,earth,0,.45,s*(D/2+2.2),W+6,1,1.7);box(g,earth,s*(W/2+2.2),.45,0,1.7,1,D+3);box(g,steel,0,.75,s*(D/2+1.4),W+3,1.5,.12);box(g,steel,s*(W/2+1.4),.75,0,.12,1.5,D+3)}
    o.wall(0,0,W+6,D+6.5,1.9) // nobody has any business down there
  }
  if(q.at==='pit'){
    for(let i=0;i<q.up*4;i++){const u=-7.5+i%6*3,v=-6+Math.floor(i/6)*4;cyl(g,concrete,u,.95,v,.7,1.9,.7)}
    digger(o,14,14.5,2.4);const s=orb(g,earth,-15,1,13,7,3.2,5);void s;o.block(-15,13,6.6,4.6,low(-15,13)+2)
    // The pile rig stands over it all.
    const u=-7.5+q.up*2.4,y=.1;box(g,yellow,u,y+.9,6.2,2.6,1.4,3);box(g,orange,u,y+7,4.4,.5,13,.5);box(g,dark,u,y+9.5,4,.9,2.2,.9);cyl(g,concrete,u,y+4.6,4,.55,7,.55)
  }
  if(q.up&&q.at!=='pit'){
    box(g,concrete,0,base/2-.6,0,W+1,base+1.2,D+1)
    const finished=q.at==='wait'||q.at==='earn'
    if(!finished){
      box(g,raw,0,levelOf(q.up)/2,-2,5,levelOf(q.up),5) // the core with the lifts
      for(let i=0;i<q.up;i++){
        const y=levelOf(i),h=i?storey:lobby;if(i<q.skin)continue
        box(g,concrete,0,y+h-.14,0,W,.28,D)
        if(i<q.walls){box(g,i%2?0xc9b58c:0xbfa97f,0,y+h/2,0,W-.3,h-.3,D-.3);for(const s of [-1,1]){for(let j=0;j<6;j++)box(g,dark,(j-2.5)*W/6,y+h/2+.1,s*(D/2-.1),2,1.6,.08);for(let j=0;j<5;j++)box(g,dark,s*(W/2-.1),y+h/2+.1,(j-2)*D/5,.08,1.6,2)}}
        else for(let a=0;a<5;a++)for(let b=0;b<4;b++)if(a===0||a===4||b===0||b===3)box(g,concrete,-W/2+.4+a*(W-.8)/4,y+h/2,-D/2+.4+b*(D-.8)/3,.5,h,.5)
        if(i===q.up-1)for(const s of [-1,1]){box(g,orange,0,y+h+.95,s*(D/2-.1),W,.06,.06);box(g,orange,s*(W/2-.1),y+h+.95,0,.06,.06,D)}
      }
    }
    for(let i=0;i<q.skin;i++)windows(o,i,q)
    // Scaffolding on the storeys that get their skin now.
    if(q.at==='facade')for(let i=Math.max(0,q.skin-1);i<Math.min(q.units,q.skin+3);i++){const y=levelOf(i);for(const s of [-1,1]){box(g,wood,0,y+.1,s*(D/2+1),W+2.4,.08,1.1);for(let j=0;j<8;j++)box(g,steel,-W/2-1+j*(W+2)/7,y+storey/2,s*(D/2+1.5),.07,storey,.07)}}
    const h=finished?top:levelOf(q.up);o.wall(0,0,W,D,h)
    if(finished){
      box(g,q.fine?white:0xcfc4aa,0,top+.45,0,W+.5,.9,D+.5);box(g,raw,-3,top+1.9,-2,7,2.4,6);box(g,steel,-3,top+5,-2,.14,5,.14);lit(g,0xff4433,LAMP,-3,top+7.6,-2,.3,.3,.3)
      // The way in under its canopy, the name over it and up on the roof.
      box(g,dark,0,base+1.35,D/2+.12,3.4,2.7,.12);lit(g,0xbfe0ee,ROOM,-.8,base+1.35,D/2+.2,1.45,2.5,.05);lit(g,0xbfe0ee,ROOM,.8,base+1.35,D/2+.2,1.45,2.5,.05)
      box(g,q.fine?white:wood,0,base+3.05,D/2+1.2,6.4,.24,2.6);lit(g,0xffe2ae,LAMP,0,base+2.9,D/2+1.3,4.6,.06,.12);for(const s of [-1,1]){cyl(g,steel,s*2.9,(base+2.95)/2,D/2+2.2,.16,base+2.95,.16);o.block(s*2.9,D/2+2.2,.24,.24,base+2.9)}
      box(g,concrete,0,base/2-.3,D/2+1.3,6.6,base+.6,2.2);o.step(0,D/2+1.3,6.6,2.2,base)
      sign(g,q.name,0,base+3.62,D/2+2.45,5.6,.8,'#173a52','#ffca28')
      box(g,dark,0,top+2.2,D/2-.5,13,2.3,.2);for(const s of [-1,1]){box(g,steel,s*5.6,top+1,D/2-1.2,.16,2,.16);sign(g,q.name,0,top+2.2,D/2-.5+s*.12,12.6,1.9,'#20262b','#ffca28').rotation.y=s<0?Math.PI:0}
      lit(g,yellow,SIGN,0,top+3.42,D/2-.5,13.2,.16,.26);lit(g,yellow,SIGN,0,top+.98,D/2-.5,13.2,.16,.26)
      // A small yard: benches, lamps, planters.
      for(const s of [-1,1]){const u=s*7.5,v=12.4,y=low(u,v);box(g,concrete,u,y+.35,v,3.4,.7,1.1);for(let j=0;j<4;j++)orb(g,j%2?0x4f8a4a:0x6aa35a,u-1.2+j*.8,y+.95,v,.9,.8,.9);o.block(u,v,3.4,1.1,y+.7);const l=s*4.6,z=low(l,13);cyl(g,steel,l,z+1.7,13,.12,3.4,.12);lit(g,0xffe2ae,LAMP,l,z+3.45,13,.34,.3,.34);o.block(l,13,.2,.2,z+3.4)}
    }
  }
  if(q.at==='frame'||q.at==='facade'||q.at==='down')mast(o,-14.5,-4,levelOf(q.units)+6)
}

// ---- The small harbour. v runs out to sea; sea: the water's height over the plot's base. The pier in q.units pieces.
export const pier={from:-4,to:40,w:3.4,ramp:7,head:26,over:1.15}
export const pieceAt=(q,i)=>pier.from+pier.ramp+(i+.5)*(pier.to-pier.from-pier.ramp)/q.units
export function harbour(o,q,k){
  const {g,low}=o,deck=o.sea+pier.over,site=['permit','pit','frame','facade','down'].includes(q.at),gu=k.gate.u,B=-22,H=18
  if(q.at==='raise')return board(o,gu-6,B,-1,q.name,'Siia tuleb sadam · otsime osanikke')
  if(site){fence(o,-H,B,gu-2.6,B);fence(o,gu+2.6,B,H,B);fence(o,-H,B,-H,-3);fence(o,H,B,H,-3);gate(o,gu,B,-1);board(o,gu-7.4,B,-1,q.name,q.at==='down'?'Rand vabaneb peagi':'Ehitavad osanikud ise',false)}
  // Buoys mark the water from the first day.
  if(site)for(const [u,v] of [[-16,16],[16,16],[-15,42],[15,42]]){cyl(g,orange,u,o.sea+.25,v,.8,.9,.8);spire(g,orange,u,o.sea+1,v,.7,.8,.7);lit(g,0xffb347,LAMP,u,o.sea+1.5,v,.16,.16,.16);o.hull(u,v,.8,.8,o.sea+1.4)}
  if(q.at==='pit'){
    // The dredger works its way out to sea; what it brings up lies on the shore.
    const v=8+q.up*5,y=o.sea;box(g,red,0,y+.3,v,7,1.3,13);box(g,dark,0,y-.1,v,7.2,.6,13.2);box(g,white,-1.4,y+2.2,v-4,3.4,2.6,3.4);lit(g,0xbfd9e6,ROOM,-1.4,y+2.6,v-2.27,2.6,1,.06);const a=box(g,yellow,1.2,y+3.4,v+4.4,.5,.5,9);a.rotation.x=.45;box(g,steel,1.2,y+5.6,v+8.2,.12,5,.12);box(g,dark,1.2,y+2.8,v+8.2,1.6,1.3,1.4)
    o.hull(0,v,7.2,13.2,y+1);for(let i=0;i<=q.up;i++){const u=-13+i*2.2,z=-9-(i%2)*1.6,h=low(u,z);orb(g,i%2?0x7d6a4c:0x6d5a40,u,h+.5,z,4,2.2,3.4);o.block(u,z,3.6,3,h+1.4)}
    digger(o,10,-10,-1.2)
  }
  const pieces=q.at==='frame'?q.up:q.at==='down'?q.up:q.at==='facade'||q.at==='wait'||q.at==='earn'?q.units:0,len=(pier.to-pier.from-pier.ramp)/q.units,plank=q.deep?0x9c8a6d:0x8f7a5c
  if(pieces){
    const shore=low(0,pier.from)+.06,run=pier.ramp,r=box(g,plank,0,(deck+shore)/2-.12,pier.from+run/2,pier.w,.24,Math.hypot(run,deck-shore));r.rotation.x=-Math.atan2(deck-shore,run)
    o.ramp(pier.from,pier.from+run,pier.w,shore,deck)
    for(let i=0;i<pieces;i++){
      const v=pieceAt(q,i);box(g,plank,0,deck-.12,v,pier.w,.24,len-.05);box(g,0x6d5b42,0,deck-.36,v,pier.w-.6,.26,len)
      for(const s of [-1,1]){cyl(g,0x55483a,s*(pier.w/2-.25),deck-1.4,v,.42,3.4,.42);if(q.deep){box(g,concrete,s*(pier.w/2+.04),deck-.55,v,.16,.9,len)}}
      o.floor(0,v,pier.w,len,deck)
    }
    if(pieces===q.units){
      const v=pier.to-1.5;box(g,plank,0,deck-.1,v,pier.head,.26,3.2);for(let i=0;i<7;i++)cyl(g,0x55483a,(i-3)*pier.head/6.4,deck-1.4,v+.9,.42,3.4,.42);o.floor(0,v,pier.head,3.2,deck+.02)
    }else if(q.at==='frame'){const v=pieceAt(q,pieces),y=o.sea;box(g,red,6.5,y+.3,v,6,1.2,9);box(g,yellow,6.5,y+1.6,v,2.6,1.6,3);box(g,orange,3,y+6,v,.45,11,.45);cyl(g,0x55483a,1.6,y+4.4,v,.45,6,.45);o.hull(6.5,v,6,9,y+.9);o.block(3,v,.6,.6,y+11)}
  }
  const u=-7,v=-12.5,w=12,d=7,y=Math.max(low(u-5,v-3),low(u+5,v-3),low(u,v+3))+.25,built=q.at==='facade'?q.skin/q.units:q.at==='wait'||q.at==='earn'?1:0,cafe=q.fine
  if(q.at==='facade'||built===1){
    box(g,concrete,u,y-.45,v,w+.6,.9,d+.6);o.wall(u,v,w,d,y+3.2)
    const wall=cafe?0x3f7f86:0xb0503c
    if(built<1){for(let i=0;i<5;i++)for(const s of [-1,1])box(g,wood,u-w/2+.2+i*(w-.4)/4,y+1.6,v+s*(d/2-.1),.24,3.2,.24);for(const s of [-1,1])box(g,wood,u,y+3.2,v+s*(d/2-.1),w,.22,.22)}
    if(built>=.25)box(g,wall,u,y+1.6*Math.min(1,built*2),v,w-.1,3.2*Math.min(1,built*2),d-.1)
    if(built>=.6){
      // A roof of two sides with its ridge along the shore.
      for(const s of [-1,1]){const r=box(g,cafe?0x2f3a40:0x5b4a3e,u,y+4.15,v+s*(d/4+.12),w+1,.2,d/2+.95);r.rotation.x=s*.5}
      for(const s of [-1,1])for(let i=0;i<4;i++)box(g,wall,u+s*(w/2-.12),y+3.4+i*.42,v,.2,.46,d-1-i*1.55)
    }
    if(built===1){
      const on=q.at==='earn',pane=(a,b,c,ww,h,dd)=>on?lit(g,0xbfd9e6,ROOM,a,b,c,ww,h,dd):box(g,0x8fb3c4,a,b,c,ww,h,dd)
      for(const i of [-4,-2,2,4])for(const s of [-1,1]){pane(u+i,y+1.75,v+s*(d/2+.02),1.3,1.25,.08);box(g,white,u+i,y+1.05,v+s*(d/2+.05),1.6,.12,.14);box(g,white,u+i,y+2.45,v+s*(d/2+.05),1.6,.12,.1)}
      box(g,white,u,y+1.15,v-d/2-.04,1.7,2.5,.12);box(g,dark,u,y+1.1,v-d/2-.1,1.3,2.3,.06);lit(g,0xffe2ae,LAMP,u,y+2.75,v-d/2-.2,.4,.2,.2)
      sign(g,q.name,u,y+3.05,v-d/2-.62,6.4,.8,'#173a52','#ffca28').rotation.y=Math.PI;box(g,0x173a52,u,y+3.05,v-d/2-.55,6.6,.95,.08)
      sign(g,q.name,u,y+3.05,v+d/2+.62,6.4,.8,'#173a52','#ffffff');box(g,0x173a52,u,y+3.05,v+d/2+.55,6.6,.95,.08)
      box(g,concrete,u,y-.45,v-d/2-1,4,.88,1.6);o.step(u,v-d/2-1,4,1.6,y)
      if(cafe){
        // Tables towards the sea and the sauna by itself with its chimney.
        for(let i=0;i<3;i++){const a=u-4+i*4,b=v+d/2+3,h=low(a,b);cyl(g,wood,a,h+.76,b,1.3,.08,1.3);cyl(g,steel,a,h+.38,b,.12,.76,.12);spire(g,i%2?yellow:0x44b7c9,a,h+2.75,b,2.6,.7,2.6);cyl(g,white,a,h+1.6,b,.08,1.7,.08);for(const s of [-1,1])cyl(g,white,a+s*1.05,h+.25,b,.45,.5,.45);o.block(a,b,2.6,1.3,h+.8)}
        const a=11,b=-9,h=low(a,b);cyl(g,wood,a,h+1.5,b,3.4,5,3.4).rotation.x=Math.PI/2;box(g,dark,a,h+1.2,b-2.52,.9,1.8,.06);cyl(g,steel,a,h+3.7,b+1,.3,1.6,.3);lit(g,0xffd9a0,ROOM,a,h+1.7,b+2.53,1,.7,.05);o.block(a,b,3.4,5,h+3)
      }else for(let i=0;i<4;i++){const a=6+i*2.2,b=-10-(i%2)*.8,h=low(a,b);box(g,[blue,red,yellow,0x4f8a4a][i],a,h+.45,b,1.7,.9,1.2);o.block(a,b,1.7,1.2,h+.9)}
      // Lamps along the pier and a small beacon at its end.
      for(let i=1;i<q.units;i+=2){const b=pieceAt(q,i);cyl(g,steel,1.5,deck+1.4,b,.1,2.8,.1);lit(g,0xffe2ae,LAMP,1.5,deck+2.85,b,.3,.26,.3);o.block(1.5,b,.14,.14,deck+2.8)}
      const a=pier.head/2-1.4,b=pier.to-1.5;for(let i=0;i<4;i++)cyl(g,i%2?white:red,a,deck+.6+i*1.1,b,1.5-i*.16,1.1,1.5-i*.16);cyl(g,dark,a,deck+4.9,b,.8,.16,.8);lit(g,0x9fffb8,LAMP,a,deck+5.3,b,.5,.6,.5);spire(g,red,a,deck+5.9,b,.9,.5,.9);o.block(a,b,1.4,1.4,deck+5)
    }
  }
  if(q.at==='facade'||q.at==='down')mast(o,13,-9,15)
  // Whoever has rented a place: three boats on each side, sails where the harbour is deep.
  if(q.at==='earn')for(let i=0;i<6;i++){
    const s=i%2?1:-1,b=10+Math.floor(i/2)*9,a=s*(pier.w/2+2.1),m=group(o.moving,a,o.sea,b,s>0?0:Math.PI),c=[white,0x2f5f86,red,white,0x3f8f7a,yellow][i]
    box(m,c,0,.35,0,2.1,.9,5);const n=box(m,c,0,.35,2.9,1.48,.9,1.48);n.rotation.y=Math.PI/4;box(m,wood,0,.82,0,1.8,.08,4.8);box(m,white,0,1.25,-.4,1.5,.8,1.9);box(m,dark,0,1.35,.58,1.3,.4,.06)
    if(q.deep){cyl(m,0xd8dcd6,0,5,.9,.1,8.4,.1);cyl(m,0xd8dcd6,0,2,-.9,.08,3.4,.08).rotation.x=Math.PI/2;box(m,white,0,2.2,-.9,.26,.3,3.2)}
    m.name='Paat';bake(m,'project-boat'+i+(q.deep?'d':''));o.boats.push(m);o.hull(a,b+s*.7,2.7,7.2,o.sea+1.7)
  }
}
export const makers={tower,harbour}
// All that stands still in one go; `moving` stays out of it.
export const gather=o=>{o.g.name='Suurprojekt';batch(o.g)}

