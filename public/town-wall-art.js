// B2193: draws the towers and the town wall of Tallinn: one maker of towers and one of walls, for every row of
// town-wall-table.js (town-wall-rules.js gives the shapes). At most three meshes a tile, made once with it in steps: the
// limestone, everything small and what is plastered, and the red tiles; the Viru Gate's own materials, so no new programs,
// and nothing here runs in a frame.
import {T,group} from './art.js'
import {terrain} from './streets.js'
import {grounds} from './clearings.js'
import {late} from './build-steps.js'
import {pantiles} from './oldtown.js'
import {builder,bar} from './vabaduse-art.js'
import {turned} from './vabaduse-column-art.js'
import {stoneLooks,M} from './viru-gate-art.js'
import * as R from './town-wall-rules.js'

grounds.push(R.taken)
const rgb=hex=>new T.Color(hex).toArray(),noise=(a,b=0)=>{const n=Math.sin(a*127.1+b*311.7)*43758.5453;return n-Math.floor(n)}
const stone=rgb(0xe0d6c1),pale=rgb(0xebe2cf),worn=rgb(0xc6bca6),tile=rgb(0xc8583c),cap=rgb(0xada794),frame=rgb(0xcfc7b4),dark=rgb(0x26241f),pane=rgb(0x3b3a37),oak=rgb(0x4a3828),beam=rgb(0x5d4a37),board=rgb(0x3f3226),
  iron=rgb(0x2c2f31),gilt=rgb(0xc99a3c),metal=rgb(0x565b62),felt=rgb(0x8d8b84),glass=rgb(0x59656d),paints={white:rgb(0xe9e2d2),blue:rgb(0xaebfca)}
const lift=(ring,h)=>ring.map(p=>[p[0],h,p[1]]),near=(p,q,f)=>[p[0]+(q[0]-p[0])*f,p[1]+(q[1]-p[1])*f]

