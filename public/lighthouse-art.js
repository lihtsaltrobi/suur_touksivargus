// B2378: the three lighthouses of Hiiumaa drawn so that one can go up in them (lighthouse-rules.js): outside after photographs (docs/hiiumaa.md), inside a winding stair.
// s: a sheet (old-farm-kit.js) in the tower's frame, v out of its door.
import * as R from './lighthouse-rules.js'
const S=R.STAIR,TURN=2*Math.PI,IN=10
const red=0xb5332b,white=0xf3f2ee,iron=0x3b3e42,stone=0xf4f3ef
const P=(q,r,y)=>[Math.sin(q)*r,y,Math.cos(q)*r]
// A band round the axis from r0 at y0 to r1 at y1 in n flat sides, seen from outside or from within; skip(i): a side left open. Side 0 faces the door.
function band(s,n,turn,r0,y0,r1,y1,colour,k=1,inside=false,skip=null){
  const e=Math.PI/n,f=1/Math.cos(e)
  for(let i=0;i<n;i++){
    if(skip?.(i))continue
    const a=turn+i*TURN/n-e,b=a+2*e,q=[P(a,r0*f,y0),P(b,r0*f,y0),P(b,r1*f,y1),P(a,r1*f,y1)];if(inside)q.reverse()
    s.quad(...q,colour,k*(.9+.12*((i*5)%3)/2))
  }
}
// A flat ring at y, seen from above or below.
function ring(s,n,turn,r0,r1,y,colour,k=1,under=false){
  const e=Math.PI/n,f=1/Math.cos(e);for(let i=0;i<n;i++){const a=turn+i*TURN/n-e,b=a+2*e,q=[P(a,r0*f,y),P(a,r1*f,y),P(b,r1*f,y),P(b,r0*f,y)];if(under)q.reverse();s.quad(...q,colour,k)}
}
const shell=(s,n,turn,rings,colour,k=1)=>{for(let i=1;i<rings.length;i++)band(s,n,turn,rings[i-1][1],rings[i-1][0],rings[i][1],rings[i][0],rings[i][2]||colour,k)}
// The rail of a gallery: bars between posts along the points, each [u, v].
function rail(s,pts,y,colour,rows=[.4,.75,1.08]){
  for(let i=0;i<pts.length;i++){const [a,b]=pts[i],[c,d]=pts[(i+1)%pts.length];s.pole(colour,[a,y,b],[a,y+1.1,b],.028,4);for(const h of rows)s.pole(colour,[a,y+h,b],[c,y+h,d],h>1?.03:.018,4)}
}
const round=(n,r,turn=0)=>Array.from({length:n},(_,i)=>{const q=turn+i*TURN/n;return [Math.sin(q)*r,Math.cos(q)*r]})
// ---- Inside: the wall, the column, the treads with their rail, the landing.
function* stair(s,w,look){
  const open=i=>i===0
  band(s,IN,0,1.82,0,1.82,2.3,look.wall,.9,true,open)
  for(let y=2.3;y<w.h-.01;y+=4)band(s,IN,0,1.82,y,1.82,Math.min(w.h,y+4),look.wall,.92,true)
  ring(s,IN,0,0,1.85,0,look.floor,.9);band(s,8,0,S.column-.06,0,S.column-.06,w.h+1.3,look.column,1)
  const n=Math.round(w.turns*S.treads),step=TURN/S.treads,h=S.rise/S.treads,hold=(k,r=1.66)=>P(S.start+k*step,r,Math.min(w.h,k*h)+.95)
  for(let k=0;k<n;k++){
    const a=S.start+k*step,b=a+step+.02,y=Math.min(w.h,(k+.75)*h),r0=.28,r1=1.8
    s.quad(P(a,r0,y),P(a,r1,y),P(b,r1,y),P(b,r0,y),look.tread,.95+.1*(k%2))
    s.quad(P(a,r1,y-.07),P(a,r1,y),P(a,r0,y),P(a,r0,y-.07),look.edge,1)
    s.quad(P(b,r0,y-.05),P(b,r1,y-.05),P(a,r1,y-.05),P(a,r0,y-.05),look.tread,.55)
    if(k%2===0)s.pole(look.rail,hold(k),hold(Math.min(n,k+2)),.032,5)
    if(k%60===59)yield
  }
  // The landing: a sector of floor, a low rail where the stair comes up.
  const from=S.start+w.turns*TURN,m=8,wide=S.land*TURN
  for(let i=0;i<m;i++){const a=from+wide*i/m,b=from+wide*(i+1)/m;s.quad(P(a,.28,w.h),P(a,1.84,w.h),P(b,1.84,w.h),P(b,.28,w.h),look.tread,1);s.quad(P(b,.28,w.h-.08),P(b,1.84,w.h-.08),P(a,1.84,w.h-.08),P(a,.28,w.h-.08),look.tread,.6)}
  for(const y of [.5,1])s.pole(look.rail,P(from+wide,.3,w.h+y),P(from+wide,1.78,w.h+y),.03,5)
}
// The way in from the door: floor, walls and ceiling from the stair's wall out to v1.
function way(s,v1,wall,floor,low=.6){
  const e=.585,v0=1.72
  s.quad([-e,0,v0],[-e,0,v1],[e,0,v1],[e,0,v0],floor,.9);s.quad([-e,2.3,v1],[-e,2.3,v0],[e,2.3,v0],[e,2.3,v1],wall,.75)
  s.quad([-e,0,v1],[-e,0,v0],[-e,2.3,v0],[-e,2.3,v1],wall,.85);s.quad([e,0,v0],[e,0,v1],[e,2.3,v1],[e,2.3,v0],wall,.85)
  s.quad([-e-.25,-low,v1],[e+.25,-low,v1],[e+.25,0,v1],[-e-.25,0,v1],0x9d9686,1)
}
// The lantern's house over the landing: a low wall, panes between thin bars, a cap; open on one side to the gallery.
function lantern(s,w,o){
  const g=R.gate(w),r=w.lamp,y=w.h,n=IN,wide=r*Math.tan(Math.PI/n),open=i=>i===0,sill=o.sill
  band(s,n,g,r,y,r,y+sill,o.wall,1,false,open);band(s,n,g,1.83,y,1.83,y+sill,o.inner,.9,true,open)
  ring(s,n,g,1.83,r,y+sill,o.wall,1)
  band(s,n,g,r,y+o.top-.25,r,y+o.top,o.wall,1);band(s,n,g,1.83,y+o.top-.25,1.83,y+o.top,o.inner,.9,true)
  if(sill>2.2){const q=P(g,1,0),at=(l,d,h)=>[q[0]*d+q[2]*l,y+h,q[2]*d-q[0]*l];s.quad(at(-wide,r+.01,2.15),at(wide,r+.01,2.15),at(wide,r+.01,sill),at(-wide,r+.01,sill),o.wall,1)}
  for(let i=0;i<n;i++){const a=g+(i+.5)*TURN/n,f=1/Math.cos(Math.PI/n);s.pole(o.bars,P(a,(r-.05)*f,y+(i===0||i===n-1?0:sill)),P(a,(r-.05)*f,y+o.top-.2),.05,4);if(i<n-1&&o.top-sill>1)s.pole(o.bars,P(a,(r-.05)*f,y+(sill+o.top)/2),P(a+TURN/n,(r-.05)*f,y+(sill+o.top)/2),.025,4)}
  const dome=o.dome;for(let i=1;i<dome.length;i++)band(s,n,g,dome[i-1][1],y+dome[i-1][0],Math.max(.01,dome[i][1]),y+dome[i][0],o.cap,1.04);ring(s,n,g,0,dome[0][1],y+dome[0][0],o.cap,.6,true)
  const e=dome.at(-1)[0];if(o.ball)s.lathe(o.cap,0,0,[[y+e-.1,.05],[y+e+.05,.28],[y+e+.3,.38],[y+e+.55,.28],[y+e+.7,.05]],8);s.pole(iron,[0,y+e,0],[0,y+e+1.5,0],.03,4)
  // The lens on the column.
  s.lathe(0xb9cdd2,0,0,[[y+1.3,.3],[y+1.5,.42],[y+1.75,.2]],8)
}
const windows=(s,w,at,list,colour)=>{for(const [q,y,wide=.5,high=.9] of list){const r=at(y+high/2)*1.015;s.box(colour,Math.sin(q)*r,y+high/2,Math.cos(q)*r,wide,high,.14,q)}}
const mix=(rings,y)=>{for(let i=1;i<rings.length;i++)if(y<=rings[i][0]){const [a,b]=[rings[i-1],rings[i]],k=(y-a[0])/(b[0]-a[0]||1);return a[1]+(b[1]-a[1])*k}return rings.at(-1)[1]}
// A round tower's outside with the door left open.
function hull(s,n,rings,colour,door){
  band(s,n,0,rings[0][1]+.15,-door.low,rings[0][1]+.15,0,door.foot,1)
  ring(s,n,0,rings[0][1]-.1,rings[0][1]+.15,0,door.foot,1.05)
  const all=[...rings];if(!all.some(r=>r[0]===2.4)){all.push([2.4,mix(rings,2.4)]);all.sort((a,b)=>a[0]-b[0])}
  for(let i=1;i<all.length;i++)band(s,n,0,all[i-1][1],all[i-1][0],all[i][1],all[i][0],all[i][2]||colour,1,false,all[i][0]<=2.4?j=>j===0:null)
  const r=rings[0][1],wide=r*Math.tan(Math.PI/n)
  for(const e of [-1,1])s.box(door.frame,e*(.585+wide+.14)/2,1.2,r-.2,wide+.14-.585,2.4,.62)
  s.box(door.frame,0,2.46,r-.2,wide*2+.3,.34,.62)
  // Its leaf, folded back against the wall.
  s.box(door.leaf,-.7,1.1,r+.62,.07,2.1,1,0)
}
const draw={
  *ristna(s,w,low){
    const rings=[[0,3.05],[.8,2.75],[2.4,2.45],[4.5,2.22],[8,2.1],[19.6,2.05],[20.2,2.15],[21.2,2.72],[23.7,2.72],[24,2.95]],at=y=>mix(rings,y)
    hull(s,16,rings,red,{low,foot:0x9a958a,frame:0x8f2620,leaf:0x3b3e42})
    // Upright ribs and the rings that hold them: a tower of riveted plates from the Eiffel works.
    for(let i=0;i<8;i++){const q=(i+.5)*TURN/8;for(let k=0,l=[0,.8,2.4,4.5,8,12,16,20.2];k<l.length-1;k++){const a=l[k],b=l[k+1],r0=at(a),r1=at(b),out=.3,c=[[-.07,r0-.1],[-.07,r0+out],[.07,r0+out],[.07,r0-.1]],d=[[-.07,r1-.1],[-.07,r1+out],[.07,r1+out],[.07,r1-.1]],v=([o,r],y)=>[Math.sin(q)*r+Math.cos(q)*o,y,Math.cos(q)*r-Math.sin(q)*o];for(let j=0;j<3;j++)s.quad(v(c[j+1],a),v(c[j],a),v(d[j],b),v(d[j+1],b),red,j===1?1.06:.84)}}
    for(const y of [4.5,8,12,16,20.2]){const r=at(y)+.32;band(s,16,0,r,y-.09,r,y+.09,red,1.08);ring(s,16,0,r-.35,r,y+.09,red,1.12);ring(s,16,0,r-.35,r,y-.09,red,.7,true)}
    // The round arches under the gallery.
    for(let i=0;i<16;i++){const q=i*TURN/16;s.box(0x7c1f1a,Math.sin(q)*2.73,22.5,Math.cos(q)*2.73,.5,1.5,.05,q)}
    windows(s,w,at,[[0,6],[2.2,10],[4.4,14],[1.1,17.6],[Math.PI,6.2],[Math.PI,13.6]],0x2b2a2c)
    yield
    way(s,w.hull,0xdedbd2,0x6a6863,low);yield* stair(s,w,{wall:0xeceae4,floor:0x6a6863,column:0xf0eee8,tread:0x34353a,edge:0xb8b6b0,rail:0xc0392f})
    const y=w.h;ring(s,16,0,1.9,w.rim,y,0x8a2a24,1);ring(s,16,0,2.7,w.rim,y-.16,red,.65,true);band(s,16,0,w.rim,y-.16,w.rim,y,red,1.05);rail(s,round(16,w.rim-.06),y,red)
    lantern(s,w,{wall:red,inner:0xe8e5dc,sill:1.05,top:3,bars:0xd8d6cf,cap:0xe9e7df,dome:[[2.95,2.2],[3.3,2.05],[3.9,1.5],[4.3,.75],[4.45,.25]]})
  },
  *tahkuna(s,w,low){
    const rings=[[0,3.6],[1,3.5],[2.4,3.42],[10,3.05],[20,2.6],[30,2.18],[32.5,2.1],[33,2.42],[35.8,2.42],[36.5,2.9],[37,3.3]],at=y=>mix(rings,y)
    hull(s,16,rings,white,{low,foot:0xb9b2a0,frame:0xd9d6cc,leaf:0x5a5f61})
    for(let y=3.4;y<32;y+=2.9)band(s,16,0,at(y)+.03,y-.05,at(y)+.03,y+.05,white,.84) // where the plates are bolted
    band(s,16,0,2.5,32.95,2.5,33.15,white,1.05);windows(s,w,at,[[0,7],[0,15],[0,23],[2.1,11],[2.1,19],[2.1,27],[4.2,7],[4.2,15],[4.2,23],...Array.from({length:8},(_,i)=>[i*TURN/8,34,.5,.95])],0x2f3438)
    yield
    way(s,w.hull,0xdedbd2,0x77746c,low);yield* stair(s,w,{wall:0xe6e4dd,floor:0x77746c,column:0xe9e7e0,tread:0x6b7275,edge:0x9aa0a2,rail:0x54595c})
    const y=w.h;ring(s,16,0,1.9,w.rim,y,0xa9a79f,1);band(s,16,0,w.rim,y-.02,w.rim,y+.04,white,1);rail(s,round(20,w.rim-.06),y,0xd7d5cd,[.22,.45,.68,1.08])
    lantern(s,w,{wall:0xd9d9d4,inner:0xeae8e1,sill:2.3,top:4.3,bars:0xc9c9c4,cap:0xa8352d,ball:true,dome:[[4.25,2.3],[4.5,2.25],[5.2,1.95],[5.8,1.35],[6.15,.6],[6.25,.15]]})
  },
  *kopu(s,w,low){
    const H=w.h,c=stone,half=y=>4-.3*y/H,top=19.8,far=y=>11.4-(11.4-4)*y/top,wide=y=>2.7-.95*y/top
    // The square tower: four sides, the south one open at the door.
    const side=(q,a,b,c0,d,colour,k)=>{const f=([l,y,o])=>[Math.sin(q)*o+Math.cos(q)*l,y,Math.cos(q)*o-Math.sin(q)*l];s.quad(f(a),f(b),f(c0),f(d),colour,k)}
    for(let i=0;i<4;i++){
      const q=i*Math.PI/2,k=i%2?.95:1;let y0=-low
      for(let y=3;y0<H;y=Math.min(H,y+4)){const a=half(y0),b=half(y);side(q,[-a,y0,a],[a,y0,a],[b,y,b],[-b,y,b],c,k);y0=y}
      // A buttress: a long back of its own, two flanks.
      const F=(y,e)=>[e*wide(y),y,far(y)],I=(y,e)=>[e*wide(y),y,half(y)-.2],cuts=[-low,0,2.4,8,14,top]
      for(let j=1;j<cuts.length;j++){const a=cuts[j-1],b=cuts[j];
        if(i===0&&j===2){for(const e of [-1,1]){const l=[[e*.585,a,far(a)],F(a,e),F(b,e),[e*.585,b,far(b)]];if(e<0)l.reverse();side(q,...l,c,1.02)}}
        else side(q,F(a,-1),F(a,1),F(b,1),F(b,-1),c,1.02)
        side(q,F(a,1),I(a,1),I(b,1),F(b,1),c,.9);side(q,I(a,-1),F(a,-1),F(b,-1),I(b,-1),c,.86)}
    }
    for(const [q,y,l] of [[0,21.3,-1.6],[0,21.3,1.6],[0,24.2,0],[1,21.3,0],[1,24.2,-1.6],[1,24.2,1.6],[2,21.3,-1.6],[2,21.3,1.6],[2,24.2,0],[3,21.3,0],[3,24.2,-1.6],[3,24.2,1.6]]){const f=q*Math.PI/2,r=half(y)+.02,x=Math.sin(f)*r+Math.cos(f)*l,z=Math.cos(f)*r-Math.sin(f)*l;s.box(0xa83a2f,x,y,z,.62,.95,.08,f);s.box(0x2b2a2c,x,y,z,.42,.74,.12,f)}
    for(const y of [6.4,11.5]){s.box(0x2b2a2c,0,y,far(y)+.02,.36,.8,.3)}
    yield
    way(s,12.3,0xe6e1d5,0x8f8a7e,low+.5)
    // The small house with a red roof at the door.
    for(const e of [-1,1]){s.box(0xf0ece2,e*.97,1.15,11.2,.74,2.6,2.2);s.quad(...(e>0?[[1.5,2.35,10.05],[1.5,2.35,12.5],[0,3.25,12.5],[0,3.25,10.05]]:[[-1.5,2.35,12.5],[-1.5,2.35,10.05],[0,3.25,10.05],[0,3.25,12.5]]).slice(),0xa83a2f,1);s.box(0x8d3128,e*1.48,2.33,11.27,.08,.1,2.46)}
    s.box(0xf0ece2,0,2.4,12.27,1.3,.2,.06);s.tri([-1.34,2.45,12.31],[1.34,2.45,12.31],[0,3.22,12.31],0xf0ece2,1);s.box(0x6b4a33,-.62,1.1,12.75,.06,2.1,.95)
    for(let i=0;i<6;i++){const q=w.stairs,y=-q.drop*(i+1)/6;s.box(0xa9a294,0,y-.35,w.way+q.run*(i+.5)/6,q.half*2,.7,q.run/6+.01,0,0,1-.04*(i%2))}
    yield* stair(s,w,{wall:0xd8d3c6,floor:0x8f8a7e,column:0xcfc9bb,tread:0x9b9585,edge:0xb8b2a3,rail:0x5a4636})
    // The flat top with its rail, the red lantern in the middle.
    const y=H,r=w.rim;for(const [a,b,cc,d] of [[-r,r,1.9,r],[-r,r,-r,-1.9],[-r,-1.9,-1.9,1.9],[1.9,r,-1.9,1.9]])s.quad([a,y,d],[b,y,d],[b,y,cc],[a,y,cc],0xb7b1a3,1)
    for(let i=0;i<4;i++){const q=i*Math.PI/2;side(q,[-r,y-.5,r],[r,y-.5,r],[r,y,r],[-r,y,r],0xf0ece2,1.03);side(q,[-r,y-.5,3.6],[r,y-.5,3.6],[r,y-.5,r],[-r,y-.5,r],c,.7)}
    const pts=[];for(const [a,b,u,v] of [[-1,1,1,0],[1,1,0,-1],[1,-1,-1,0],[-1,-1,0,1]])for(let i=0;i<5;i++)pts.push([(a+u*i*.4)*(r-.07),(b+v*i*.4)*(r-.07)]);rail(s,pts,y,0xb23a2f)
    lantern(s,w,{wall:0xb23a2f,inner:0xe6e1d5,sill:1,top:2.9,bars:0xb23a2f,cap:0xa83a2f,ball:true,dome:[[2.85,2.25],[3.15,2.15],[3.8,1.5],[4.2,.7],[4.35,.15]]})
  }
}
export const drawn=id=>!!draw[id]
export const beacon=(s,w,low)=>draw[w.id](s,w,low)
