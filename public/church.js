// B1456: a church from its landmarks.json plan (landmark-rules.js). B2217: windows fitted to the wall's height, corners,
// cornices and a plinth, a stepped portal, and a helm after the place: a country church's needle, a town's pyramid, a
// baroque bell, an orthodox tent under an onion; a prayer house is a gabled house without a tower. Four meshes in all:
// side walls, plain walls, belfry, and everything of one colour (roofs too) on one small palette.
import {T,group} from './art.js'
import {paint,sheet} from './rita-art.js'
import {churchAt,churchPlan} from './landmark-rules.js'

const px=32,mats=new Map()
const once=(key,make)=>mats.get(key)||mats.set(key,make()).get(key)
const skins={
  stone(x,w,h,c){
    x.fillStyle=c;x.fillRect(0,0,w,h)
    for(let y=0;y<h;y+=px*.4){x.fillStyle='rgba(120,110,90,.22)';x.fillRect(0,y,w,1);for(let u=(y/(px*.4)%2)*px*.5;u<w;u+=px)x.fillRect(u,y,1,px*.4)}
  },
  brick(x,w,h,c){
    x.fillStyle=c;x.fillRect(0,0,w,h);x.fillStyle='rgba(60,25,15,.2)'
    for(let y=0,k=0;y<h;y+=6,k++){x.fillRect(0,y,w,1);for(let u=(k%2)*8;u<w;u+=16)x.fillRect(u,y,1,6)}
  },
  wood(x,w,h,c){
    x.fillStyle=c;x.fillRect(0,0,w,h)
    for(let y=0;y<h;y+=7){x.fillStyle='rgba(30,25,15,.28)';x.fillRect(0,y,w,1);x.fillStyle='rgba(255,255,255,.1)';x.fillRect(0,y+1,w,1)}
  },
  // Limewash: nearly even, a little darker by the ground and in soft patches.
  plaster(x,w,h,c){
    x.fillStyle=c;x.fillRect(0,0,w,h)
    for(let k=0;k<9;k++){x.fillStyle=k%2?'rgba(255,255,255,.07)':'rgba(110,100,80,.06)';x.fillRect((k*53)%w,(k*37)%h,w*.3,h*.12)}
  }
}
// B1607: or pointed (gothic): two arcs meeting over the middle.
const arch=(x,cx,top,r,bottom,pointed=false)=>{
  x.beginPath();x.moveTo(cx-r,bottom)
  if(pointed){const k=top+r*1.6;x.lineTo(cx-r,k);x.quadraticCurveTo(cx-r,k-r*1.1,cx,top);x.quadraticCurveTo(cx+r,k-r*1.1,cx+r,k)}
  else{x.lineTo(cx-r,top+r);x.arc(cx,top+r,r,Math.PI,0)}
  x.lineTo(cx+r,bottom);x.fill()
}
const std=o=>new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.9,...o})
// One bay of the side wall, as tall as the wall (tall, metres), so no window is ever cut by the eaves. open: a ruin's
// empty window holes (B1607), cut out of the wall and seen through. square: a prayer house's sash window.
const bays=(skin,c,tall,{gothic=false,open=false,square=false,frame='#f4f1e8'}={})=>once(['bay',skin,c,tall,gothic,open,square,frame].join(),()=>std({alphaTest:open?.5:0,map:paint((square?3.4:4.5)*px,tall*px,(x,w,h)=>{
  skins[skin](x,w,h,c)
  if(square){
    const t=h-px*Math.min(tall-.9,3.5),b=h-px*1.3,r=.62*px
    x.fillStyle=frame;x.fillRect(w/2-r-5,t-6,2*r+10,b-t+10);x.fillStyle='#2b3542';x.fillRect(w/2-r,t,2*r,b-t)
    x.fillStyle=frame;x.fillRect(w/2-1,t,3,b-t);x.fillRect(w/2-r,t+(b-t)*.33,2*r,3);x.fillStyle='rgba(90,80,60,.5)';x.fillRect(w/2-r-6,b+4,2*r+12,2)
    return
  }
  const top=h*.17,bottom=h-Math.max(1.7*px,h*.24),r=Math.min(.78*px,(bottom-top)*.24)
  x.fillStyle=frame;arch(x,w/2,top-.28*px,r+.24*px,bottom+.1*px,gothic)
  if(open){x.globalCompositeOperation='destination-out';x.fillStyle='#000';arch(x,w/2,top,r,bottom,gothic);x.globalCompositeOperation='source-over';return}
  x.fillStyle='#2b3542';arch(x,w/2,top,r,bottom,gothic)
  x.save();x.beginPath();x.rect(w/2-r,top+r*.9,2*r,bottom-top-r*.9);x.clip()
  x.fillStyle='rgba(170,180,188,.75)';for(let y=bottom-.6*px;y>top;y-=px*.6)x.fillRect(w/2-r,y,2*r,1);x.restore()
  x.fillStyle='rgba(170,180,188,.9)';x.fillRect(w/2-1,top+r*.5,2,bottom-top-r*.5)
  x.fillStyle='rgba(90,80,60,.45)';x.fillRect(w/2-r-.3*px,bottom+.1*px,2*r+.6*px,3)
})}))
const plainOf=(skin,c)=>once('plain'+skin+c,()=>std({map:paint(4*px,4*px,(x,w,h)=>skins[skin](x,w,h,c))}))
// Belfry: a pair of arched, louvred openings, the picture stretched over one side of the stage.
const belfry=(skin,c,gothic,frame)=>once(['belfry',skin,c,gothic,frame].join(),()=>std({map:paint(5*px,5*px,(x,w,h)=>{
  skins[skin](x,w,h,c)
  for(const o of [-.92,.92]){
    x.fillStyle=frame;arch(x,w/2+o*px,.62*px,.78*px,4.1*px,gothic)
    x.fillStyle='#1d2127';arch(x,w/2+o*px,.9*px,.54*px,4*px,gothic)
    x.fillStyle='rgba(130,120,100,.55)';for(let y=2*px;y<4*px;y+=px*.3)x.fillRect(w/2+o*px-.54*px,y,1.08*px,2)
  }
})}))
// The palette: one flat colour a cell, so everything of one colour goes into one mesh.
const cells=['trim','frame','glass','door','roof','spire','gold','plinth','wall','lead','dark']
const palette=c=>once('palette'+cells.map(k=>c[k]).join(),()=>std({roughness:.8,map:paint(16*8,8,(x,w,h)=>cells.forEach((k,i)=>{x.fillStyle=c[k];x.fillRect(i*8,0,8,h)}))}))
const shade=(c,k)=>'#'+[1,3,5].map(i=>Math.max(0,Math.min(255,Math.round(parseInt(c.slice(i,i+2),16)*k))).toString(16).padStart(2,'0')).join('')

