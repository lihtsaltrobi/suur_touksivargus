// B2184: how the balls of a billiard table roll: pure numbers, a fixed step, and only + - * / and the square root, which every browser and Node round alike to
// the last bit (sines, hypot and pow are not, so none is used here). So the same shot ends the same everywhere: the server works it out and keeps the
// result, each page works it out again and shows it (docs/billiards.md). Metres and seconds; u along the table, v across it, 0, 0 its middle.
export const A=1.12,B=.56,R=.0286,HZ=1024,DT=1/HZ // half the length and the width between the cushions, a ball's radius, steps in a second
export const GRID=1e5 // places are kept and sent as whole numbers of 0.01 mm
const G=9.81,SLIDE=.14*G,ROLL=.011*G,SPIN=3,STOP=.005,HIT=.95,RAIL=.84,JAW=.6,GRIP=.17,LONGEST=40*HZ
// The six cushions, each with its two cut ends towards the pockets, as straight pieces: [u, v, u, v, how lively].
const CM=.0885,SM=.066
export const rails=[],pockets=[]
for(const s of [-1,1]){
  for(const e of [-1,1]){
    rails.push([e*SM,s*B,e*(A-CM),s*B,RAIL],[e*SM,s*B,e*(SM-.011),s*(B+.045),JAW],[e*(A-CM),s*B,e*(A-CM+.055),s*(B+.045),JAW])
    pockets.push({u:e*(A+.028),v:s*(B+.028),r:.066})
  }
  rails.push([s*A,-(B-CM),s*A,B-CM,RAIL],[s*A,-(B-CM),s*(A+.045),-(B-CM+.055),JAW],[s*A,B-CM,s*(A+.045),B-CM+.055,JAW])
  pockets.push({u:0,v:s*(B+.05),r:.056})
}
const lines=rails.map(([a,b,c,d,e])=>{const x=c-a,y=d-b;return {a,b,x,y,l:x*x+y*y,e}})

// The way of an aim: whole thousandths of a degree, 0 along +u, a quarter turn along +v.
export const TURN=360000
const PI=3.141592653589793
const small=x=>{const q=x*x;return x*(1-q/6*(1-q/20*(1-q/42*(1-q/72*(1-q/110)))))},large=x=>{const q=x*x;return 1-q/2*(1-q/12*(1-q/30*(1-q/56*(1-q/90*(1-q/132)))))}
export function way(a,out={}){
  a=(a%TURN+TURN)%TURN
  const n=Math.floor((a+TURN/8)/(TURN/4)),x=(a-n*(TURN/4))/TURN*2*PI,s=small(x),c=large(x),q=n%4
  out.u=q===0?c:q===1?-s:q===2?-c:s;out.v=q===0?s:q===1?c:q===2?-s:-c;return out
}
export const POWER=100,EDGE=50 // the strongest shot; how far from the ball's middle one may hit it, in hundredths of its radius
export const speedOf=p=>{const q=p/POWER;return .3+1.7*q+4.6*q*q}

// Where the balls stand before the break: the front one of the rack, and the line behind which the white one is laid.
export const FOOT=A/2,LINE=-A/2

