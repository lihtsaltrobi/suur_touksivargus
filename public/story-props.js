// B1283: the town's small stories (story-props-rules.js has the rules): at the doors of the houses a mat, mailboxes
// and the stairwell's notice board; on the balconies flower boxes, washing, a bike, skis or a sled; in the windows the
// advent candles and lights of winter and an open window in summer (houseStories, from facades.js beside the
// utilities); in the yards behind the blocks a washing line, a sandpit with toys, the bins with an old sofa or
// cupboard, a snowman or raked leaves; on the street bike racks with locked, stripped and stolen bikes, a shopping cart
// left behind, a glove or hat put on a bollard, a bag of empty bottles by a bin and leaf piles under the trees
// (street-stories.js, from road-art.js after the street's utilities). All of it is boxes in the tile's facade kits
// (facade-kits.js), so it adds instances to their meshes and no draw calls; each part has its own distance where it
// flattens and goes (farAt), the small ones near, the big ones with the walls. The big ones (the bins, sofa, cupboard,
// cart, rack and the washing line's poles) are solid (props-rules.js) with a contact pad; the rest is in nobody's way.
import {now} from './season.js'
import {SIGN,ROOM,LAMP} from './lit-rules.js'
import {STORY,PAINTS,DOORS,matDepth,amountsOf,leanOf,doorPlan,besideDoor,boardSpot,balconyPlan,windowsOf,windowPlan,lightsOf,
  laundryPieces,pickOf,farAt,hash} from './story-props-rules.js'

// --- a frame to build in: origin o, right R, up U, forward F (F × R = U) -------------------------------------------
const add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k]
const scale=(a,k)=>[a[0]*k,a[1]*k,a[2]*k]
export function frame(o,fx,fz){
  const l=Math.hypot(fx,fz)||1;fx/=l;fz/=l
  return {o,R:[fz,0,-fx],U:[0,1,0],F:[fx,0,fz]}
}
export const at=(f,[r,u,w])=>add(add(add(f.o,f.R,r),f.U,u),f.F,w)
export const moved=(f,p)=>({...f,o:at(f,p)})
// Turned about R (the nose up by a), U (to the right by a) or F (rolled over to the right by a).
export const pitch=(f,a)=>{const c=Math.cos(a),s=Math.sin(a);return {...f,F:add(scale(f.F,c),f.U,s),U:add(scale(f.U,c),f.F,-s)}}
export const yaw=(f,a)=>{const c=Math.cos(a),s=Math.sin(a);return {...f,F:add(scale(f.F,c),f.R,s),R:add(scale(f.R,c),f.F,-s)}}
export const roll=(f,a)=>{const c=Math.cos(a),s=Math.sin(a);return {...f,R:add(scale(f.R,c),f.U,s),U:add(scale(f.U,c),f.R,-s)}}
// A box at c (its middle, in the frame) dr wide, du high and dw long; it sinks into its own foot as it fades.
function box(kits,f,c,[dr,du,dw],colour,opts){return kits.solid(at(f,c),f.F,f.R,f.U,dw,dr,du,colour,opts)}
// A bar of thickness th from p to q (both in the frame, the same r).
function bar(kits,f,p,q,th,colour,opts){
  const du=q[1]-p[1],dw=q[2]-p[2],len=Math.hypot(du,dw)
  if(len<1e-4)return
  return box(kits,pitch(moved(f,[(p[0]+q[0])/2,(p[1]+q[1])/2,(p[2]+q[2])/2]),Math.atan2(du,dw)),[0,0,0],[th,th,len],colour,opts)
}
// A wheel D across in the frame's U-F plane: its tyre an octagon of eight bars, its hub in the middle.
function wheel(kits,f,c,D,th,colour,opts){
  const g=moved(f,c),r=D/2-th/2,side=2*r*Math.tan(Math.PI/8)+th*.4
  for(let k=0;k<8;k++){
    const a=(k+.5)*Math.PI/4
    box(kits,pitch(moved(g,[0,Math.sin(a)*r*Math.cos(Math.PI/8),Math.cos(a)*r*Math.cos(Math.PI/8)]),a+Math.PI/2),[0,0,0],[th*.8,th,side],colour,opts)
  }
  box(kits,g,[0,0,0],[th*1.5,.07,.07],PAINTS.metal,TINY)
}
// A ball (or a mound): four bars D long and D × tan 22.5° wide, turned 45° from each other about U, make a regular
// octagon from above; its top chamfered.
function ball(kits,f,c,D,h,colour,opts){
  const g=moved(f,c),o={...opts,chamfer:D*6}
  for(let k=0;k<4;k++)box(kits,yaw(g,k*Math.PI/4),[0,0,0],[D*.4142,h,D],colour,o)
}
// The distances things go at: a glove or a toy near, a bike or mailboxes further, a sofa with the walls.
const TINY={far:farAt(35)},SMALL={far:farAt(60)},MID={far:farAt(85)},BIG={far:1}