export function* church(t,e){ // B1982: in steps
  const c=e.church,plan=churchPlan(c),[mx,mz]=e.middle,yb=Math.min(...e.outline.map(([x,z])=>t.height(x,z)))
  const g=group(t.g,mx,yb,mz),walls=sheet(),plain=sheet(),bell=sheet(),tint=sheet(),open=sheet()
  g.name=e.name
  const {form,gothic}=c,skin=c.skin||'stone',frame=skin==='brick'?shade(e.wall,.72):form==='town'&&skin==='stone'?shade(e.wall,.82):'#f4f1e8'
  const P=(u,v,y)=>{const [x,z]=churchAt(c,u,v);return [x-mx,y,z-mz]}
  const uv=k=>[(cells.indexOf(k)+.5)/16,.5]
  const flat=(k,...p)=>{const t=uv(k);p.length===3?tint.tri(...p,t,t,t):tint.quad(...p,t,t,t,t)}
  const W=c.width,{length:L,eaves:E,ridge:R}=c
  // A box between two corners in (u,v), without its floor.
  const block=(k,u0,u1,v0,v1,y0,y1)=>{
    const A=y=>[P(u0,v0,y),P(u1,v0,y),P(u1,v1,y),P(u0,v1,y)],a=A(y0),b=A(y1)
    for(let i=0;i<4;i++){const j=(i+1)%4;flat(k,a[i],a[j],b[j],b[i])}
    flat(k,...b)
  }
  // A band round a rectangle, out by o: cornice, string course.
  const band=(k,[u0,u1,v0,v1],o,y0,y1)=>{
    const S=(o,y)=>[P(u0-o,v0-o,y),P(u1+o,v0-o,y),P(u1+o,v1+o,y),P(u0-o,v1+o,y)],a=S(o,y0),b=S(o,y1),p=S(-.05,y0),q=S(-.05,y1)
    for(let i=0;i<4;i++){const j=(i+1)%4;flat(k,a[i],a[j],b[j],b[i]);flat(k,p[i],p[j],a[j],a[i]);flat(k,q[i],q[j],b[j],b[i])}
  }
  // Round a point: rings of n corners at [half width, height], the last may be a tip.
  const turned=(k,u,v,rings,n=8)=>{
    const at=([r,y],i)=>{const a=(i+.5)*2*Math.PI/n,q=r/Math.cos(Math.PI/n);return P(u+Math.cos(a)*q,v+Math.sin(a)*q,y)}
    for(let m=1;m<rings.length;m++)for(let i=0;i<n;i++){
      const [a,b]=[rings[m-1],rings[m]]
      b[0]<.01?flat(k,at(a,i),at(a,i+1),at(b,i)):flat(k,at(a,i),at(a,i+1),at(b,i+1),at(b,i))
    }
  }
  const onion=(k,u,v,r,y)=>{turned(k,u,v,[[r*.6,y],[r*.95,y+r*.35],[r,y+r*.75],[r*.82,y+r*1.15],[r*.42,y+r*1.6],[r*.13,y+r*2],[0,y+r*2.6]]);return y+r*2.5}
  // A cross across the nave, on a ball; the orthodox one with a small bar above and a slanted one below.
  const cross=(u,v,y,s=1)=>{
    turned('gold',u,v,[[0,y],[.3*s,y+.3*s],[0,y+.6*s]],6)
    const bar=(w,h)=>block('gold',u-.07*s,u+.07*s,v-w*s,v+w*s,y+h*s,y+(h+.16)*s)
    block('gold',u-.07*s,u+.07*s,v-.08*s,v+.08*s,y+.5*s,y+2.6*s);bar(.55,1.8)
    if(form==='orthodox'){bar(.3,2.15);flat('gold',P(u-.08*s,v-.4*s,y+1.25*s),P(u-.08*s,v+.4*s,y+.95*s),P(u-.08*s,v+.4*s,y+1.1*s),P(u-.08*s,v-.4*s,y+1.4*s))}
  }
  // On a wall: M(s,y,d) is the point s along it, y up and d out of it. An arch of half width r from y0 to its top y1.
  const outline=(r,y0,y1)=>{
    const pts=[[-r,y0]],n=8,rise=gothic?r*1.5:r
    for(let k=0;k<=n;k++){
      const a=Math.PI*k/n
      if(!gothic)pts.push([-Math.cos(a)*r,y1-r+Math.sin(a)*r]);else{const s=-1+2*k/n;pts.push([s*r,y1-rise+rise*Math.sqrt(Math.max(0,1-Math.abs(s)**1.7))])}
    }
    return [...pts,[r,y0]]
  }
  const panel=(k,M,s,pts,d,from=0)=>{
    const o=pts.map(([a,y])=>M(s+a,y,d))
    for(let i=2;i<o.length;i++)flat(k,o[0],o[i-1],o[i])
    if(d-from>.12)for(let i=1;i<o.length;i++)flat(k,M(s+pts[i-1][0],pts[i-1][1],from),M(s+pts[i][0],pts[i][1],from),o[i],o[i-1])
  }
  const strip=(k,M,s0,s1,y0,y1,d)=>flat(k,M(s0,y0,d),M(s1,y0,d),M(s1,y1,d),M(s0,y1,d))
  const box=r=>(y0,y1)=>[[-r,y0],[-r,y1],[r,y1],[r,y0]]
  const windowOn=(M,s,r,y0,y1)=>{
    const shape=(r,y0,y1)=>form==='hall'?box(r)(y0,y1):outline(r,y0,y1)
    panel('frame',M,s,shape(r+.2,y0-.15,y1+.22),.14)
    panel('glass',M,s,shape(r,y0,y1),.18)
    strip('lead',M,s-.05,s+.05,y0,y1-r*.2,.21)
    for(let y=y0+.9;y<y1-r;y+=.9)strip('lead',M,s-r,s+r,y,y+.05,.21)
  }
  const round=(M,s,y,r)=>{
    const ring=r=>[...Array(16)].map((_,k)=>[Math.cos(k*Math.PI/8)*r,y+Math.sin(k*Math.PI/8)*r])
    panel('frame',M,s,ring(r+.25),.14);panel('glass',M,s,ring(r),.18)
    for(let k=0;k<4;k++){const a=k*Math.PI/4,x=Math.cos(a),z=Math.sin(a);flat('lead',M(s-x*r-z*.04,y-z*r+x*.04,.21),M(s-x*r+z*.04,y-z*r-x*.04,.21),M(s+x*r+z*.04,y+z*r-x*.04,.21),M(s+x*r-z*.04,y+z*r+x*.04,.21))}
  }
  // The door: three arches one inside another, two leaves, two steps down to the ground before it.
  const portal=(M,s,r,top,floor)=>{
    const shape=form==='hall'?(r,y0,y1)=>box(r)(y0,y1):outline
    panel('trim',M,s,shape(r+.62,floor-.6,floor+top+.62),.42);panel('frame',M,s,shape(r+.3,floor-.6,floor+top+.3),.5,.4);panel('door',M,s,shape(r,floor,floor+top),.56,.5)
    strip('dark',M,s-.03,s+.03,floor,floor+top-.1,.59);for(const k of [-1,1])strip('gold',M,s+k*.16-.04,s+k*.16+.04,floor+1,floor+1.25,.6)
    for(const [d,h] of [[1.9,.16],[1.3,.32]]){
      const a=[M(s-r-.7,floor+h,.3),M(s+r+.7,floor+h,.3),M(s+r+.7,floor+h,d),M(s-r-.7,floor+h,d)],b=[M(s-r-.7,floor-.9,.3),M(s+r+.7,floor-.9,.3),M(s+r+.7,floor-.9,d),M(s-r-.7,floor-.9,d)]
      flat('plinth',...a);for(const [i,j] of [[1,2],[2,3],[3,0]])flat('plinth',b[i],b[j],a[j],a[i])
    }
  }
  // The ground before a wall, against the lowest corner the church stands on: on a slope the door is not buried.
  const ground=(u,v)=>{const [x,z]=churchAt(c,u,v);return Math.max(0,Math.min(3,t.height(x,z)-yb))}
  // A wall from (u0,v0) to (u1,v1), its texture fitted to whole bays and to the wall's height.
  const tiers=!gothic&&form==='town'&&E>13?2:1,tall=Math.max(4,Math.round(E/tiers)),bay=form==='hall'?3.4:4.5
  const side=(s,[u0,v0],[u1,v1],h=E,rows=tiers)=>{
    const n=Math.max(1,Math.round(Math.hypot(u1-u0,v1-v0)/bay))
    s.quad(P(u0,v0,-.8),P(u1,v1,-.8),P(u1,v1,h),P(u0,v0,h),[0,-.8*rows/h],[n,-.8*rows/h],[n,rows],[0,rows])
  }
  const bare=([u0,v0],[u1,v1],y0,y1)=>{const l=Math.hypot(u1-u0,v1-v0)/4;plain.quad(P(u0,v0,y0),P(u1,v1,y0),P(u1,v1,y1),P(u0,v0,y1),[0,y0/4],[l,y0/4],[l,y1/4],[0,y1/4])}
  // A house of walls under a gabled roof: the ridge runs along u when along is true. The long sides have the windows.
  // cut: a tower stands in the first end, from cut[0] to cut[1] across: no roof hangs over there.
  function hall(u0,u1,v0,v1,eaves,ridge,along,windows=true,cut=null){
    const [a0,a1,b0,b1]=along?[u0,u1,v0,v1]:[v0,v1,u0,u1],m=(b0+b1)/2,o=.45,q=(a,b)=>along?[a,b]:[b,a],Q=(a,b,y)=>P(...q(a,b),y)
    const slope=(ridge-eaves)/((b1-b0)/2),low=eaves-o*slope
    for(const [b,d] of [[b0,-1],[b1,1]]){
      windows?side(walls,q(a0,b),q(a1,b),eaves):bare(q(a0,b),q(a1,b),-.8,eaves)
      const f=cut?a0-.05:a0-o
      flat('roof',Q(f,b+d*o,low),Q(a1+o,b+d*o,low),Q(a1+o,m,ridge),Q(f,m,ridge))
      flat('trim',Q(f,b+d*o,low-.22),Q(a1+o,b+d*o,low-.22),Q(a1+o,b+d*o,low),Q(f,b+d*o,low))
      const [x0,y0]=q(a0,b+d*-.05),[x1,y1]=q(a1,b+d*.2);block('trim',Math.min(x0,x1),Math.max(x0,x1),Math.min(y0,y1),Math.max(y0,y1),eaves-.75,eaves-.3)
    }
    for(const [a,d] of [[a0,-1],[a1,1]]){
      bare(q(a,b0),q(a,b1),-.8,eaves);plain.tri(Q(a,b0,eaves),Q(a,b1,eaves),Q(a,m,ridge),[0,eaves/4],[(b1-b0)/4,eaves/4],[(m-b0)/4,ridge/4])
      // The verge under the roof's end.
      for(const [b,k] of [[b0,-1],[b1,1]]){
        const x=cut&&d<0?a-.12:a+d*o,to=cut&&d<0?(k<0?cut[0]:cut[1]):m,y=ridge-Math.abs(to-m)*slope
        flat('trim',Q(x,b+k*o,low),Q(x,to,y),Q(x,to,y-.42),Q(x,b+k*o,low-.42))
      }
    }
    band('plinth',[u0,u1,v0,v1],.12,-.8,.55)
    if(skin!=='brick'||form!=='country')for(const u of [u0,u1])for(const v of [v0,v1])block(skin==='stone'||skin==='wood'?'trim':'frame',u-(u===u0?.1:.5),u+(u===u0?.5:.1),v-(v===v0?.1:.5),v+(v===v0?.5:.1),0,eaves-.3)
  }
  // B1607: a ruin's nave stands roofless up to c.ruin, its windows open holes; the rest (the choir) keeps its roof.
  if(c.ruin){
    for(const v of [0,W])side(open,[c.ruin,v],[0,v]);side(open,[0,0],[0,W])
    hall(c.ruin,L,0,W,E,R,true)
  }else hall(0,L,0,W,E,R,true,true,plan.towers.length===1&&c.porch<1?[(W-c.towers[0])/2-.2,(W+c.towers[0])/2+.2]:null)
  if(c.transept){
    const [u0,u1,v0,v1]=c.transept;hall(u0,u1,v0,v1,E,R,false,false)
    for(const [v,d] of [[v0,-1],[v1,1]])for(const k of [.3,.7])windowOn((s,y,o)=>P(s,v+d*o,y),u0+(u1-u0)*k,1.1,E*.25,E*.8)
  }
  // Buttresses between the bays of a pointed-arch church.
  if(gothic&&!c.ruin){
    const n=Math.max(1,Math.round(L/bay))
    for(let k=1;k<n;k++)for(const [v,d] of [[0,-1],[W,1]]){const u=L*k/n;block('wall',u-.4,u+.4,Math.min(v,v+d*.9),Math.max(v,v+d*.9),-.8,E*.72)}
  }
  yield
  // The apse: a half ring of walls behind the nave with a roof falling from its gable.
  if(c.apse){
    const r=W/2-Math.min(2.5,W*.14),n=6,ae=E*.8,pts=[...Array(n+1)].map((_,k)=>{const a=-Math.PI/2+Math.PI*k/n;return [L+Math.cos(a)*c.apse,W/2+Math.sin(a)*r]})
    pts.forEach((p,i)=>{if(!i)return;side(walls,pts[i-1],p,ae,1);flat('roof',P(...pts[i-1],ae),P(...p,ae),P(L,W/2,ae+(R-E)*.8))})
    bare([L,W/2-r],[L,W/2+r],0,ae)
  }else if(!c.ruin)windowOn((s,y,d)=>P(L+d,s,y),W/2,Math.min(1.3,W*.1),E*.3,Math.min(E*.95,E*.3+6))
  const front=(s,y,d)=>P(-d,s,y)
  const [size,shaft,tip]=c.towers
  // B1548: one tower in the middle of the front, out of it by the porch (church-plan.js), or two on its corners.
  plan.towers.forEach(({u,v},k)=>{
    // A hand's breadth proud of the nave's walls, so the faces do not fight.
    const d=.25,a=[u-d,u+size+d,v-d,v+size+d],[u0,u1,v0,v1]=a,stage=Math.max(3.4,Math.min(7,size*.85,shaft-E*.6)),low=shaft-stage,half=size/2+d,mu=u+size/2,mv=v+size/2
    const ring=[[u0,v0],[u1,v0],[u1,v1],[u0,v1],[u0,v0]]
    ring.forEach((p,i)=>{if(!i)return;const o=ring[i-1];bare(o,p,-.8,low);bell.quad(P(...o,low),P(...p,low),P(...p,shaft),P(...o,shaft),[0,0],[1,0],[1,1],[0,1])})
    band('plinth',a,.12,-.8,.7);band('trim',a,.16,low-.18,low+.18);band('trim',a,.38,shaft-.35,shaft+.15)
    if(skin!=='brick')for(const x of [u0,u1])for(const z of [v0,v1])block(skin==='plaster'?'frame':'trim',x-(x===u0?.1:.45),x+(x===u0?.45:.1),z-(z===v0?.1:.45),z+(z===v0?.45:.1),0,shaft-.35)
    // One narrow window above the nave's roof on the three outer sides.
    const y=Math.max(R+1,low*.72)
    if(low-y>3)for(const M of [(s,h,o)=>P(u0-o,mv+s,h),(s,h,o)=>P(mu+s,v0-o,h),(s,h,o)=>P(mu+s,v1+o,h)])windowOn(M,0,.42,y,Math.min(low-.8,y+2.4))
    t.solids.push(solidOf(plan.towers[k].line,yb+shaft))
    const s=shaft+.15,H=tip-s
    flat('spire',P(u0-.38,v0-.38,s),P(u1+.38,v0-.38,s),P(u1+.38,v1+.38,s),P(u0-.38,v1+.38,s))
    // B1607: a tower cut off flat (a ruin) has a low parapet round its top instead of a spire.
    if(!c.spire){band('trim',a,.38,s,s+.9);return}
    const helm=c.helm
    if(helm==='onion'){
      const r=Math.min(half*.52,H*.2),neck=r*.62,h=H-r*3.5
      turned('spire',mu,mv,[[half+.38,s],[half*.8,s+h*.3],[neck,s+h]],4)
      turned('wall',mu,mv,[[neck,s+h-.1],[neck,s+h+r*.9]]);cross(mu,mv,onion('spire',mu,mv,r,s+h+r*.9),.8)
      return
    }
    if(helm==='baroque'){
      turned('spire',mu,mv,[[half+.3,s],[half*1.02,s+H*.07],[half*.86,s+H*.15],[half*.5,s+H*.21],[half*.4,s+H*.23]])
      turned('wall',mu,mv,[[half*.38,s+H*.22],[half*.38,s+H*.36]])
      turned('spire',mu,mv,[[half*.54,s+H*.355],[half*.42,s+H*.42],[half*.17,s+H*.5],[0,tip]])
    }else if(helm==='pyramid')turned('spire',mu,mv,[[half+.38,s],[half*.8,s+Math.min(1.6,H*.12)],[0,tip]],4)
    else turned('spire',mu,mv,[[half+.2,s],[half*.74,s+Math.min(2.4,H*.14)],[0,tip]])
    // A small gable over each side of the belfry (Keila), or a pinnacle on each corner.
    if(helm==='gables'){
      const h=half*1.15,C=P(mu,mv,s+h)
      for(const [A,B,M] of [[[u0,v0],[u0,v1],[u0,mv]],[[u1,v0],[u1,v1],[u1,mv]],[[u0,v0],[u1,v0],[mu,v0]],[[u0,v1],[u1,v1],[mu,v1]]]){const top=P(...M,s+h);flat('wall',P(...A,s),P(...B,s),top);flat('spire',P(...A,s),top,C);flat('spire',P(...B,s),top,C)}
    }else if(form==='town'||gothic)for(const x of [u0+.3,u1-.3])for(const z of [v0+.3,v1-.3]){turned('trim',x,z,[[.42,s],[.42,s+1.3]],4);turned('spire',x,z,[[.55,s+1.3],[0,s+3.4]],4)}
    cross(mu,mv,tip-.2)
  })
  yield
  // The west front: the door in the tower or between the two, a round window over it, a window either side of the tower.
  const towers=plan.towers.length,one=towers===1,f=one?-c.porch-.25:0,M=(s,y,d)=>P(f-d,s,y),room=one?shaft-Math.max(3.4,Math.min(7,size*.85,shaft-E*.6)):E
  if(form!=='hall'){
    const floor=ground(f-1,W/2),r=one?Math.min(1.25,size*.19):1.4,top=Math.min(4.4,E*.6)
    portal(M,W/2,r,top,floor)
    if(gothic||form==='town'){const h=floor+top+.5;flat('trim',M(W/2-r-1,h-1.2,.46),M(W/2+r+1,h-1.2,.46),M(W/2,h+1.5,.46))}
    const y=floor+top+(gothic||form==='town'?3.6:2.4),big=Math.min(1.7,size*.2)
    if(y+big<(one?room:R-3))form==='orthodox'?windowOn(M,W/2,.55,y-1,y+1.2):round(M,W/2,y,one?big:2.2)
    // A tall tower has a high window between that and the belfry, unless one above the nave's roof is there already.
    if(one&&room-y-big>7&&room-Math.max(R+1,room*.72)<=3)windowOn(M,W/2,Math.min(1,size*.1),y+big+2,Math.min(room-1.4,y+big+8))
    const free=(W-size)/2
    if(one&&free>2.6)for(const s of [free/2,W-free/2])windowOn(front,s,Math.min(.7,free*.16),E*.3,E*.76)
  }else{
    // A prayer house: the door under a small roof (or in the porch the map shows), a tall window in the gable, a cross.
    const deep=c.porch>1.5,w=Math.min(size,W*.6),face=deep?(s,y,d)=>P(-c.porch-d,s,y):front,floor=ground(deep?-c.porch-1:-1,W/2),h=Math.min(E*.8,floor+3.6)
    if(deep)hall(-c.porch,0,W/2-w/2,W/2+w/2,h,h+w*.32,true,false)
    portal(face,W/2,.95,2.3,floor)
    if(!deep){
      const y=floor+3.1,C=(s,y,d)=>face(W/2+s,y,d)
      for(const k of [-1,1]){flat('roof',C(k*1.9,y,0),C(k*1.9,y,1.7),C(0,y+1.1,1.7),C(0,y+1.1,0));block('trim',-1.6,-1.45,W/2+k*1.6-.08,W/2+k*1.6+.08,floor-.6,y+.15)}
      flat('trim',C(-1.75,y+.02,1.62),C(1.75,y+.02,1.62),C(0,y+1.02,1.62))
    }
    const y0=Math.max(E*.8,h+(deep?w*.32:1.6)+.4)
    if(R-y0>2.6)windowOn(front,W/2,Math.min(.8,W*.07),y0,R-1.5)
    if(!deep)for(const k of [.2,.8])windowOn(front,W*k,.62,1.4,Math.min(E-.8,3.6))
    cross(-.3,W/2,R-.1,.8)
  }
  // The cupola of an orthodox church, over the crossing.
  if(form==='orthodox'&&L>11){
    const r=Math.min(2.4,W*.15),u=L*.62,y=R+r*.9
    turned('wall',u,W/2,[[r,R-r*1.3],[r,y]]);turned('trim',u,W/2,[[r+.18,y-.25],[r+.18,y+.05],[r*.6,y+.1]])
    for(let k=0;k<8;k++){const a=(k+1)*Math.PI/4;const D=(s,h)=>P(u+Math.cos(a)*(r+.04)-Math.sin(a)*s,W/2+Math.sin(a)*(r+.04)+Math.cos(a)*s,h);flat('glass',D(-r*.16,R-r*.35),D(r*.16,R-r*.35),D(r*.16,y-.45),D(-r*.16,y-.45))}
    cross(u,W/2,onion('spire',u,W/2,r*1.12,y),.7)
  }
  t.solids.push(solidOf(e.outline,yb+E))
  yield;g.add(walls.mesh(bays(skin,e.wall,tall,{gothic,square:form==='hall',frame})))
  yield;g.add(plain.mesh(plainOf(skin,e.wall)))
  yield;if(plan.towers.length)g.add(bell.mesh(belfry(skin,e.wall,gothic,frame)))
  const spire=c.spireColour||e.roofColour
  yield;g.add(tint.mesh(palette({trim:skin==='brick'?shade(e.wall,.8):skin==='stone'?shade(e.wall,.86):'#f4f1e8',frame,glass:'#2b3542',door:c.door||'#4a3122',roof:e.roofColour,spire,gold:'#c9a23c',plinth:'#8b877d',wall:e.wall,lead:'#aab2b8',dark:'#1d1712'})))
  if(c.ruin)g.add(open.mesh(bays(skin,e.wall,tall,{gothic,open:true,frame})))
}
const solidOf=(line,h)=>({line,h,minX:Math.min(...line.map(p=>p[0])),maxX:Math.max(...line.map(p=>p[0])),minZ:Math.min(...line.map(p=>p[1])),maxZ:Math.max(...line.map(p=>p[1]))})