export class Table{
  constructor(n=16){
    this.n=n;for(const k of ['u','v','x','y','ru','rv','w'])this[k]=new Float64Array(n) // place, speed (x, y), how it rolls (the speed that its spin would give), side spin
    this.on=new Uint8Array(n);this.go=new Uint8Array(n);this.hit=null // hit(kind, strength, ball, other): what one hears
    this.reset()
  }
  reset(){this.steps=0;this.first=-1;this.down=[];this.rails=0;this.moving=false}
  // places: [u, v, u, v…] in GRID, null for a ball that is down.
  lay(places){
    for(let i=0;i<this.n;i++){const u=places[i*2],v=places[i*2+1],on=u!=null&&v!=null;this.on[i]=on?1:0;this.u[i]=on?u/GRID:9;this.v[i]=on?v/GRID:9;this.x[i]=this.y[i]=this.ru[i]=this.rv[i]=this.w[i]=0;this.go[i]=0}
    this.reset();return this
  }
  places(){const out=[];for(let i=0;i<this.n;i++)if(this.on[i])out.push(Math.round(this.u[i]*GRID),Math.round(this.v[i]*GRID));else out.push(null,null);return out}
  // shot {a, p, x, y}: the way, the strength, and where the white ball is hit: x to the right, y up.
  strike({a,p,x=0,y=0}){
    const d=way(a),V=speedOf(p);this.reset();this.x[0]=V*d.u;this.y[0]=V*d.v
    const up=2.5*y/100*V;this.ru[0]=up*d.u;this.rv[0]=up*d.v;this.w[0]=-2.5*x/100*V;this.go[0]=1;this.moving=true
  }
  energy(){let e=0;for(let i=0;i<this.n;i++)if(this.on[i])e+=.5*(this.x[i]*this.x[i]+this.y[i]*this.y[i])+.2*(this.ru[i]*this.ru[i]+this.rv[i]*this.rv[i]+this.w[i]*this.w[i]);return e}
  step(){
    const {n,u,v,x,y,ru,rv,w,on,go}=this
    // The cloth: a ball slides until its spin suits its speed, then rolls and slows down.
    for(let i=0;i<n;i++){
      if(!go[i])continue
      const su=x[i]-ru[i],sv=y[i]-rv[i],slip=Math.sqrt(su*su+sv*sv)
      if(slip>3.5*SLIDE*DT){const k=SLIDE*DT/slip;x[i]-=k*su;y[i]-=k*sv;ru[i]+=2.5*k*su;rv[i]+=2.5*k*sv}
      else{
        const a=x[i]-su*2/7,b=y[i]-sv*2/7,s=Math.sqrt(a*a+b*b)
        if(s<=STOP){x[i]=y[i]=ru[i]=rv[i]=w[i]=0;go[i]=0;continue}
        const k=(s-ROLL*DT)/s;x[i]=ru[i]=a*k;y[i]=rv[i]=b*k
      }
      if(w[i]){const s=SPIN*DT;w[i]=w[i]>s?w[i]-s:w[i]<-s?w[i]+s:0}
      u[i]+=x[i]*DT;v[i]+=y[i]*DT
    }
    this.pairs()
    let any=false
    for(let i=0;i<n;i++){
      if(!go[i])continue
      const p=u[i]<0?-u[i]:u[i],q=v[i]<0?-v[i]:v[i]
      if(p>A-R||q>B-R)this.edge(i,p,q)
      if(go[i])any=true
    }
    this.steps++;if(this.steps>=LONGEST){x.fill(0);y.fill(0);go.fill(0);any=false}
    return this.moving=any
  }
  pairs(){
    const {n,u,v,x,y,on,go}=this
    for(let i=0;i<n;i++){
      if(!on[i])continue
      for(let j=i+1;j<n;j++){
        if(!on[j]||!go[i]&&!go[j])continue
        let a=u[j]-u[i];if(a>2*R||a<-2*R)continue
        let b=v[j]-v[i];if(b>2*R||b<-2*R)continue
        let d=a*a+b*b;if(d>=4*R*R)continue
        const p=x[j]-x[i],q=y[j]-y[i],near=a*p+b*q
        if(near<0){
          // Back to the moment they touched, for the right way of the blow; then on again.
          const s=p*p+q*q;let t=(near+Math.sqrt(near*near-s*(d-4*R*R)))/s;if(t>2*DT)t=2*DT
          a-=p*t;b-=q*t;d=Math.sqrt(a*a+b*b);const nu=a/d,nv=b/d,m=p*nu+q*nv
          if(m<0){
            const k=.5*(1+HIT)*m;u[i]-=x[i]*t;v[i]-=y[i]*t;u[j]-=x[j]*t;v[j]-=y[j]*t
            x[i]+=k*nu;y[i]+=k*nv;x[j]-=k*nu;y[j]-=k*nv;u[i]+=x[i]*t;v[i]+=y[i]*t;u[j]+=x[j]*t;v[j]+=y[j]*t;go[i]=go[j]=1
            if(this.first<0&&i===0)this.first=j
            if(this.hit)this.hit('ball',-m,i,j)
          }
        }
        // What still lies in one another is put apart.
        a=u[j]-u[i];b=v[j]-v[i];d=Math.sqrt(a*a+b*b)
        if(d<2*R){const k=d>1e-9?(2*R-d)/2/d:0;u[i]-=a*k;v[i]-=b*k;u[j]+=a*k;v[j]+=b*k}
      }
    }
  }
  edge(i,p,q){
    const {u,v,x,y,ru,rv,w}=this
    for(let k=0;k<6;k++){
      const c=pockets[k],a=u[i]-c.u,b=v[i]-c.v
      if(a*a+b*b<c.r*c.r)return this.drop(i,k)
    }
    if(p>A+.12||q>B+.12){let best=0,far=99;for(let k=0;k<6;k++){const a=u[i]-pockets[k].u,b=v[i]-pockets[k].v,d=a*a+b*b;if(d<far){far=d;best=k}}return this.drop(i,best)} // never seen; nothing leaves the table
    for(let k=0;k<lines.length;k++){
      const l=lines[k];let t=((u[i]-l.a)*l.x+(v[i]-l.b)*l.y)/l.l;t=t<0?0:t>1?1:t
      const a=u[i]-l.a-t*l.x,b=v[i]-l.b-t*l.y,d=a*a+b*b;if(d>=R*R||d<1e-12)continue
      const s=Math.sqrt(d),nu=a/s,nv=b/s,m=x[i]*nu+y[i]*nv;u[i]+=nu*(R-s);v[i]+=nv*(R-s)
      if(m>=0)continue
      // Back off the cushion, which also grips the ball: side spin bends its way, and most of its roll is lost.
      const tu=-nv,tv=nu,J=-(1+l.e)*m,slip=x[i]*tu+y[i]*tv-w[i];let f=slip*2/7;const most=GRIP*J;f=f>most?most:f<-most?-most:f
      x[i]+=J*nu-f*tu;y[i]+=J*nv-f*tv;w[i]+=2.5*f
      const r=ru[i]*nu+rv[i]*nv;ru[i]-=.85*r*nu;rv[i]-=.85*r*nv
      if(l.e===RAIL&&this.first>=0)this.rails++
      if(this.hit)this.hit('rail',-m,i,k)
    }
  }
  drop(i,k){this.on[i]=0;this.go[i]=0;this.down.push(i);const s=Math.sqrt(this.x[i]*this.x[i]+this.y[i]*this.y[i]);if(this.hit)this.hit('pocket',s,i,k);this.x[i]=this.y[i]=this.ru[i]=this.rv[i]=this.w[i]=0;this.u[i]=this.v[i]=9}
  run(){while(this.step());return this}
}