// --- the things ---------------------------------------------------------------------------------------------------
// A bike standing in frame f (its middle between the wheels on the ground, F to its front). front false: only the back
// wheel left, its fork down on the ground.
// back false: its back wheel and stays left out (stood on a balcony, where the rail hides them).
export function bike(kits,f,colour,{front=true,lock=true,back=true}={}){
  const B=STORY.bike,r=B.wheel/2,b=B.base/2
  if(!front)f=moved(pitch(moved(f,[0,0,-b]),-Math.atan2(r,2*b)),[0,0,b])
  if(back)wheel(kits,f,[0,r,-b],B.wheel,.05,PAINTS.tyre,SMALL)
  if(front)wheel(kits,f,[0,r,b],B.wheel,.05,PAINTS.tyre,SMALL)
  const bb=[0,.3,-.08],seat=[0,.84,-.26],head=[0,.86,.36],low=[0,.72,.4]
  bar(kits,f,bb,seat,.04,colour,SMALL)
  bar(kits,f,seat,head,.035,colour,SMALL)
  bar(kits,f,bb,low,.045,colour,SMALL)
  if(back){bar(kits,f,bb,[0,r,-b],.03,colour,TINY);bar(kits,f,seat,[0,r,-b],.025,colour,TINY)}
  bar(kits,f,head,[0,r,b],.035,PAINTS.metal,SMALL)
  bar(kits,f,head,[0,1,.32],.035,PAINTS.metal,TINY)
  box(kits,f,[0,.97,.32],[.56,.035,.035],PAINTS.saddle,SMALL)
  box(kits,f,[0,.9,-.28],[.12,.06,.26],PAINTS.saddle,SMALL)
  if(lock)box(kits,f,[0,.45,-.08],[.07,.18,.05],PAINTS.lock,TINY)
}
// A rack q (story-props-rules.js rackAt) at height y, its slots plan (rackPlan): the hoops along the street, a bike
// either side of each.
export function rack(kits,q,y,slots){
  const R=STORY.rack,f=frame([q.x,y,q.z],q.tx,q.tz),hoops=Math.round(q.len/R.step)
  for(let h=0;h<hoops;h++){
    const w=(h-(hoops-1)/2)*R.step
    for(const s of [-1,1])box(kits,f,[0,R.high/2,w+s*R.hoop/2],[.05,R.high,.05],PAINTS.hoop,MID)
    box(kits,f,[0,R.high-.025,w],[.05,.05,R.hoop+.05],PAINTS.hoop,MID)
  }
  for(const s of slots){
    const w=(s.hoop-(hoops-1)/2)*R.step,side=s.side*.3,turn=hash(q.x+w,q.z+s.side,111)<.5?0:Math.PI,colour=pickOf(PAINTS.frames,hash(q.x+w,q.z,112+s.side))
    const g=yaw(moved(f,[side,0,w]),turn)
    if(s.state==='bike')bike(kits,g,colour)
    else if(s.state==='oneWheel')bike(kits,g,colour,{front:false})
    else if(s.state==='lock'){
      // The cut U-lock: its shackle still round the hoop, the body on the ground under it.
      box(kits,f,[s.side*.04,R.high-.12,w+.12],[.03,.16,.11],PAINTS.metal,TINY)
      box(kits,yaw(moved(f,[side*1.2,.025,w+.2]),.6),[0,0,0],[.05,.05,.17],PAINTS.lock,TINY)
      box(kits,yaw(moved(f,[side*.9,.015,w-.1]),-.4),[0,0,0],[.025,.025,.14],PAINTS.metal,TINY)
    }
  }
}
// A shopping cart in frame f (F its nose); tipped: on its side.
export function cart(kits,f,tipped=false){
  const C=STORY.cart,c=PAINTS.cart,rim=PAINTS.rim,top=.92
  if(tipped)f=moved(roll(f,Math.PI/2),[C.w/2+.01,0,0]) // on its side: its own right is up now
  for(const s of [-1,1]){
    bar(kits,f,[s*.2,.12,-.4],[s*.2,.12,.42],.03,rim,SMALL)
    for(const k of [-1,1])box(kits,f,[s*.22,.05,k*.36],[.04,.1,.1],PAINTS.tyre,TINY)
    // The wire sides: a pale mesh in a dark rim.
    box(kits,f,[s*.27,.69,0],[.012,.42,C.l-.06],c,MID)
    box(kits,f,[s*.275,top,0],[.025,.025,C.l],rim,SMALL)
    box(kits,f,[s*.275,.47,0],[.025,.025,C.l],rim,SMALL)
  }
  box(kits,f,[0,.46,0],[C.w-.04,.02,C.l-.04],c,MID)
  for(const s of [-1,1]){
    box(kits,f,[0,.68,s*(C.l/2-.02)],[C.w-.06,.42,.012],c,MID)
    box(kits,f,[0,top,s*(C.l/2-.02)],[C.w,.025,.025],rim,SMALL)
  }
  bar(kits,f,[0,top,-C.l/2],[0,.99,-C.l/2-.12],.03,rim,TINY)
  box(kits,f,[0,1,-C.l/2-.12],[C.w+.04,.045,.045],PAINTS.handle,SMALL)
}
// An old sofa or cupboard put out by the bins, in frame f (F its front).
export function sofa(kits,f,colour){
  const S=STORY.sofa
  box(kits,f,[0,.21,0],[S.w-.3,.42,S.d],colour,BIG)
  box(kits,f,[0,.62,-S.d/2+.12],[S.w-.3,.42,.24],colour,BIG)
  for(const s of [-1,1]){
    box(kits,f,[s*(S.w/2-.15),.3,0],[.3,.6,S.d],colour,BIG)
    box(kits,f,[s*.4,.47,.06],[.76,.1,S.d-.3],colour,MID)
  }
}
export function cupboard(kits,f){
  const C=STORY.cupboard
  box(kits,f,[0,C.h/2,0],[C.w,C.h,C.d],PAINTS.wood,BIG)
  box(kits,f,[0,C.h*.52,C.d/2],[.015,C.h-.25,.02],PAINTS.arch,TINY)
  for(const s of [-1,1])box(kits,f,[s*.07,C.h*.55,C.d/2+.01],[.03,.07,.03],PAINTS.metal,TINY)
}
// A big wheeled bin with its lid, in frame f (F its front).
export function wasteBin(kits,f,k){
  const B=STORY.bin,c=PAINTS.bins[k],lid=PAINTS.lids[k]
  box(kits,f,[0,.68,0],[B.w-.05,1.12,B.d-.08],c,BIG)
  box(kits,f,[0,1.27,-.02],[B.w,.07,B.d],lid,BIG)
  for(const s of [-1,1])for(const w of [-1,1])box(kits,f,[s*.55,.08,w*.38],[.08,.16,.16],PAINTS.tyre,TINY)
  box(kits,f,[0,1.12,-B.d/2],[B.w*.8,.04,.04],lid,TINY)
}
// A bag of empty bottles, their necks out of its top.
export function bottleBag(kits,f,seed=0){
  const G=STORY.bag
  box(kits,f,[0,G.h/2,0],[G.w,G.h,G.d],PAINTS.bag,SMALL)
  for(let k=0;k<4;k++)box(kits,f,[(k-1.5)*.085,G.h+.06,(hash(seed,k,113)-.5)*.1],[.045,.12,.045],pickOf(PAINTS.bottles,hash(k,seed,114)),TINY)
  for(const s of [-1,1])box(kits,f,[s*.1,G.h+.07,0],[.02,.14,.02],PAINTS.bag,TINY)
}
// A washing line: two T-poles span metres apart in frame f (F along the line), three lines, and washing if any.
export function washingLine(kits,f,washing,seed=0,down=0){
  const L=STORY.line,half=L.span/2
  for(const s of [-1,1]){
    box(kits,f,[0,(L.high-down)/2,s*half],[.06,L.high+down,.06],PAINTS.pole,BIG) // B2262: down: how far the ground falls off from f
    box(kits,f,[0,L.high-.03,s*half],[L.bar,.05,.05],PAINTS.pole,MID)
  }
  for(const r of [-.4,0,.4])box(kits,f,[r,L.high-.05,0],[.012,.012,L.span],PAINTS.pole,TINY)
  if(washing)for(const p of laundryPieces(L.span-.3,seed))box(kits,f,[(p.line-1)*.4,L.high-.06-p.h/2,-half+.15+p.at],[.02,p.h,p.w],p.colour,SMALL)
}
// A sandpit with its wooden frame and sand (snow in winter), and the toys left in it.
export function sandpit(kits,f,toys,seed=0,snowed=false){
  const S=STORY.sandpit.size,H=STORY.sandpit.h
  for(const s of [-1,1]){
    box(kits,f,[s*(S/2-.06),H/2,0],[.12,H,S],PAINTS.boards,BIG)
    box(kits,f,[0,H/2,s*(S/2-.06)],[S-.24,H,.12],PAINTS.boards,BIG)
  }
  box(kits,f,[0,H*.55,0],[S-.24,H*.3,S-.24],snowed?PAINTS.snow:PAINTS.sand,BIG) // under snow in winter
  if(!toys)return
  const r=k=>(hash(seed,k,115)-.5)*(S-.7),top=H*.7,c=k=>pickOf(PAINTS.toys,hash(seed,k,116))
  box(kits,f,[r(1),top+.09,r(2)],[.16,.18,.16],c(1),TINY)
  bar(kits,f,[r(3),top+.02,r(4)],[r(3),top+.05,r(4)+.4],.03,c(2),TINY)
  ball(kits,f,[r(5),top+.11,r(6)],.22,.22,c(3),TINY)
  const g=yaw(moved(f,[r(7),top,r(8)]),hash(seed,9,117)*6)
  box(kits,g,[0,.06,0],[.17,.09,.32],c(4),TINY);box(kits,g,[0,.15,.1],[.15,.1,.1],c(5),TINY)
  // And a toy left on the grass beside it.
  ball(kits,f,[S/2+.35,.1,r(10)],.2,.2,c(6),TINY)
}
// A snowman: three balls, coal eyes and buttons, a carrot nose and two stick arms; at times a bucket for a hat.
export function snowman(kits,f,seed=0){
  const D=STORY.snowman
  let u=0
  D.forEach((d,k)=>{const c=u+d*.45;ball(kits,f,[0,c,0],d,d*.92,PAINTS.snow,k?MID:BIG);u=c+d*.4})
  const head=u-D[2]*.4+D[2]*.45*.1
  box(kits,f,[0,head,D[2]/2+.06],[.04,.04,.16],PAINTS.carrot,TINY)
  for(const s of [-1,1])box(kits,f,[s*.07,head+.07,D[2]/2-.02],[.04,.04,.03],PAINTS.coal,TINY)
  const chest=D[0]*.9+D[1]*.45
  for(const k of [0,1])box(kits,f,[0,chest-.08+k*.14,D[1]/2-.01],[.04,.04,.03],PAINTS.coal,TINY)
  for(const s of [-1,1]){
    const g=roll(moved(f,[s*D[1]*.42,chest+.05,0]),-s*1.2)
    box(kits,g,[0,.22,0],[.03,.45,.03],PAINTS.stick,SMALL)
  }
  // A scarf round its neck and, at times, a bucket for a hat.
  const neck=D[0]*.9+D[1]*.85,scarf=pickOf(PAINTS.gloves,hash(seed,3,119))
  ball(kits,f,[0,neck-.02,0],D[2]*.95,.09,scarf,SMALL)
  box(kits,yaw(f,.3),[D[2]*.3,neck-.2,D[2]*.4],[.1,.3,.03],scarf,TINY)
  if(hash(seed,1,118)<.55)box(kits,f,[0,u+.08,0],[.22,.2,.22],pickOf(PAINTS.toys,hash(seed,2,119)),SMALL)
}
// A pile of raked leaves, and at times the rake left by it.
export function leafPile(kits,f,rake,seed=0){
  const P=STORY.pile,c1=pickOf(PAINTS.piles,hash(seed,1,120)),c2=pickOf(PAINTS.piles,hash(seed,2,121))
  ball(kits,f,[0,P.h*.25,0],P.r*2,P.h*.5,c1,BIG)
  ball(kits,yaw(f,.4),[.08,P.h*.6,-.05],P.r*1.3,P.h*.45,c2,MID)
  if(!rake)return
  const g=yaw(moved(f,[P.r+.3,0,0]),.3)
  bar(kits,g,[0,.02,-.6],[0,1.2,.25],.035,PAINTS.stick,SMALL)
  box(kits,g,[0,.04,-.66],[.45,.05,.06],PAINTS.hoop,SMALL)
}
// A glove or hat put on top of a post (q: lostThing), y the post's top.
export function lost(kits,x,y,z,q){
  const f=yaw(frame([x,y,z],0,1),q.turn)
  if(q.what==='glove'){
    box(kits,f,[0,.014,0],[.1,.028,.16],q.colour,{...TINY,chamfer:2})
    box(kits,yaw(f,.5),[.07,.014,.02],[.035,.026,.07],q.colour,TINY)
  }else{
    ball(kits,f,[0,.06,0],.2,.12,q.colour,TINY)
    box(kits,f,[0,.14,0],[.07,.06,.07],PAINTS.notes[0],TINY)
  }
}

