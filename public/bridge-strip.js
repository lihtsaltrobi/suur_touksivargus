// B1771: the mesh of a tile's bridges: the beam, the edges and the railings laid along a ribbon's stations
// (deck-ribbon.js), so two pieces that meet share their corners and a curved viaduct is one body. Everything of a tile
// is one mesh with the look of its other concrete things (material-variety.js, grime.js), smooth along the bridge.
import {T} from './art.js'
import {varied} from './material-variety.js'
import {grimy} from './grime.js'
import {THINGS} from './grime-rules.js'
import {seedOf} from './material-variety-rules.js'
import {railed} from './deck-ribbon.js'
import {railing,pier} from './props-rules.js'
import {span} from './boat-clear-rules.js'

export const TONES={concrete:0x9c9a92,edge:0x8b8982,soffit:0x86847d,pier:0x918f87,slope:0x8f8c80,steel:0x6f7378,wood:0x8a6a48,plank:0x9b7b55,yellow:0xf2b01e,dark:0x24302c,white:0xd3d5d5}
const tone=Object.fromEntries(Object.entries(TONES).map(([k,c])=>[k,new T.Color(c).toArray()]))
let paint
const material=()=>paint??=varied(grimy(new T.MeshStandardMaterial({vertexColors:true,roughness:.95})),'thing')
const TOP=.1 // the slab's top under the road's height, just under its asphalt

