// B2114: a small maker of shapes for the cab of a lorry (cab-art.js): plain pieces with a colour, all into one mesh. how, for each corner:
// which joint carries it (0 the cab itself), how much of the day's light gets there (light()), how it glows after dark, and whose colour
// it is (0 its own, 1 the lorry's paint, 2 the driver's skin, 3 his sleeve). Pure numbers: no three.js, so the tests read it too.
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],mul=(a,k)=>[a[0]*k,a[1]*k,a[2]*k]
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const unit=a=>{const l=Math.hypot(...a)||1;return mul(a,1/l)},mix=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k)
const linear=c=>[c>>16&255,c>>8&255,c&255].map(v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4})
export {sub,add,mul,dot,cross,unit,mix}
export function shape(){
  const pos=[],nor=[],col=[],how=[]
  let joint=0,glow=0,tint=0,frame=null
  // A place of its own for a piece: turned by yaw, pitch and roll and put at p.
  const turned=(v,f)=>{
    let [x,y,z]=v;const {r:[a,b,c]}=f;let t
    t=Math.cos(c)*x-Math.sin(c)*y;y=Math.sin(c)*x+Math.cos(c)*y;x=t
    t=Math.cos(b)*y-Math.sin(b)*z;z=Math.sin(b)*y+Math.cos(b)*z;y=t
    t=Math.cos(a)*x+Math.sin(a)*z;z=-Math.sin(a)*x+Math.cos(a)*z;x=t
    return [x,y,z]
  }
  const put=v=>{for(let f=frame;f;f=f.up)v=add(turned(v,f),f.p);return v},way=v=>{for(let f=frame;f;f=f.up)v=turned(v,f);return v}
  const corner=(v,n,c)=>{pos.push(...v);nor.push(...n);col.push(...c);how.push(joint,1,glow,tint)}
  const colour=c=>typeof c==='number'?linear(c):c
  const S={pos,nor,col,how,
    // Everything made in f hangs on that joint, glows so much, has that colour's owner, or lies in a frame of its own.
    on(j,f){const was=joint;joint=j;f();joint=was},
    lit(g,f){const was=glow;glow=g;f();glow=was},
    of(t,f){const was=tint;tint=t;f();tint=was},
    at(p,r,f){frame={p,r,up:frame};f();frame=frame.up},
    // Three corners or four, the front the side they go round against the clock. ns: a way for each corner, for round things.
    tri(a,b,c,k,ns){k=colour(k);const n=ns?null:way(unit(cross(sub(b,a),sub(c,a))));[a,b,c].forEach((v,i)=>corner(put(v),n||way(ns[i]),Array.isArray(k[0])?k[i]:k))},
    quad(a,b,c,d,k,ns){k=colour(k);S.tri(a,b,c,k,ns&&[ns[0],ns[1],ns[2]]);S.tri(a,c,d,k,ns&&[ns[0],ns[2],ns[3]])},
    // A large face in parts, so that the light can change across it. at(u,v) may push a point about, tone(u,v) its colour.
    sheet(a,b,c,d,nu,nv,k,at,tone){
      k=colour(k);const p=(i,j)=>{const u=i/nu,v=j/nv,q=mix(mix(a,b,u),mix(d,c,u),v);return at?at(q,u,v):q}
      for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){const t=tone?colour(tone((i+.5)/nu,(j+.5)/nv)??k):k;S.quad(p(i,j),p(i+1,j),p(i+1,j+1),p(i,j+1),t)}
    },
    // A box round p, w wide, h high, d deep, with its edges cut by e.
    box(p,[w,h,d],k,e=0){
      const [x,y,z]=[w/2,h/2,d/2];k=colour(k)
      if(!e){
        const q=(i,j,l)=>add(p,[i*x,j*y,l*z])
        S.quad(q(-1,-1,1),q(1,-1,1),q(1,1,1),q(-1,1,1),k);S.quad(q(1,-1,-1),q(-1,-1,-1),q(-1,1,-1),q(1,1,-1),k)
        S.quad(q(1,-1,1),q(1,-1,-1),q(1,1,-1),q(1,1,1),k);S.quad(q(-1,-1,-1),q(-1,-1,1),q(-1,1,1),q(-1,1,-1),k)
        S.quad(q(-1,1,1),q(1,1,1),q(1,1,-1),q(-1,1,-1),k);S.quad(q(-1,-1,-1),q(1,-1,-1),q(1,-1,1),q(-1,-1,1),k);return
      }
      // Rings from the back to the front: small, full, full, small.
      const ring=(s,l)=>{const a=x-s,b=y-s,c=e*.9;return [[-a+c,-b],[a-c,-b],[a,-b+c],[a,b-c],[a-c,b],[-a+c,b],[-a,b-c],[-a,-b+c]].map(([u,v])=>add(p,[u,v,l]))}
      const rows=[ring(e,-z),ring(0,-z+e),ring(0,z-e),ring(e,z)]
      for(let r=0;r<3;r++)for(let i=0;i<8;i++){const j=(i+1)%8;S.quad(rows[r][i],rows[r+1][i],rows[r+1][j],rows[r][j],k,null)}
      for(let i=1;i<7;i++){S.tri(rows[3][0],rows[3][i],rows[3][i+1],k);S.tri(rows[0][0],rows[0][i+1],rows[0][i],k)}
    },
    // A round bar from a to b; ends: closed.
    rod(a,b,r0,r1,n,k,ends=true){
      k=colour(k);const d=unit(sub(b,a)),u=unit(cross(d,Math.abs(d[1])<.9?[0,1,0]:[1,0,0])),v=cross(d,u),o=i=>add(mul(u,Math.cos(i/n*2*Math.PI)),mul(v,Math.sin(i/n*2*Math.PI)))
      for(let i=0;i<n;i++){
        const p=o(i),q=o(i+1);S.quad(add(a,mul(p,r0)),add(a,mul(q,r0)),add(b,mul(q,r1)),add(b,mul(p,r1)),k,[p,q,q,p])
        if(ends){if(r0>0)S.tri(a,add(a,mul(q,r0)),add(a,mul(p,r0)),k);if(r1>0)S.tri(b,add(b,mul(p,r1)),add(b,mul(q,r1)),k)}
      }
    },
    // A tube along points.
    tube(points,r,n,k){for(let i=1;i<points.length;i++)S.rod(points[i-1],points[i],Array.isArray(r)?r[i-1]:r,Array.isArray(r)?r[i]:r,n,k,i===1||i===points.length-1)},
    // A ball, or an egg.
    ball(p,[x,y,z],nu,nv,k){
      k=colour(k);const at=(i,j)=>{const a=i/nu*2*Math.PI,b=(j/nv-.5)*Math.PI;return [Math.cos(a)*Math.cos(b),Math.sin(b),-Math.sin(a)*Math.cos(b)]},q=n=>add(p,[n[0]*x,n[1]*y,n[2]*z]),m=n=>unit([n[0]/x,n[1]/y,n[2]/z])
      for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){const a=at(i,j),b=at(i+1,j),c=at(i+1,j+1),d=at(i,j+1);if(j>0)S.tri(q(a),q(b),q(c),k,[m(a),m(b),m(c)]);if(j<nv-1)S.tri(q(a),q(c),q(d),k,[m(a),m(c),m(d)]);else if(j===nv-1&&j===0);}
    },
    // A ring of a tube, lying in the plane x, z round the origin.
    hoop(R,r,nu,nv,k,flat=1){
      k=colour(k);const at=(i,j)=>{const a=i/nu*2*Math.PI,b=j/nv*2*Math.PI,n=[Math.cos(a)*Math.cos(b),Math.sin(b),Math.sin(a)*Math.cos(b)];return [[Math.cos(a)*R+n[0]*r,n[1]*r*flat,Math.sin(a)*R+n[2]*r],n]}
      for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){const [a,m]=at(i,j),[b,n]=at(i,j+1),[c,o]=at(i+1,j+1),[d,q]=at(i+1,j);S.quad(a,b,c,d,k,[m,n,o,q])}
    },
    // A cut across x: the points [z, y] of its outline from the front edge on, drawn from x0 to x1 in n parts. shift(x): how far it is pushed.
    along(points,x0,x1,n,k,shift=()=>[0,0]){
      const ks=Array.isArray(k)?k:points.slice(1).map(()=>k)
      for(let i=0;i<n;i++){
        const xa=x0+(x1-x0)*i/n,xb=x0+(x1-x0)*(i+1)/n,sa=shift(xa),sb=shift(xb),at=(q,x,s)=>[x,q[1]+s[1],q[0]+s[0]]
        for(let j=1;j<points.length;j++)S.quad(at(points[j-1],xb,sb),at(points[j-1],xa,sa),at(points[j],xa,sa),at(points[j],xb,sb),ks[j-1])
      }
    }
  }
  return S
}
// How much of the sky each corner sees through the panes ([corner, side, side] each), as a soft share from 0 to 1; what is under the dash
// or behind the seats gets little.
export function* light(S,panes){
  const spots=[]
  for(const [o,u,v] of panes)for(let i=0;i<3;i++)for(let j=0;j<2;j++)spots.push([add(o,add(mul(u,(i+.5)/3),mul(v,(j+.5)/2))),Math.hypot(...cross(u,v))/6])
  for(let i=0;i<S.pos.length/3;i++){
    const p=S.pos.slice(i*3,i*3+3),n=S.nor.slice(i*3,i*3+3);let sum=0
    for(const [q,size] of spots){const d=sub(q,p),r=dot(d,d)+.05,c=dot(d,n)/Math.sqrt(r);sum+=size*(Math.max(0,c)*.8+.2)/r}
    const deep=Math.min(1,Math.max(0,(p[1]-.1)/.95))
    S.how[i*4+1]=Math.min(1,.16+.42*sum*(.35+.65*deep))
    if(i%6000===5999)yield
  }
}
