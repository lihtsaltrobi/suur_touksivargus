// B1925: the ground left between two pieces of pavement or footpath that nearly meet: pieces laid in the frames of two
// streets, of two stretches of a bend, of a path beside a pavement, of the paving to a house. Narrower than GAP.wide it is
// paved, not a strip of grass. Measured from the pieces' own edges, so a slit of a few centimetres is found as well.
// Pure, for streets.js build() and the tests.
export const GAP={wide:.8,step:.5,under:.05,level:.12,rounds:4}
const CELL=3,OUT=.004

// pieces: [{poly: a convex polygon [[x,z],…], y(x,z): its height, high: on a deck, not on the ground}]. own(x,z): whether a point is this tile's.
// Out: [{i, j: the pieces it lies between, poly}], a little under both.
export function* gaps(pieces,{own=()=>true,late=()=>false}={}){
  const out=[],planes=[],boxes=[]
  // The pieces by square cells: head, the last put in each, and from it to the ones before (list: piece, next).
  let west=Infinity,east=-Infinity,north=Infinity,south=-Infinity
  for(const {poly} of pieces)for(let k=0;k<poly.length;k++){const x=poly[k][0],z=poly[k][1];west=Math.min(west,x);east=Math.max(east,x);north=Math.min(north,z);south=Math.max(south,z)}
  if(!pieces.length)return out
  west-=1;north-=1
  const wide=Math.floor((east+1-west)/CELL)+1,deep=Math.floor((south+1-north)/CELL)+1,head=new Int32Array(wide*deep).fill(-1),list=[]
  const cell=(x,z)=>Math.floor((z-north)/CELL)*wide+Math.floor((x-west)/CELL)
  const all=[...pieces],put=({poly},n)=>{
    let turn=0,x0=Infinity,x1=-Infinity,z0=Infinity,z1=-Infinity
    for(let k=0;k<poly.length;k++){const x=poly[k][0],z=poly[k][1],q=poly[(k+1)%poly.length];turn+=x*q[1]-q[0]*z;x0=Math.min(x0,x);x1=Math.max(x1,x);z0=Math.min(z0,z);z1=Math.max(z1,z)}
    const p=[] // its sides as [nx, nz, c]: nx x + nz z + c > 0 outside
    for(let k=0;k<poly.length;k++){
      const g=poly[k],q=poly[(k+1)%poly.length],x=g[0],z=g[1],u=q[0],v=q[1],l=Math.hypot(u-x,v-z)
      if(l<1e-4)continue
      const s=turn>0?1:-1,nx=s*(v-z)/l,nz=-s*(u-x)/l;p.push(nx,nz,-nx*x-nz*z)
    }
    planes.push(p);boxes.push(x0,x1,z0,z1)
    for(let j=Math.max(0,Math.floor((z0-north)/CELL)),e=Math.min(deep-1,Math.floor((z1-north)/CELL));j<=e;j++)
      for(let i=Math.max(0,Math.floor((x0-west)/CELL)),e=Math.min(wide-1,Math.floor((x1-west)/CELL));i<=e;i++){list.push(n,head[j*wide+i]);head[j*wide+i]=list.length-2}
  }
  for(let n=0;n<pieces.length;n++){if(late())yield;put(pieces[n],n)}
  // Metres from x,z along nx,nz to the next piece on the level of piece n: 0 when one lies there, null when none is near.
  // Whether a piece of the filling lies there already.
  const paved=(x,z)=>{
    for(let e=head[cell(x,z)]??-1;e>=0;e=list[e+1])if(list[e]>=pieces.length){
      const p=planes[list[e]];let on=true
      for(let q=0;q<p.length&&on;q+=3)on=p[q]*x+p[q+1]*z+p[q+2]<=0
      if(on)return true
    }
    return false
  }
  let next=-1,round=0 // that piece; from the second round on the filling itself counts as pieces
  const across=(n,x,z,nx,nz)=>{
    const xa=nx<0?x+nx*GAP.wide:x,xb=nx<0?x:x+nx*GAP.wide,za=nz<0?z+nz*GAP.wide:z,zb=nz<0?z:z+nz*GAP.wide
    let best=null,last=-1
    const level=all[n].y;let y // asked for only where a piece is near: a bridge's height is dear
    for(let f=0;f<2;f++){
      const k=cell(x+nx*f*GAP.wide,z+nz*f*GAP.wide);if(k===last)break
      last=k
      for(let e=head[k]??-1;e>=0;e=list[e+1]){
        const m=list[e]
        if(boxes[4*m]>xb||boxes[4*m+1]<xa||boxes[4*m+2]>zb||boxes[4*m+3]<za||m===n||!round&&m>=pieces.length)continue
        const p=planes[m];let a=0,b=best??GAP.wide
        for(let q=0;q<p.length&&a<=b;q+=3){const d=p[q]*x+p[q+1]*z+p[q+2],v=p[q]*nx+p[q+1]*nz;if(v<-1e-9)a=Math.max(a,-d/v);else if(v>1e-9)b=Math.min(b,-d/v);else if(d>0)b=-1}
        if(a>b||best!==null&&a>=best)continue
        if((all[n].high||all[m].high)&&level&&all[m].y&&Math.abs(all[m].y(x+nx*a,z+nz*a)-(y??=level(x,z)))>GAP.level)continue
        best=a;next=m;if(best===0)return 0
      }
    }
    return best
  }
  // Round a bend the pieces laid spread like a fan: what is left between those is looked for once more, from their edges.
  for(let n=0,end=pieces.length;n<end;n++){
    if(late())yield
    const {poly}=all[n],p=planes[n]
    for(let k=0,q=0;k<poly.length;k++){
      const g=poly[k],h=poly[(k+1)%poly.length],x=g[0],z=g[1],u=h[0],v=h[1],l=Math.hypot(u-x,v-z)
      if(l<1e-4)continue
      const nx=p[q],nz=p[q+1];q+=3
      if(n>=pieces.length&&k%2===0)continue // a filling's ends lie under the pieces it was made for
      const m=Math.max(l>.15?2:1,Math.ceil(l/GAP.step)),dx=(u-x)/l,dz=(v-z)/l
      const look=d=>{const X=x+dx*d+nx*OUT,Z=z+dz*d+nz*OUT,w=across(n,X,Z,nx,nz);return {d,X,Z,w,j:w===null?-1:next}}
      let was=null,run=null // run: the piece of filling being made, from sample a to b
      const lay=()=>{
        if(!run)return
        const {a,b}=run,e=GAP.under,first=k=>all[k]?.from??k,at=(o,t,f)=>[o.X+nx*t+dx*e*f,o.Z+nz*t+dz*e*f]
        const i=first(n),fill={i,j:first(a.w>b.w?a.j:b.j),poly:[at(a,-e,-1),at(b,-e,1),at(b,b.w+e,1),at(a,a.w+e,-1)]}
        out.push(fill);all.push({poly:fill.poly,y:all[i].y,high:all[i].high,from:i});put(fill,all.length-1);run=null
      }
      for(let s=0;s<=m;s++){
        let b=look(Math.min(l-.01,Math.max(.01,l*s/m))),a=was;was=b
        if(!s||!a.w&&!b.w)continue
        // Paved already, or open, at one end: up to there, the whole width.
        if(!a.w||!b.w){
          let last=a.w?a:b,past=a.w?b:a
          for(let q=0;q<5;q++){const e=look((last.d+past.d)/2);if(e.w)last=e;else past=e}
          if(a.w)b=last;else a=last
        }
        // The middle of the gap a share f along; the piece on the other side has found the same ground, or some of it.
        const mid=f=>{const w=(a.w+(b.w-a.w)*f)/2;return [a.X+(b.X-a.X)*f+nx*w,a.Z+(b.Z-a.Z)*f+nz*w]}
        if(!own(...mid(.5))||[.1,.5,.9].every(f=>paved(...mid(f))))continue
        // On in one piece while the other edge runs straight.
        if(run&&run.b===a&&Math.abs(run.a.w+(b.d-run.a.d)*(a.w-run.a.w)/(a.d-run.a.d)-b.w)<.01)run.b=b
        else{lay();run={a,b}}
      }
      lay()
    }
    if(n===end-1&&round<GAP.rounds){round++;end=all.length}
  }
  return out
}