// ---- Towers ----
// The wall between two rings of as many corners, one over the other; the texture runs on round it.
function shell(B,low,h0,high,h1,tint,k0=1,k1=1){
  const n=low.length,m=R.middle(low);let u=0
  for(let i=0;i<n;i++){
    const j=(i+1)%n,a=low[i],b=low[j],c=high[j],d=high[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]),t=.95+.09*noise(i,h0),out=[b[1]-a[1],0,a[0]-b[0]]
    if(h1-h0<.01)out[1]=Math.hypot(d[0]-m[0],d[1]-m[1])<Math.hypot(a[0]-m[0],a[1]-m[1])?9:-9
    B.face([[a[0],h0,a[1]],[b[0],h0,b[1]],[c[0],h1,c[1]],[d[0],h1,d[1]]],out,tint,t,[k0,k0,k1,k1],h1-h0<.01?undefined:[[u,h0],[u+l,h0],[u+l,h1],[u,h1]]);u+=l
  }
}
// A hole in a wall as one sees it: a dark pane in a frame of cut stone. at: its foot's middle, n: outward; big ones get a sill.
const arc=(w,t,arched)=>arched?[[-w,0],[w,0],[w,t-w*.9],[w*.72,t-w*.28],[0,t],[-w*.72,t-w*.28],[-w,t-w*.9]]:[[-w,0],[w,0],[w,t],[-w,t]]
function opening(B,p,n,h,wide,t,{arched=0,fill=dark,tint=frame,bars=0}={}){
  const P=(s,y,o)=>[p[0]-n[1]*s+n[0]*o,h+y,p[1]+n[0]*s+n[1]*o],to=[n[0],0,n[1]],w=wide/2,e=.05+Math.min(.14,wide*.12),q=arc(w,t,arched),r=arc(w+e,t+e,arched).map(([s,y],i)=>[s,i<2?y-e*.6:y])
  B.face(q.map(([s,y])=>P(s,y,.05)),to,fill)
  q.forEach((a,i)=>{const j=(i+1)%q.length;B.face([P(...a,.07),P(...q[j],.07),P(...r[j],.07),P(...r[i],.07)],to,tint,.92+.12*(i%2))})
  if(wide>.6){B.face([P(-w-e,-e*.6,.16),P(w+e,-e*.6,.16),P(w+e,0,.16),P(-w-e,0,.16)],to,tint);B.face([P(-w-e,0,.16),P(w+e,0,.16),P(w+e,0,.02),P(-w-e,0,.02)],[0,1,0],tint)}
  for(let i=1;i<=bars;i++){const s=-w+wide*i/(bars+1);B.face([P(s-.03,0,.065),P(s+.03,0,.065),P(s+.03,t,.065),P(s-.03,t,.065)],to,tint)}
  if(bars)for(let i=1;i<t/1.1;i++)B.face([P(-w,i*1.1-.03,.065),P(w,i*1.1-.03,.065),P(w,i*1.1+.03,.065),P(-w,i*1.1+.03,.065)],to,tint)
}
// Its way through: where the gate's line crosses two sides, arches as wide as they must be there, and a vault between them.
const flat2=(a,b)=>a[0]*b[1]-a[1]*b[0]
function doorways(t,street){
  const l=t.gate.line,out=[]
  t.shaft.forEach((a,i)=>{const b=t.shaft[(i+1)%t.shaft.length],e=[b[0]-a[0],b[1]-a[1]],L=Math.hypot(...e)
    for(let k=1;k<l.length;k++){const p=l[k-1],d=[l[k][0]-p[0],l[k][1]-p[1]],det=flat2(d,e);if(Math.abs(det)<1e-9)continue
      const v=[a[0]-p[0],a[1]-p[1]],f=flat2(v,e)/det,g=flat2(v,d)/det
      if(f>0&&f<1&&g>0&&g<1){const wide=t.gate.half*L*Math.hypot(...d)/Math.abs(det);out.push({side:i,u:g*L,half:wide,L,dir:[e[0]/L,e[1]/L],at:near(a,b,g),D:street(...near(a,b,g)),k,f:k-1+f})}}
  })
  return out.sort((a,b)=>a.f-b.f)
}
function passage(W,t,low,street){
  const g=t.gate,doors=doorways(t,street),m=doors.length
  for(const [i,q] of doors.entries())q.sign=(l=>flat2([l[q.k][0]-l[q.k-1][0],l[q.k][1]-l[q.k-1][1]],q.dir)>0?1:-1)(g.line)
  const frames=[doors[0],...g.line.length>2?[{at:g.line[1],D:street(...g.line[1]),half:g.half,sign:1,dir:null}]:[],doors[m-1]],u=R.archCuts(g)
  for(const q of frames)if(!q.dir){const l=g.line,a=[l[1][0]-l[0][0],l[1][1]-l[0][1]],b=[l[2][0]-l[1][0],l[2][1]-l[1][1]],la=Math.hypot(...a),lb=Math.hypot(...b),d=[a[0]/la+b[0]/lb,a[1]/la+b[1]/lb],k=Math.hypot(...d);q.dir=[-d[1]/k,d[0]/k]}
  const P=(q,v,h)=>[q.at[0]+q.dir[0]*q.sign*v*q.half/g.half,h,q.at[1]+q.dir[1]*q.sign*v*q.half/g.half]
  for(let i=1;i<frames.length;i++){const a=frames[i-1],b=frames[i]
    for(let k=1;k<u.length;k++){const h0=R.archAt(g,u[k-1])||g.spring,h1=R.archAt(g,u[k])||g.spring;W.face([P(a,u[k-1],a.D+h0),P(a,u[k],a.D+h1),P(b,u[k],b.D+h1),P(b,u[k-1],b.D+h0)],[0,-1,0],worn,.62)}
    for(const s of [-1,1]){const v=s*g.half,p=P(a,v,0),q=P(b,v,0),c=P(a,0,0);W.face([P(a,v,low),P(b,v,low),P(b,v,b.D+g.spring),P(a,v,a.D+g.spring)],[c[0]-(p[0]+q[0])/2,0,c[2]-(p[2]+q[2])/2],worn,.72)}
  }
  return doors
}
// The side of a wall from p to q with an arch in it: columns beside it, over it, and cut stones round it.
function pierced(W,B,p,q,low,high,door,g,tint,k){
  const L=door.L,D=door.D,P=(u,h)=>{const [x,z]=near(p,q,u/L);return [x,h,z]},to=[q[1]-p[1],0,p[0]-q[0]],n=[to[0]/L,to[2]/L],s=door.half/g.half,cuts=[0,...R.archCuts(g).map(v=>Math.min(L-.01,Math.max(.01,door.u+v*s))),L],foot=u=>{const v=(u-door.u)/s;return D+(R.archAt(g,Math.max(-g.half,Math.min(g.half,v)))||g.spring)}
  for(let i=1;i<cuts.length;i++){const a=cuts[i-1],b=cuts[i],open=i>1&&i<cuts.length-1;if(b-a>.001)W.face([P(a,open?foot(a):low),P(b,open?foot(b):low),P(b,high),P(a,high)],to,tint,k)}
  surround(B,(u,h,o)=>{const v=P(Math.min(L,Math.max(0,door.u+u*s)),h);return [v[0]+n[0]*o,v[1],v[2]+n[1]*o]},g,D,to)
}
// Cut stones round an arch: P(metres from its middle, height, how far out).
function surround(B,P,g,D,to){
  const u=R.archCuts(g),e=1+.3/g.half,rise=v=>R.archAt(g,v)||g.spring
  for(let i=1;i<u.length;i++){const [a,b]=[u[i-1],u[i]],up=v=>D+rise(v)+.3;B.face([P(a,D+rise(a),.05),P(b,D+rise(b),.05),P(b*e,up(b),.05),P(a*e,up(a),.05)],to,frame,.86+.16*(i%2))}
  for(const s of [-1,1])for(let k=0,n=Math.round(g.spring/.42);k<n;k++){const h0=D+g.spring*k/n,h1=h0+g.spring/n-.02,w=k%2?.24:.36;B.face([P(s*g.half,h0,.05),P(s*(g.half+w),h0,.05),P(s*(g.half+w),h1,.05),P(s*g.half,h1,.05)],to,frame,.9+.1*(k%2))}
}
export function tower(W,B,G,t,street){
  const plain=t.paint?B:W,tint=paints[t.paint]??stone,upper=t.paint?tint:pale,{foot,shaft,wall,edge}=t,low=Math.min(t.ground,...foot.map(p=>street(...p)))-.7,n=edge.length
  const top=t.flat?.sill??t.eaves,step=t.out?t.eaves-t.step:top,doors=t.gate?passage(W,t,low,street):[]
  // The shaft: battered at its foot, darker towards the ground.
  const mid=t.gate?Math.max(...doors.map(d=>d.D))+t.gate.apex+.5:Math.min(t.ground+2.6,step-1)
  if(doors.length)for(let i=0;i<n;i++){const j=(i+1)%n,a=shaft[i],b=shaft[j],d=doors.find(q=>q.side===i);if(d)pierced(plain,B,a,b,low,mid,d,t.gate,tint,.94);else plain.upright(a,b,[low,low],[mid,mid],t.mid,tint,.94)}
  else shell(plain,foot,low,shaft,mid,tint,.78,.94)
  const parts=Math.max(1,Math.round((step-mid)/8));for(let k=0;k<parts;k++)shell(plain,shaft,mid+(step-mid)*k/parts,shaft,mid+(step-mid)*(k+1)/parts,tint,.94+.06*k/parts,.94+.06*(k+1)/parts)
  if(t.out){ // the top storey stands out, on a course of cut stone or on corbels
    if(t.out>.4){
      const h=1.15,inner=R.grown(shaft,.02);shell(W,inner,step,wall,step+.01,worn,.5,.5)
      for(let i=0;i<n;i++){const j=(i+1)%n,a=near(shaft[i],shaft[j],.18),b=near(shaft[i],shaft[j],.82),c=near(wall[i],wall[j],.18),d=near(wall[i],wall[j],.82),A=[a[0],step-h,a[1]],b0=[b[0],step-h,b[1]],to=[c[0]-a[0],-.6,c[1]-a[1]]
        B.face([A,b0,[d[0],step-.25,d[1]],[c[0],step-.25,c[1]]],to,cap,.9);B.face([[c[0],step-.25,c[1]],[d[0],step-.25,d[1]],[d[0],step,d[1]],[c[0],step,c[1]]],to,cap)
        for(const [p,q,o] of [[a,c,-1],[b,d,1]])B.face([[p[0],step-h,p[1]],[q[0],step-.25,q[1]],[q[0],step,q[1]],[p[0],step,p[1]]],[(b[0]-a[0])*o,0,(b[1]-a[1])*o],cap,.72)}
    }else{const lip=R.grown(wall,.07);shell(W,shaft,step-.32,lip,step-.08,worn,.72,.8);shell(W,lip,step-.08,lip,step+.06,pale);shell(W,lip,step+.06,wall,step+.12,pale)}
    shell(plain,wall,t.out>.4?step:step+.12,wall,top,upper)
  }
  roof(W,B,G,t,edge,wall)
  if(t.paint)for(const h of [step-.55])shell(B,R.grown(wall,.05),h,R.grown(wall,.05),h+.22,pale)
  // Openings: rows round it, and those that have a place of their own.
  const ringAt=h=>t.out&&h>step?wall:shaft,free=(q,h)=>!doors.some(d=>d.side===q.side&&h<d.D+t.gate.apex+.6&&Math.abs(q.along-d.u)<d.half+1),put=(a,h,w,tall,arched,o)=>{const q=R.facing(t,a,ringAt(h));if(q&&free(q,h)){const m=Math.min(q.along,q.wide-q.along);opening(B,m<w*.6&&q.wide>w*1.3?slid(q,w):q.at,q.n,h,w,tall,{arched,...o})}}
  for(const [h,count,w,tall,from=0] of t.ports??[])for(let k=0;k<count;k++)put(from+k/count*Math.PI*2,h-tall/2,w,tall,t.arched,w>.9&&!t.paint?{fill:dark}:t.paint||t.arched?{fill:pane,tint:pale,bars:w>.7?1:0}:{})
  for(const [a,h,w,tall,arched] of t.on??[]){const door=h<t.ground+6&&w<1.4&&tall>1.8;put(a,h,w,tall,arched,w>3?{fill:glass,tint:board,bars:3}:door?{fill:oak}:t.paint?{fill:pane,tint:pale,bars:1}:{})}
  if(t.pipe){const [a,f,h]=t.pipe,e=R.facing(t,a,edge),[x,z]=near([t.x,t.z],e.at,f),w=.42,q=[[x-w,z-w],[x+w,z-w],[x+w,z+w],[x-w,z+w]],y=R.roofOf(t,x,z)-.9;shell(W,q,y,q,h,worn);const c=R.grown(q,.08);shell(B,c,h-.2,c,h,cap);B.level(c,h,cap)}
}
const slid=(q,w)=>{const s=Math.max(w*.6,Math.min(q.wide-w*.6,q.along))-q.along;return [q.at[0]-q.n[1]*s,q.at[1]+q.n[0]*s]}
function roof(W,B,G,t,edge,wall){
  const n=edge.length,E=t.eaves
  if(!t.flat){
    // Tiles, a little flatter over the eaves; under them the boards, on top a ball and a vane.
    const roofs=t.metal?B:G,tint=t.metal?metal:tile,H=t.tip-E,rows=[[1,E-.06],[.86,E+H*.115],[0,t.tip]];let round=0
    for(let i=0;i<n;i++){
      const a=edge[i],b=edge[(i+1)%n],l=Math.hypot(b[0]-a[0],b[1]-a[1]),out=[b[1]-a[1],0,a[0]-b[0]],far=((a[0]-t.x)*out[0]+(a[1]-t.z)*out[2])/l;out[1]=l*far/H
      let v=0;for(let k=1;k<3;k++){
        const [r0,h0]=rows[k-1],[r1,h1]=rows[k],P=(p,r,h)=>[t.x+(p[0]-t.x)*r,h,t.z+(p[1]-t.z)*r],w=v+Math.hypot(far*(r0-r1),h1-h0),mid=round+l/2,u=(s,r)=>mid+(s?.5:-.5)*l*r
        // As many rows of tiles go up as fit the eaves, so on a round roof they grow narrow to the top.
        const f=n>8?1:r1,q=[P(a,r0,h0),P(b,r0,h0),P(b,r1,h1),P(a,r1,h1)],at=[[u(0,n>8?1:r0),v],[u(1,n>8?1:r0),v],[u(1,f),w],[u(0,f),w]]
        if(r1)roofs.face(q,out,tint,.93+.12*noise(i,k),undefined,at);else roofs.face(q.slice(0,3),out,tint,.93+.12*noise(i,k),undefined,[at[0],at[1],[mid,w]])
        v=w
      }
      round+=l
    }
    shell(B,wall,E-.1,edge,E-.1+.001,board,.8,.8)
    if(n<8)for(const p of edge)bar(roofs,[p[0],E,p[1]],[t.x,t.tip+.03,t.z],.2,tint) // the hips' own tiles
    if(!t.metal){turned(B,t.x,t.z,[[.12,t.tip-.15],[.1,t.tip+.12],[.03,t.tip+.16],[.025,t.tip+.75],[.13,t.tip+.86],[.13,t.tip+.98],[.02,t.tip+1.1],[.018,t.tip+2.3]],gilt,6)
      for(const o of [1,-1])B.face([[.03,1.65],[.75,1.7],[.55,1.9],[.75,2.1],[.03,2.1]].map(([s,h])=>[t.x+s*.8,t.tip+h,t.z+s*.6]),[-.6*o,0,.8*o],iron)}
    return
  }
  const f=t.flat
  if(f.tiles){ // a ring of tiles round a deck
    const top=R.grown(edge,-f.rim),l=Math.hypot(f.rim,f.top-E);let u=0
    for(let i=0;i<n;i++){const j=(i+1)%n,a=edge[i],b=edge[j],w=Math.hypot(b[0]-a[0],b[1]-a[1]);G.face([[a[0],E-.06,a[1]],[b[0],E-.06,b[1]],[top[j][0],f.top,top[j][1]],[top[i][0],f.top,top[i][1]]],[b[1]-a[1],w*2,a[0]-b[0]],tile,.93+.12*noise(i),undefined,[[u,0],[u+w,0],[u+w,l],[u,l]]);u+=w}
    shell(B,wall,E-.1,edge,E-.1+.001,board,.8,.8);inward(W,top,f.deck,f.top,pale);B.level(top,f.deck,felt)
  }else{
    const inner=R.grown(wall,-f.rim),low=f.sill??E;B.level(inner,f.deck,felt);inward(W,inner,f.deck,low,worn)
    for(let i=0;i<n;i++){
      const j=(i+1)%n,q=[wall[i],wall[j],inner[j],inner[i]],high=f.sill&&i%3===2?low:E
      if(high>low){W.upright(q[0],q[1],[low,low],[high,high],t.mid,pale);const c=R.middle(q);for(const [a,b] of [[2,3],[1,2],[3,0]])W.upright(q[a],q[b],[low,low],[high,high],c,worn,.9)}
      B.level(q,high,cap)
    }
  }
  if(f.core){const ring=f.core.ring,m=R.middle(ring);ring.forEach((a,i)=>B.upright(a,ring[(i+1)%ring.length],[f.deck,f.deck],[f.core.top,f.core.top],m,i%2?glass:pale));B.level(R.grown(ring,.3),f.core.top,felt)}
}
const inward=(B,ring,h0,h1,tint)=>{ring.forEach((a,i)=>{const b=ring[(i+1)%ring.length];B.face([[a[0],h0,a[1]],[b[0],h0,b[1]],[b[0],h1,b[1]],[a[0],h1,a[1]]],[a[1]-b[1],0,b[0]-a[0]],tint,.85)})}