// ground(x,z): the ground's height, for the grime at the foot of what stands on it.
export function strips(t,ground){
  const pos=[],nor=[],col=[],foot=[],seeds=[],idx=[]
  // The thin bars and posts, last in the mesh: they cast no shadow. Each is about as wide as a texel of the sun's map, so its
  // shadow broke into dashes and the edge of a viaduct's shadow looked hairy.
  const thin=[];let fine=false
  const seed=seedOf(t.x,t.z),rails=t.railings??=[],spans=t.spans??=[] // B2273: what stops people and cars, laid as it is drawn; B2383: and boats
  let low=0 // the ground's height under what is laid now
  // A quad a,b,c,d (going round) facing the way (nx,ny,nz) points, or nb at b and c.
  function quad(a,b,c,d,na,nb,tint,shade=1){
    const n=pos.length/3,[r,g,h]=tone[tint]
    for(const [p,m] of [[a,na],[b,nb],[c,nb],[d,na]]){pos.push(p[0],p[1],p[2]);nor.push(m[0],m[1],m[2]);col.push(r*shade,g*shade,h*shade);foot.push(low,THINGS);seeds.push(seed)}
    const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[c[0]-a[0],c[1]-a[1],c[2]-a[2]],w=[d[0]-a[0],d[1]-a[1],d[2]-a[2]]
    const cross=(p,q)=>[p[1]*q[2]-p[2]*q[1],p[2]*q[0]-p[0]*q[2],p[0]*q[1]-p[1]*q[0]],e=cross(u,v),f=cross(v,w)
    const out=(e[0]+f[0])*(na[0]+nb[0])+(e[1]+f[1])*(na[1]+nb[1])+(e[2]+f[2])*(na[2]+nb[2])>0
    const list=fine?thin:idx;list.push(...(out?[n,n+1,n+2,n,n+2,n+3]:[n,n+2,n+1,n,n+3,n+2]))
  }
  // A point at a station, o metres sideways (side 1 positive) at height y, and a sideways normal there.
  const at=(p,o,y)=>[p.x+p.nx*o,y,p.z+p.nz*o],side=(p,s,y=0)=>{const l=Math.hypot(p.nx,p.nz);return [p.nx/l*s,y,p.nz/l*s]}
  const up=[0,1,0],down=[0,-1,0]
  // A face along the piece from station a to b between two lines of the section: [offset, height] at each.
  const face=(a,b,[o0,y0],[o1,y1],[p0,h0],[p1,h1],na,nb,tint,shade)=>quad(at(a,o0,y0),at(b,p0,h0),at(b,p1,h1),at(a,o1,y1),na,nb,tint,shade)
  // An upright box w across, h high and d along (ux,uz), its foot at y.
  function box(x,y,z,ux,uz,w,h,d,tint,{top=true,flare=1,standing=false,stops=false}={}){
    if(standing)low=y
    if(stops)rails.push(...pier(x,z,ux,uz,w,d,y+h,y)) // B2275
    const p=(i,j,k)=>{const f=j?flare:1;return [x+uz*i*w*f/2+ux*k*d/2,y+j*h,z-ux*i*w*f/2+uz*k*d/2]}
    for(const i of [-1,1])quad(p(i,0,-1),p(i,0,1),p(i,1,1),p(i,1,-1),[uz*i,0,-ux*i],[uz*i,0,-ux*i],tint)
    for(const k of [-1,1])quad(p(-1,0,k),p(1,0,k),p(1,1,k),p(-1,1,k),[ux*k,0,uz*k],[ux*k,0,uz*k],tint)
    if(top)quad(p(-1,1,-1),p(1,1,-1),p(1,1,1),p(-1,1,1),up,up,tint)
  }
  // The section's edge on side k at a station: its metres from the line, and the top of the slab there.
  const edge=(p,k)=>p.sides[k].e
  return {
    box,quad,
    span(a,b,o){spans.push(span(a,b,o))}, // B2383: a piece drawn by hand of quads
    low(y){low=y}, // B1782: the ground's height under what comes next
    thin(on){fine=on}, // and whether that is a thin thing, which casts no shadow
    // The beam from a to b: d0, d1 its depth at each end; a wall down to the ground instead (wall), a face across it at
    // each end that stands free (caps). square: a box girder, its sides straight down (B1890). under: how deep it is for a boat, where the city
    // model hangs girders of its own under this slab (B2383).
    beam(a,b,{d0,d1,wall=false,caps=[false,false],tint='concrete',lip=.45,low:foot0=null,square=false,under=null}){
      low=foot0??ground((a.x+b.x)/2,(a.z+b.z)/2)
      const top=(p,k)=>p.sides[k].y-TOP,flat=[a,b].every(p=>p.sides.every(q=>Math.abs(q.y-p.y)+Math.abs(q.ky-p.y)<.02))
      const inset=(p,k)=>{const e=edge(p,k);return wall?e-RIM:square?e:e-Math.min(1.1,e*.3)}
      spans.push(span(a,b,{wall,e:[edge(a,0),edge(a,1),edge(b,0),edge(b,1)],i:[inset(a,0),inset(a,1),inset(b,0),inset(b,1)],
        y:[top(a,0)-(under??d0),top(a,1)-(under??d0),top(b,0)-(under??d1),top(b,1)-(under??d1)],lip:[a,a,b,b].map((p,k)=>top(p,k&1)-(under??(square?k<2?d0:d1:Math.min(lip,(k<2?d0:d1)*.8))))}))
      if(flat)face(a,b,[edge(a,0),a.y-TOP],[-edge(a,1),a.y-TOP],[edge(b,0),b.y-TOP],[-edge(b,1),b.y-TOP],up,up,tint)
      const deep=(p,k,d)=>wall?Math.min(top(p,k)-lip,ground(...((q)=>[q[0],q[2]])(at(p,(k?-1:1)*edge(p,k),0)))-.5):top(p,k)-d
      for(const k of [0,1]){
        const s=k?-1:1,l0=square?d0:Math.min(lip,d0*.8),l1=square?d1:Math.min(lip,d1*.8),A=top(a,k),B=top(b,k)
        if(!flat){
          const [m,n]=[a.sides[k],b.sides[k]],knee=m.knee<m.e||n.knee<n.e
          face(a,b,[0,a.y-TOP],[s*m.knee,m.ky-TOP],[0,b.y-TOP],[s*n.knee,n.ky-TOP],up,up,tint)
          if(knee)face(a,b,[s*m.knee,m.ky-TOP],[s*m.e,A],[s*n.knee,n.ky-TOP],[s*n.e,B],up,up,tint)
        }
        face(a,b,[s*edge(a,k),A],[s*edge(a,k),A-l0],[s*edge(b,k),B],[s*edge(b,k),B-l1],side(a,s),side(b,s),square?tint:'edge')
        if(square)continue
        if(wall){
          face(a,b,[s*edge(a,k),A-l0],[s*inset(a,k),A-l0],[s*edge(b,k),B-l1],[s*inset(b,k),B-l1],down,down,'soffit')
          face(a,b,[s*inset(a,k),A-l0],[s*inset(a,k),deep(a,k)],[s*inset(b,k),B-l1],[s*inset(b,k),deep(b,k)],side(a,s),side(b,s),tint,(a.s/4|0)%2?1:.95)
        }else face(a,b,[s*edge(a,k),A-l0],[s*inset(a,k),A-d0],[s*edge(b,k),B-l1],[s*inset(b,k),B-d1],side(a,s*.6,-.8),side(b,s*.6,-.8),'soffit')
      }
      if(!wall)face(a,b,[inset(a,0),deep(a,0,d0)],[-inset(a,1),deep(a,1,d0)],[inset(b,0),deep(b,0,d1)],[-inset(b,1),deep(b,1,d1)],down,down,square?tint:'soffit',square?.8:1)
      for(const [p,on,dir,d] of [[a,caps[0],-1,d0],[b,caps[1],1,d1]])if(on){
        const n=[p.ux*dir,0,p.uz*dir]
        quad(at(p,edge(p,0),top(p,0)),at(p,-edge(p,1),top(p,1)),at(p,-inset(p,1),deep(p,1,d)),at(p,inset(p,0),deep(p,0,d)),n,n,tint)
      }
    },
    // A square bar w thick from p to q ([x,y,z]), (nx,nz) level across it.
    strut(p,q,w,nx,nz,tint){
      low=Math.min(p[1],q[1])
      const d=[q[0]-p[0],q[1]-p[1],q[2]-p[2]],l=Math.hypot(...d)||1,n=[nx,0,nz],m=[-d[1]*nz/l,(d[0]*nz-d[2]*nx)/l,d[1]*nx/l]
      const at=(e,i,j)=>e.map((v,k)=>v+(n[k]*i+m[k]*j)*w/2)
      for(const s of [-1,1]){
        const a=n.map(v=>v*s),b=m.map(v=>v*s)
        quad(at(p,s,-1),at(q,s,-1),at(q,s,1),at(p,s,1),a,a,tint)
        quad(at(p,-1,s),at(q,-1,s),at(q,1,s),at(p,1,s),b,b,tint)
      }
    },
    // The abutment's slope: from under the beam at station p down to the ground `long` metres on, dir 1 forwards.
    slope(p,dir,long,depth){
      const n=Math.hypot(p.nx,p.nz),y0=p.y-TOP-depth,o=[p.sides[0].e-RIM,p.sides[1].e-RIM],X=p.x+p.ux*dir*long,Z=p.z+p.uz*dir*long
      const foot=(k,s)=>{const x=X+p.nx*s*o[k],z=Z+p.nz*s*o[k];return [x,ground(x,z)-.15,z]}
      const a=at(p,o[0],y0),b=at(p,-o[1],y0),c=foot(1,-1),d=foot(0,1),rise=Math.max(.1,y0-(c[1]+d[1])/2),l=Math.hypot(rise,long),m=[p.ux*dir*rise/l,long/l,p.uz*dir*rise/l]
      quad(a,b,c,d,m,m,'slope')
      for(const [top,end,s] of [[a,d,1],[b,c,-1]]){const g=[top[0],Math.min(top[1],ground(top[0],top[2])-.3),top[2]],v=[p.nx*s/n,0,p.nz*s/n];quad(top,end,[end[0],end[1]-.3,end[2]],g,v,v,'slope',.92)}
    },
    // B2275: where the filled ramp ends under the deck: its face, and the slope before it up to about a knee's height, stop who comes.
    end(p,dir,long,depth){
      const deep=long*.75+.6,o=[p.sides[0].e-RIM,p.sides[1].e-RIM],f=dir*(deep/2-.6),s=(o[0]-o[1])/2,x=p.x+p.ux*f+p.nx*s,z=p.z+p.uz*f+p.nz*s
      rails.push(...pier(x,z,p.ux,p.uz,o[0]+o[1],deep,p.y-TOP-depth,ground(x,z)-1))
    },
    // The railings from a to b. kind: parapet (concrete with a steel rail on posts), steel, dark (steel painted dark),
    // or wood (a footbridge). fitted: the sides the city model draws instead, or true for both; they stop people all the same.
    // foot: where the wall under them begins, on a ramp filled to the ground (else they begin at the slab).
    rails(a,b,kind,fitted,foot=Infinity){
      const long=Math.hypot(b.x-a.x,b.z-a.z)
      for(const k of [0,1]){
        const model=fitted===true||!!fitted?.has(a.sides[k])
        if(!railed(a,b,k,model))continue
        const s=k?-1:1,e=p=>s*edge(p,k),i=(p,w)=>s*(edge(p,k)-w),Y=(p,h)=>p.sides[k].y+h
        const [mid,wide,high]=kind==='parapet'?[.14,.28,1.2]:[.115,.1,1.03],from=at(a,i(a,mid),0),to=at(b,i(b,mid),0)
        rails.push(railing(from[0],from[2],to[0],to[2],wide,(Y(a,high)+Y(b,high))/2,Math.min(Y(a,-TOP),Y(b,-TOP),foot)))
        if(model)continue
        const bar=(w0,w1,y0,y1,tint)=>{
          face(a,b,[i(a,w0),Y(a,y0)],[i(a,w0),Y(a,y1)],[i(b,w0),Y(b,y0)],[i(b,w0),Y(b,y1)],side(a,s),side(b,s),tint)
          face(a,b,[i(a,w1),Y(a,y0)],[i(a,w1),Y(a,y1)],[i(b,w1),Y(b,y0)],[i(b,w1),Y(b,y1)],side(a,-s),side(b,-s),tint)
          face(a,b,[i(a,w0),Y(a,y1)],[i(a,w1),Y(a,y1)],[i(b,w0),Y(b,y1)],[i(b,w1),Y(b,y1)],up,up,tint)
        }
        const posts=(w,y0,h,thick,tint)=>{
          const n=Math.max(1,Math.round(long/2))
          for(let q=0;q<n;q++){
            const f=(q+.5)/n,p=at(a,i(a,w),0),r=at(b,i(b,w),0)
            box(p[0]+(r[0]-p[0])*f,Y(a,0)+(Y(b,0)-Y(a,0))*f+y0,p[2]+(r[2]-p[2])*f,(a.ux+b.ux)/2,(a.uz+b.uz)/2,thick,h,thick,tint,{top:false})
          }
        }
        if(kind==='parapet'){
          bar(0,.28,-TOP,.9,'edge');fine=true;bar(.1,.17,1.13,1.2,'steel');posts(.135,.9,.24,.05,'steel');fine=false
          // Its two ends, closed where the railing does not go on.
          for(const [p,dir] of [[a,-1],[b,1]])if(p.sides[k].open||(dir<0?p.sides[k].past:p.sides[k].cut)){const n=[p.ux*dir,0,p.uz*dir];quad(at(p,e(p),Y(p,-TOP)),at(p,i(p,.28),Y(p,-TOP)),at(p,i(p,.28),Y(p,.9)),at(p,e(p),Y(p,.9)),n,n,'edge')}
        }else{
          const tint=kind;fine=true
          bar(.08,.15,.96,1.03,tint);if(kind!=='wood')bar(.1,.14,.53,.57,tint);posts(.115,-TOP,1.08,.08,tint);fine=false
        }
      }
    },
    finish(){
      const cast=idx.length
      if(!cast&&!thin.length)return null
      const geo=new T.BufferGeometry(),f=(name,list,n)=>geo.setAttribute(name,new T.Float32BufferAttribute(list,n))
      f('position',pos,3);f('normal',nor,3);f('color',col,3);f('grime',foot,2);f('variety',seeds,1)
      geo.setIndex(idx.concat(thin))
      const m=new T.Mesh(geo,material())
      m.name='Sillad';m.castShadow=cast>0;m.receiveShadow=m.userData.tileGeometry=true
      if(cast&&thin.length){m.onBeforeShadow=()=>geo.setDrawRange(0,cast);m.onAfterShadow=()=>geo.setDrawRange(0,Infinity)}
      t.g.add(m);return m
    }
  }
}
export const RIM=.3