// --- the houses ---------------------------------------------------------------------------------------------------
const pt=(s,u,out=0)=>[s.a.x+s.tx*u+s.nx*out,s.a.y+s.tz*u+s.nz*out]
// The stories of one house (facades.js add(), after its utilities): h as utilities.js houseUtilities takes it, u what
// that returned. Records the doors in kits.entrances for the yards and the street to keep clear of.
export function houseStories(kits,h,u,season=now.season){
  if(!u?.walls?.size)return 0
  const A=amountsOf({...h.look,tag:h.tag}),{plain,y,floors,rise,doors=[]}=h,from=kits.count
  let cx=0,cz=0
  for(const [x,z] of plain){cx+=x;cz+=z}
  const tags=kits.tags?.(cx/plain.length,cz/plain.length)||[],seed=Math.floor(hash(plain[0][0],plain[0][1],90)*1e4)
  const side=k=>hash(seed,k,122)<.5?1:-1
  for(const d of doors){
    const s=u.sides.find(s=>s.i===d.i),w=s&&u.walls.get(s)
    if(!w||!DOORS.mat.has(d.kind))continue
    const n=[s.nx,s.nz],[ex,ez]=pt(s,d.u,(d.out||0)+.8)
    const door={x:ex,z:ez,nx:n[0],nz:n[1],kind:d.kind,landing:d.landing}
    kits.entrances?.push(door)
    if(!A.door)continue
    const ds=Math.floor(hash(d.u+seed,d.i,110)*1e4),plan=doorPlan(d.kind,A.door,leanOf(tags,'door'),ds)
    door.plan=plan // for the debug inspector and the screenshots
    const [x,z]=pt(s,d.u)
    // B1964: the mat lies on the door's landing (matDepth), or is left out.
    const deep=matDepth(d.landing)
    if(plan.mat&&deep){
      const M=STORY.mat
      kits.slab(x,y+(d.step||0)+M.h/2,z,n,Math.min(M.w,d.dw||M.w),M.h,deep,pickOf(PAINTS.mats,hash(ds,4,123)),{out:(d.out||0)+M.out-M.d/2,...TINY})
    }
    if(plan.mail){
      const M=STORY.mail,many=d.kind==='stair',cols=many?M.cols:1,rows=many?M.rows:1,bw=cols*M.w,bh=rows*M.h,colour=pickOf(PAINTS.mail,hash(ds,5,124))
      // A block beside the stairwell on the wall, or one box beside the door (on the tower's face).
      const mu=many?besideDoor(w.rects,d,{w:bw,y0:M.y-.06,y1:M.y+bh+.06},side(1)):d.kind==='tower'?d.u+side(1)*(d.dw/2+.2+M.w/2):
        besideDoor(w.rects,{u:d.u,w:d.dw+.1},{w:bw,y0:M.y+.1,y1:M.y+bh+.2},side(1),.8)
      if(mu!=null){
        const [mx,mz]=pt(s,mu),out=d.kind==='tower'?d.out:0,y0=y+M.y+(many?0:.15)
        if(many)kits.slab(mx,y0+bh/2,mz,n,bw+.05,bh+.05,.03,PAINTS.metal,{out,...SMALL})
        for(let c=0;c<cols;c++)for(let r=0;r<rows;r++){
          const [bx,bz]=pt(s,mu+(c-(cols-1)/2)*M.w)
          kits.slab(bx,y0+(r+.5)*M.h,bz,n,M.w-.025,M.h-.025,M.d,colour,{out:out+.03,...SMALL})
          kits.slab(bx,y0+(r+.72)*M.h,bz,n,M.w*.55,.02,.01,PAINTS.coal,{out:out+.03+M.d,...TINY})
        }
        w.rects.push([mu-bw/2,mu+bw/2,M.y,M.y+bh+.2,'mail'])
      }
    }
    if(plan.board&&d.sw){
      // On the stairwell's face beside the leaf, else on the wall beside the stairwell (the mailboxes' other side).
      const B=STORY.board,off=boardSpot(d.sw,d.dw,-side(1))
      const bu=off!=null?d.u+off:besideDoor(w.rects,d,{w:B.w,y0:B.y-B.h/2-.06,y1:B.y+B.h/2+.06},-side(1),1)
      if(bu!=null){
        const [bx,bz]=pt(s,bu),out=off!=null?d.out||0:0
        kits.slab(bx,y+B.y,bz,n,B.w,B.h,B.d,PAINTS.board,{out,...SMALL})
        const notes=2+Math.floor(hash(ds,6,125)*3)
        for(let k=0;k<notes;k++){
          const [nx,nz]=pt(s,bu+(hash(ds,k,126)-.5)*(B.w-.14))
          kits.slab(nx,y+B.y+(hash(k,ds,127)-.5)*(B.h-.18),nz,n,.1,.14,.004,pickOf(PAINTS.notes,hash(ds,k,128)),{out:out+B.d,...TINY})
        }
        if(off==null)w.rects.push([bu-B.w/2,bu+B.w/2,B.y-B.h/2,B.y+B.h/2,'board'])
      }
    }
  }
  // The balconies.
  if(A.balcony)for(const [s,w] of u.walls){
    if(!w.columns.length)continue
    const n=[s.nx,s.nz],plan=balconyPlan(w.columns,floors,{season,share:A.balcony*leanOf(tags,'balcony'),seed:seed+s.i})
    for(const b of plan){
      if(w.dishes?.some(q=>q.c===b.c&&q.j===b.j))continue
      balcony(kits,s,n,w.columns[b.c],y+b.j*rise,b.what,seed+b.j*31+b.c)
    }
  }
  // The windows.
  if(A.lights||A.open){
    const storeys=s=>Array.from({length:floors},(_,j)=>({low:j*rise,high:(j+1)*rise,strip:j?h.upper:h.fronts&&!h.fronts.has(s.i)?h.style:h.ground,bays:Math.max(1,Math.round(s.len/3.3))}))
    // All the house's windows in a seeded order, so the few with a story are spread over its walls.
    const list=[]
    for(const [s,w] of u.walls)for(const o of windowsOf(s.len,storeys(s),w.rects,{shop:h.ground===6}))list.push({...o,u:o.u,s,k:hash(o.u+s.i*101,o.y,seed%997)})
    list.sort((p,q)=>p.k-q.k)
    for(const o of windowPlan(list,{season,lights:A.lights,open:A.open,lean:leanOf(tags,'lights'),seed}))windowStory(kits,o.s,[o.s.nx,o.s.nz],o,y,seed)
  }
  return kits.count-from
}
// What stands on one balcony (column c, its floor at f) of wall s.
function balcony(kits,s,n,c,f,what,seed){
  const out=c.depth,rail=f+c.rail,width=2*c.w,end=hash(seed,1,130)<.5?1:-1
  if(what==='flowers'){
    const [x,z]=pt(s,c.u),bw=width*.72
    kits.slab(x,rail-.04,z,n,bw,.17,.18,pickOf(PAINTS.flowerBox,hash(seed,2,131)),{out:out+.05,...MID})
    kits.slab(x,rail+.08,z,n,bw-.04,.09,.14,PAINTS.leaves,{out:out+.07,...SMALL})
    const k=3+Math.floor(hash(seed,3,132)*3),colour=pickOf(PAINTS.flowers,hash(seed,4,133))
    for(let i=0;i<k;i++){
      const [fx,fz]=pt(s,c.u+(i-(k-1)/2)*bw/k)
      kits.slab(fx,rail+.15,fz,n,.15,.1,.1,i%2&&hash(seed,i,134)<.4?PAINTS.flowers[2]:colour,{out:out+.08,...TINY})
    }
  }else if(what==='wash'){
    const line=rail+.8,o=out*.5,[x,z]=pt(s,c.u),span=width*.85
    kits.slab(x,line,z,n,span,.012,.012,PAINTS.pole,{out:o,...TINY})
    for(const p of laundryPieces(span-.1,seed,1)){
      const [px,pz]=pt(s,c.u-span/2+.05+p.at),h=Math.min(p.h,.65)
      kits.slab(px,line-h/2,pz,n,p.w,h,.02,p.colour,{out:o-.01,...SMALL})
    }
  }else if(what==='skis'){
    const u=c.u+end*(c.w-.3),colour=pickOf(PAINTS.skis,hash(seed,5,135))
    for(const k of [0,1]){const [x,z]=pt(s,u+k*.09);kits.slab(x,f+.88,z,n,.075,1.75,.025,colour,{out:out*.3,...SMALL})}
    for(const k of [0,1]){const [x,z]=pt(s,u-end*(.18+k*.05));kits.slab(x,f+.65,z,n,.02,1.3,.02,PAINTS.coal,{out:out*.3+.03,...TINY})}
  }else if(what==='sled'){
    const [x,z]=pt(s,c.u+end*(c.w*.45)),colour=pickOf(PAINTS.sled,hash(seed,6,136))
    kits.slab(x,rail-.3,z,n,.42,.72,.05,colour,{out:out+.06,...SMALL})
    for(const k of [-1,1]){const [rx,rz]=pt(s,c.u+end*(c.w*.45)+k*.16);kits.slab(rx,rail-.3,rz,n,.03,.8,.03,PAINTS.coal,{out:out+.11,...TINY})}
  }else if(what==='bike'){
    // Stood up on its back wheel at the balcony's end (its F up, its axle R out of the wall, so its own up U = F × R
    // runs along the wall), the front wheel and bars over the rail.
    const [x,z]=pt(s,c.u+end*(c.w-.62),out*.5),R=[n[0]*end,0,n[1]*end],U=[n[1]*end,0,-n[0]*end]
    bike(kits,{o:add([x,f+.85,z],U,-.5),R,U,F:[0,1,0]},pickOf(PAINTS.frames,hash(seed,7,137)),{lock:false,back:false})
  }
}
// A window's story: its Christmas lights or an open sash.
function windowStory(kits,s,n,o,y,seed){
  if(o.what==='candles'||o.what==='string'){
    if(o.what==='candles'){const [x,z]=pt(s,o.u);kits.slab(x,y+o.y+.06,z,n,Math.min(.62,o.w-.1),.03,.05,PAINTS.arch,{out:.02,...TINY})}
    for(const b of lightsOf(o,seed)){
      const [x,z]=pt(s,b.u)
      kits.slab(x,y+b.y,z,n,b.s,o.what==='candles'?b.s*1.5:b.s,.03,b.colour,{out:.03,lit:LAMP,far:farAt(90)})
    }
    // The string's wire, glowing a little along its sag.
    if(o.what==='string'){const [x,z]=pt(s,o.u);kits.slab(x,y+o.y+o.h-.11,z,n,o.w-.12,.018,.015,PAINTS.candle,{out:.025,lit:SIGN,far:farAt(90)})}
    return
  }
  const lit=hash(o.u+seed,o.y,138)<.4?ROOM:-1
  if(o.what==='tilt'){
    const [x,z]=pt(s,o.u)
    kits.slab(x,y+o.y+o.h-.11,z,n,o.w-.1,.15,.012,PAINTS.gap,{out:.01,lit,...SMALL})
  }else{
    const k=hash(o.u,seed,139)<.5?1:-1,[x,z]=pt(s,o.u+k*o.w/4),[hx,hz]=pt(s,o.u+k*(o.w/2-.06))
    // The casement swung in: half the window dark, the edge of the sash pale inside it.
    kits.slab(x,y+o.y+o.h/2,z,n,o.w/2-.05,o.h-.1,.012,PAINTS.gap,{out:.01,lit,...SMALL})
    kits.slab(hx,y+o.y+o.h/2,hz,n,.045,o.h-.14,.01,PAINTS.notes[0],{out:.022,...TINY})
  }
}