// ---- The wall ----
const POST=2.5 // metres between the gallery's posts
// One length of it, from cut a to cut b.
export function length(W,B,G,q,street){
  const {row,a,b,n,gate}=q,[c0,c1]=row.wall,bodies=R.across(row),P=(p,c,h)=>{const [x,z]=R.over(p,c);return [x,h,z]},right=[n[0],0,n[1]],left=[-n[0],0,-n[1]],ahead=[n[1],0,-n[0]],back=[-n[1],0,n[0]]
  const end=row.ledge?.[0]??c1,ground=p=>Math.min(street(...R.over(p,c0-.15)),street(...R.over(p,end+.15)))-.6,low=[a,b].map(ground),D=gate?street(...gate.at):0,arch=gate&&[a,b].map(p=>D+(R.archAt(gate,p.u)||gate.spring)),tone=.95+.09*noise(a.s,c0)
  const s=[a.s,b.s],seen=(B_,c,to,lo,h,tint,k=1)=>B_.face([P(a,c,lo[0]),P(b,c,lo[1]),P(b,c,h[1]),P(a,c,h[0])],to,tint,tone*k,lo===low?[.8,.8,1,1]:undefined,[[s[0],lo[0]],[s[1],lo[1]],[s[1],h[1]],[s[0],h[0]]])
  for(const [i,v] of bodies.entries()){
    const h=[a,b].map(p=>[v.top(v.c0,p),v.top(v.c1,p)]),lo=v.from?[v.from,v.from]:gate?arch:low,ledge=row.ledge&&i===bodies.length-1
    if(!ledge)seen(W,v.c0,left,lo,[h[0][0],h[1][0]],stone)
    seen(W,v.c1,right,lo,[h[0][1],h[1][1]],stone)
    if(v.cap){ // cut stones on top, a little over the sides
      const o=v.from||row.top!==undefined||ledge?.07:0,k=.06;B.face([P(a,v.c0-o,h[0][0]+k),P(b,v.c0-o,h[1][0]+k),P(b,v.c1+o,h[1][1]+k),P(a,v.c1+o,h[0][1]+k)],[0,1,0],cap,tone)
      for(const [c,to,j] of [[v.c0-o,left,0],[v.c1+o,right,1]])B.face([P(a,c,h[0][j]-.1),P(b,c,h[1][j]-.1),P(b,c,h[1][j]+k),P(a,c,h[0][j]+k)],to,cap,.9)
    }
    for(const [p,is,to,hs,l0] of [[a,q.first,back,h[0],lo[0]],[b,q.last,ahead,h[1],lo[1]]])if(is){
      const over=row.roof&&!v.cap&&row.top===undefined?row.roof.slice(1,-1).filter(([c])=>c>v.c0&&c<v.c1).map(([c,y])=>P(p,c,y-.07)):[]
      W.face([P(p,v.c0,l0),P(p,v.c1,l0),P(p,v.c1,hs[1]),...over.reverse(),P(p,v.c0,hs[0])],to,stone,.95)
    }
  }
  if(gate){
    W.face([P(a,c0,arch[0]),P(b,c0,arch[1]),P(b,end,arch[1]),P(a,end,arch[0])],[0,-1,0],worn,.62)
    for(const [p,to,edge] of [[a,ahead,a.u<=-gate.half+.01],[b,back,b.u>=gate.half-.01]])if(edge)W.face([P(p,c0,D-.7),P(p,end,D-.7),P(p,end,D+gate.spring),P(p,c0,D+gate.spring)],to,worn,.74)
  }
  // The tiles, their underside and edges.
  if(row.roof){
    let v=0;const r=row.roof
    for(let i=1;i<r.length;i++){const [p,y]=r[i-1],[u,z]=r[i],l=Math.hypot(u-p,z-y),f=[P(a,p,y),P(b,p,y),P(b,u,z),P(a,u,z)],rise=(y-z)/(u-p),up=z>y?[[s[0],v],[s[1],v],[s[1],v+l],[s[0],v+l]]:[[s[0],v+l],[s[1],v+l],[s[1],v],[s[0],v]]
      G.face(f,[n[0]*rise,1,n[1]*rise],tile,.95+.09*noise(a.s,i),undefined,up);B.face(f.map(w=>[w[0],w[1]-.09,w[2]]),[0,-1,0],board,.8)}
    if(r.length>2)for(const [c,y] of r.slice(1,-1))bar(G,P(a,c,y+.02),P(b,c,y+.02),.18,tile)
    for(const [[c,y],to] of [[r[0],left],[r.at(-1),right]])B.face([P(a,c,y-.13),P(b,c,y-.13),P(b,c,y+.02),P(a,c,y+.02)],to,beam)
    for(const [p,is,to] of [[a,q.first,back],[b,q.last,ahead]])if(is)B.face([...r.map(([c,y])=>P(p,c,y+.02)),...r.map(([c,y])=>P(p,c,y-.13)).reverse()],to,beam)
  }
  if(row.gallery)gallery(B,q,P)
}
// The timber walk under the roof: its floor, the beams that carry it out of the wall, posts and a rail.
function gallery(B,{row,a,b,first,last},P){
  const {from,out,deck,to}=row.gallery,under=c=>R.roofLine(row.roof,c)-.13,side=[b.n[0]*to,0,b.n[1]*to]
  B.face([P(a,from,deck+.02),P(b,from,deck+.02),P(b,out,deck+.02),P(a,out,deck+.02)],[0,1,0],beam);B.face([P(a,from,deck-.1),P(b,from,deck-.1),P(b,out,deck-.1),P(a,out,deck-.1)],[0,-1,0],board,.7)
  B.face([P(a,out+.03*to,deck-.2),P(b,out+.03*to,deck-.2),P(b,out+.03*to,deck+.08),P(a,out+.03*to,deck+.08)],side,beam)
  const H=under(out);bar(B,P(a,out,H-.08),P(b,out,H-.08),.16,beam)
  for(const [h,w] of [[1,.1],[.55,.07]])if(deck+h<H-.3)bar(B,P(a,out,deck+h),P(b,out,deck+h),w,beam)
  const L=b.s-a.s,post=p=>{bar(B,P(p,out,H),P(p,out,deck-.15),.15,beam);bar(B,P(p,from-.1*to,deck-.18),P(p,out+.18*to,deck-.18),.17,beam);bar(B,P(p,from-.05*to,deck-1.15),P(p,out-.15*to,deck-.24),.13,beam)}
  for(let k=Math.ceil(a.s/POST-1e-6);k*POST<b.s-1e-6;k++){const f=(k*POST-a.s)/L;post({x:a.x+(b.x-a.x)*f,z:a.z+(b.z-a.z)*f,n:[a.n[0]+(b.n[0]-a.n[0])*f,a.n[1]+(b.n[1]-a.n[1])*f]})}
  if(last)post(b)
}
// What hangs on a stretch's faces: loopholes towards the field, blind arches on the town's side, stones round its gates.
function* details(W,B,list,street){
  for(const row of new Set(list.map(q=>q.row))){
    const mine=list.filter(q=>q.row===row),free=s=>!(row.gates&&mine.some(q=>q.gate&&s>q.a.s-1.7&&s<q.b.s+1.7)),to=row.gallery?.to??1,[c0,c1]=row.wall,outer=to>0?c0:c1,inner=to>0?c1:c0
    const place=(s,c,side,f)=>{const q=mine.find(q=>s>=q.a.s&&s<q.b.s);if(!q||!free(s))return;const k=(s-q.a.s)/(q.b.s-q.a.s),o=q.n.map(v=>v*side),x=q.a.x+(q.b.x-q.a.x)*k+q.n[0]*c,z=q.a.z+(q.b.z-q.a.z)*k+q.n[1]*c;f([x,z],o)}
    const end=mine.at(-1).b.s
    if(row.gallery)for(let s=1.6;s<end;s+=3.3)place(s,outer,-to,(p,n)=>opening(B,p,n,row.gallery.deck+.75,.24,.62))
    if(row.niches)for(let s=row.niches/2;s<end;s+=row.niches)place(s,inner,to,(p,n)=>{
      const g=street(p[0]+n[0]*.6,p[1]+n[1]*.6),q=[[-1.05,-.3],[1.05,-.3],[1.05,1.7],[.72,2.45],[0,3.1],[-.72,2.45],[-1.05,1.7]],P=([u,h],o,f=1)=>[p[0]-n[1]*u*f+n[0]*o,g+(h>0?h*f:h),p[1]+n[0]*u*f+n[1]*o]
      W.face(q.map(v=>P(v,.04)),[n[0],0,n[1]],worn,.5);q.forEach((v,i)=>{if(i)B.face([P(v,.06),P(q[(i+1)%q.length],.06),P(q[(i+1)%q.length],.06,1.16),P(v,.06,1.16)],[n[0],0,n[1]],frame,.86+.12*(i%2))})
    })
    for(const g of row.gates??[]){
      const q=mine.find(q=>q.gate&&q.gate.at===g.at);if(!q)continue
      const D=street(...g.at);for(const [c,side] of [[c0,-1],[row.ledge?.[0]??c1,1]]){const m=[g.at[0]+q.n[0]*(c-((g.at[0]-q.a.x)*q.n[0]+(g.at[1]-q.a.z)*q.n[1])),g.at[1]+q.n[1]*(c-((g.at[0]-q.a.x)*q.n[0]+(g.at[1]-q.a.z)*q.n[1]))]
        surround(B,(u,h,o)=>[m[0]+q.n[1]*u+q.n[0]*side*o,h,m[1]-q.n[0]*u+q.n[1]*side*o],g,D,[q.n[0]*side,0,q.n[1]*side])
        if(row.plaque&&side<0){const o=[-q.n[0],-q.n[1]],h=D+row.plaque;opening(B,m,o,h,1.5,1.7,{fill:pale,tint:cap});opening(B,[m[0]+o[0]*.04,m[1]+o[1]*.04],o,h+.3,.8,1.1,{fill:worn,tint:frame,arched:1});for(const u of [-3,3])opening(B,[m[0]+q.n[1]*u,m[1]-q.n[0]*u],o,h+.5,.6,.7)}}
    }
    if(late())yield
  }
}
// The parapets of Toompea: low, coped, on the ground as it goes.
export function rim(W,B,{a,b,n,first,last},street){
  const w=R.parapets.half,P=(p,c,h)=>{const [x,z]=R.over(p,c);return [x,h,z]},h=[a,b].map(p=>R.rimTop(p,street)),lo=[a,b].map(p=>Math.min(street(...R.over(p,-w-.2)),street(...R.over(p,w+.2)))-.5),o=w+.07
  for(const s of [-1,1]){const to=[n[0]*s,0,n[1]*s];W.face([P(a,s*w,lo[0]),P(b,s*w,lo[1]),P(b,s*w,h[1]-.12),P(a,s*w,h[0]-.12)],to,stone,.93+.1*noise(a.s,s));B.face([P(a,s*o,h[0]-.14),P(b,s*o,h[1]-.14),P(b,s*o,h[1]),P(a,s*o,h[0])],to,cap,.9)}
  B.face([P(a,-o,h[0]),P(b,-o,h[1]),P(b,o,h[1]),P(a,o,h[0])],[0,1,0],cap)
  for(const [p,is,k,s] of [[a,first,0,1],[b,last,1,-1]])if(is)W.face([P(p,-o,lo[k]),P(p,o,lo[k]),P(p,o,h[k]),P(p,-o,h[k])],[-n[1]*s,0,n[0]*s],stone,.95)
}

// ---- On the tile ----
export const holds=t=>R.holds(t)&&!!t.grid
export function* townWall(t){
  if(!holds(t))return
  const at=[t.x,t.z],street=(x,z)=>terrain(t,x,z)+R.datum,W=builder(M,at),B=builder(4,at),G=builder(3,at)
  for(const q of R.on('towers',t)){tower(W,B,G,q,street);if(late())yield}
  const list=R.on('lengths',t);for(const q of list){length(W,B,G,q,street);if(late())yield}
  yield* details(W,B,list,street)
  for(const q of R.on('rims',t)){rim(W,B,q,street);if(late())yield}
  yield
  const g=group(t.g,t.x,-R.datum,t.z),[stone_,small]=yield* stoneLooks()
  for(const [b,look,name,size] of [[W,stone_,'Linnamüür',4],[B,small,'Linnamüüri pisiasjad',4],[G,G.count()?pantiles():null,'Linnamüüri katused']])if(b.count()){const m=b.mesh(look,name,size);m.castShadow=m.receiveShadow=true;g.add(m);yield}
  for(const s of R.barriers(t,street)){t.solids.push(s);if(s.base!==undefined)(t.lids??=[]).push(s);if(late())yield} // lids: the camera stays under the arches
}
