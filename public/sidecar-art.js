// B2276: the body of the sidecar motorcycle: an old heavy twin of the eastern kind (a drop-shaped tank, two cylinders out to the sides, a
// sprung saddle, deep mudguards) with a boat on the right that carries the spare wheel. No maker's name or badge: the game calls it Urraal
// (parody-names.js). It faces -z; y=0 is the road; the places are sidecar-rules.js's. Drawn from rings of points, as the Blender cycles are,
// and baked into one mesh a paint.
import {T,group} from './art.js'
import {bodies,wheel} from './vehicles-art.js'
import {PAINT,PLAIN,GLASS,HEAD,TAIL,METAL} from './car-shine-rules.js'
import {steering} from './hand-place-rules.js'
import {AT,wheels,boat} from './sidecar-rules.js'

const looks={black:[0x202838,PLAIN],tyre:[0x202228,PLAIN],iron:[0x4a4f58,PLAIN],alloy:[0xa9b2ba,METAL],chrome:[0xdce9f6,METAL],seat:[0x2a2422,PLAIN],lining:[0x5a3a2a,PLAIN],well:[0x16171a,PLAIN],white:[0xf1ece0,PLAIN],plate:[0xfff9e9,PLAIN],glass:[0x214065,GLASS],head:[0xfff9e9,HEAD],tail:[0xff3638,TAIL],amber:[0xffad29,PLAIN]}
const mats=new Map(),sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],unit=a=>{const l=Math.hypot(...a)||1;return a.map(v=>v/l)},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
// A pen that gathers triangles by material and lays them on a group as one mesh a material.
function pen(){
  const by=new Map(),q={
    tri(m,a,b,c){let l=by.get(m);if(!l)by.set(m,l=[]);l.push(...a,...b,...c)},
    // A quad seen from the side `out` points to.
    quad(m,a,b,c,d,out){const n=cross(sub(b,a),sub(c,a));if(dot(n,out)<0)[b,d]=[d,b];q.tri(m,a,b,c);q.tri(m,a,c,d)},
    // Rings of as many points each, joined one to the next; away from the middle of the two it joins. open: no caps.
    hull(m,rings,{caps=[m,m],inside=false,shut=true}={}){
      const mid=r=>r.reduce((s,p)=>[s[0]+p[0]/r.length,s[1]+p[1]/r.length,s[2]+p[2]/r.length],[0,0,0])
      for(let i=1;i<rings.length;i++){
        const A=rings[i-1],B=rings[i],ca=mid(A),cb=mid(B),n=A.length
        for(let k=0;k<(shut?n:n-1);k++){const j=(k+1)%n,c=[0,1,2].map(e=>(ca[e]+cb[e])/2),f=[0,1,2].map(e=>(A[k][e]+A[j][e]+B[j][e]+B[k][e])/4),o=sub(f,c);q.quad(m,A[k],A[j],B[j],B[k],inside?o.map(v=>-v):o)}
      }
      const ends=[[rings[0],rings[1],caps[0]],[rings.at(-1),rings.at(-2),caps[1]]]
      for(const [r,next,c] of ends)if(c){const o=sub(mid(r),mid(next));for(let k=1;k+1<r.length;k++){const [a,b,d]=[r[0],r[k],r[k+1]],n=cross(sub(b,a),sub(d,a));dot(n,o)<0?q.tri(c,a,d,b):q.tri(c,a,b,d)}}
    },
    // A tube along points; r: a number or one a point, each a number or [across, along the bend].
    tube(m,pts,r,n=6,caps){
      const rings=pts.map((p,i)=>{
        const d=unit([0,1,2].map(e=>{const a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)];return b[e]-a[e]})),side=Math.abs(d[0])<.8?[1,0,0]:[0,0,1]
        const u=unit(sub(side,d.map(v=>v*dot(side,d)))),v=cross(d,u),w=Array.isArray(r)?r[i]:r,[a,b]=Array.isArray(w)?w:[w,w]
        return Array.from({length:n},(_,k)=>{const t=2*Math.PI*(k+.5)/n,c=Math.cos(t)*a,s=Math.sin(t)*b;return [p[0]+u[0]*c+v[0]*s,p[1]+u[1]*c+v[1]*s,p[2]+u[2]*c+v[2]*s]})
      });q.hull(m,rings,caps?{caps}:{})
    },
    box(m,x,y,z,w,h,d){q.hull(m,[-1,1].map(e=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>[x+a*w/2,y+b*h/2,z+e*d/2])))},
    // A ring round an axle along x: [across, radius] of its section, turned n times.
    turn(m,x,y,z,sect,n=20){
      for(let i=0;i<n;i++){const a=2*Math.PI*i/n,b=2*Math.PI*(i+1)/n,at=([u,r],t)=>[x+u,y+r*Math.cos(t),z+r*Math.sin(t)]
        for(let k=1;k<sect.length;k++){const p=sect[k-1],s=sect[k],nx=s[1]-p[1],nr=-(s[0]-p[0]),t=(a+b)/2;q.quad(m,at(p,a),at(p,b),at(s,b),at(s,a),[-nx,-nr*Math.cos(t),-nr*Math.sin(t)].map(v=>v))}}
    },
    // A mudguard over a wheel at (x, y, z): from angle a to b (0 straight up, towards the front below zero), its edges turned down.
    guard(m,x,y,z,r,w,a,b,n=8,lip=.05){
      const sect=[[-w/2,-lip],[-w/2,-.012],[-w*.28,.012],[w*.28,.012],[w/2,-.012],[w/2,-lip]],at=([u,d],t)=>[x+u,y+(r+d)*Math.cos(t),z+(r+d)*Math.sin(t)]
      for(let i=0;i<n;i++){const s=a+(b-a)*i/n,t=a+(b-a)*(i+1)/n,c=(s+t)/2
        for(let k=1;k<sect.length;k++){const p=sect[k-1],e=sect[k],o=k===1?[-1,0,0]:k===5?[1,0,0]:[0,Math.cos(c),Math.sin(c)];q.quad(m,at(p,s),at(p,t),at(e,t),at(e,s),o);q.quad('well',at(p,s),at(p,t),at(e,t),at(e,s),o.map(v=>-v))}}
    },
    lay(o,paint){
      for(const [name,list] of by){
        const [hex,kind]=name==='paint'?[paint,PAINT]:looks[name];if(!mats.has(hex))mats.set(hex,new T.MeshStandardMaterial({color:hex}))
        const mesh=new T.Mesh(new T.BufferGeometry().setAttribute('position',new T.BufferAttribute(new Float32Array(list),3)),mats.get(hex));mesh.userData.kind=kind;o.add(mesh)
      }
      return o
    }
  }
  return q
}
// A broad wire wheel round its own middle.
function wire(w=.052){
  const q=pen(),r=.34;q.turn('tyre',0,0,0,[[-w*.7,r-.085],[-w,r-.05],[-w*.75,r-.012],[0,r],[w*.75,r-.012],[w,r-.05],[w*.7,r-.085]],24)
  q.turn('chrome',0,0,0,[[w*.7,r-.084],[w*.3,r-.105],[-w*.3,r-.105],[-w*.7,r-.084]],24)
  q.turn('alloy',0,0,0,[[-.062,.0001],[-.062,.06],[-.045,.088],[.045,.088],[.062,.06],[.062,.0001]],12)
  for(let i=0;i<16;i++){const a=i*Math.PI/8,b=a+(i%4<2?.34:-.34),e=i%2?1:-1;q.tube('chrome',[[e*.04,.08*Math.cos(a),.08*Math.sin(a)],[0,(r-.1)*Math.cos(b),(r-.1)*Math.sin(b)]],.0045,3)}
  return q
}
const oval=(x,y,z,w,h,n=10)=>Array.from({length:n},(_,k)=>{const t=2*Math.PI*(k+.5)/n;return [x+Math.sin(t)*w,y+Math.cos(t)*h,z]})
// A section of the boat: w half as wide, from its keel y0 to its edge y1, the crown c over that (0: open, a U from edge to edge).
function section(z,w,y0,y1,c=0){
  const side=[[1,1],[1.02,.62],[.9,.24],[.55,.03],[0,0]],down=side.map(([a,b])=>[boat.x+a*w,y0+(y1-y0)*b,z]),up=down.slice(0,-1).reverse().map(([x,y])=>[2*boat.x-x,y,z]),ring=[...down,...up]
  return c?[...ring,[boat.x-w*.72,y1+c*.7,z],[boat.x-w*.3,y1+c,z],[boat.x+w*.3,y1+c,z],[boat.x+w*.72,y1+c*.7,z]]:ring
}
function sidecar(q){
  const x=boat.x
  // Its nose, round and drawn in; the open middle, its walls double; the tail with its lid.
  q.hull('paint',[section(-1.08,.05,.44,.50,.03),section(-1.0,.135,.36,.53,.055),section(-.84,.205,.29,.57,.075),section(-.6,.255,.24,.625,.085),section(-.36,.28,.215,.67,.085)],{caps:['paint','well']})
  const open=[section(-.36,.28,.215,.67),section(-.1,.29,.21,.69),section(.2,.29,.21,.71),section(.46,.285,.215,.74)],inner=open.map(r=>r.map(([u,y,z])=>[x+(u-x)*.9,y<.3?y+.03:y,z]))
  q.hull('paint',open,{caps:[null,null],shut:false});q.hull('lining',inner,{caps:[null,null],shut:false,inside:true})
  for(const e of [-1,1])q.tube('black',open.map(r=>{const p=e>0?r[0]:r.at(-1);return [x+(p[0]-x)*.96,p[1]+.008,p[2]]}),.018,6) // the padded rim
  q.hull('paint',[section(.46,.285,.215,.74,.07),section(.7,.265,.24,.70,.07),section(.9,.215,.30,.64,.05),section(1.0,.15,.37,.58,.03)],{caps:['lining','paint']})
  // The seat and its back, the mat under the boots, the apron's edge, a small windscreen with its frame.
  q.hull('seat',[[-.08,.33,.02],[-.05,.35,.06],[.34,.33,.10],[.4,.31,.12]].map(([z,y,h])=>[[x-.24,y,z],[x+.24,y,z],[x+.24,y+h*.8,z],[x+.14,y+h,z],[x-.14,y+h,z],[x-.24,y+h*.8,z]]))
  q.hull('seat',[[.36,.40,.0],[.37,.62,.02],[.44,.80,.03]].map(([z,y])=>[[x-.23,y,z],[x+.23,y,z],[x+.23,y,z+.09],[x-.23,y,z+.09]]))
  q.box('well',x,.25,-.34,.36,.02,.5)
  const screen=[[-.27,.70,-.33],[-.2,.755,-.37],[.2,.755,-.37],[.27,.70,-.33]].map(([u,y,z])=>[x+u,y,z]),top=[[-.235,.93,-.2],[-.16,.975,-.215],[.16,.975,-.215],[.235,.93,-.2]].map(([u,y,z])=>[x+u,y,z])
  for(let i=0;i<3;i++){q.quad('glass',screen[i],screen[i+1],top[i+1],top[i],[0,.4,-1]);q.quad('glass',screen[i],screen[i+1],top[i+1],top[i],[0,-.4,1])}
  q.tube('chrome',[screen[0],...top,screen[3]],.009,4)
  // The stripe down its flanks, the rail on its nose, the lamp on its stalk, the one behind.
  for(const e of [-1,1])q.hull('white',[[-.62,.262,.512],[-.36,.288,.535],[-.1,.298,.545],[.46,.294,.565],[.86,.235,.53]].map(([z,w,y])=>[[x+e*w,y-.011,z],[x+e*(w+.006),y-.011,z],[x+e*(w+.006),y+.011,z],[x+e*w,y+.011,z]]))
  q.tube('chrome',[[x-.15,.625,-.9],[x-.15,.72,-.86],[x+.15,.72,-.86],[x+.15,.625,-.9]],.012,6)
  q.tube('black',[[x+.2,.66,-.56],[-AT,.84,-.64]],.012,5);q.hull('black',[oval(-AT,.88,-.58,.035,.035),oval(-AT,.88,-.64,.07,.07),oval(-AT,.88,-.70,.075,.075)]);q.hull('chrome',[oval(-AT,.88,-.69,.079,.079),oval(-AT,.88,-.712,.079,.079)],{caps:[null,null]});q.hull('head',[oval(-AT,.88,-.70,.072,.072),oval(-AT,.88,-.718,.06,.06)])
  q.box('black',-AT-.02,.62,.915,.09,.1,.05);q.box('tail',-AT,.62,.95,.06,.07,.03)
  // The spare wheel leans on the lid of the trunk.
  const z=.83,y=.80,lean=.5,w=wire(.05),g=new T.Matrix4().makeRotationZ(Math.PI/2).premultiply(new T.Matrix4().makeRotationX(lean)).setPosition(x,y,z);q.tube('black',[[x,y-.08,z-.04],[x,y+.10,z+.055]],.02,6)
  // Its wheel: the guard with a marker, the arm to the chassis; the chassis and its four struts to the bike.
  const [wx,wz,r]=wheels[2];q.guard('paint',wx,r,wz,r+.045,.16,-1.35,1.5,9,.07);q.box('amber',wx,r+.415,wz-.05,.05,.035,.05)
  q.tube('black',[[x-.24,.2,-.66],[x-.26,.19,.74]],.022,6);q.tube('black',[[x+.3,.2,-.5],[x+.3,.19,.8]],.022,6);for(const k of [-.45,.2,.74])q.tube('black',[[x-.26,.195,k],[x+.3,.195,k]],.02,6)
  q.tube('iron',[[x+.3,.2,.3],[wx-.09,.3,wz-.06],[wx-.055,r,wz]],.024,6);q.tube('iron',[[x+.3,.24,.7],[wx-.07,r+.06,wz]],.016,5)
  for(const [a,b] of [[[x-.24,.2,-.5],[AT+.05,.24,-.42]],[[x-.26,.2,.6],[AT+.08,.28,.45]],[[x-.2,.42,-.56],[AT+.04,.66,-.38]],[[x-.27,.3,.3],[AT+.07,.66,.26]]])q.tube('black',[a,b],.018,6)
  return [w,g]
}
function bike(q){
  const X=AT,tube=(m,pts,...a)=>q.tube(m,pts.map(([x,y,z])=>[X+x,y,z]),...a),shell=(m,rows,caps)=>q.hull(m,rows.map(([z,w,a,b])=>[[.6,0],[1,.3],[.98,.66],[.62,.94],[.2,1],[-.2,1],[-.62,.94],[-.98,.66],[-1,.3],[-.6,0]].map(([u,v])=>[X+u*w,a+(b-a)*v,z])),caps&&{caps})
  // The frame: a double cradle, the plunger behind.
  for(const e of [-1,1]){
    tube('black',[[e*.02,.86,-.46],[e*.09,.5,-.42],[e*.11,.25,-.34],[e*.13,.22,.1],[e*.13,.27,.42],[e*.10,.33,.71]],.017,6);tube('black',[[e*.03,.8,-.42],[e*.06,.72,.1],[e*.09,.62,.42],[e*.10,.34,.71]],.015,6)
    tube('iron',[[e*.1,.24,.71],[e*.1,.56,.71]],.03,8);tube('chrome',[[e*.1,.3,.71],[e*.1,.5,.71]],.034,8)
    // The cylinders lie out to both sides: their fins, the heads with their covers, the pipes back to two long silencers.
    tube('iron',[[e*.1,.4,-.14],[e*.2,.4,-.14]],.075,10);for(let i=0;i<5;i++)tube('alloy',[[e*(.15+i*.027),.4,-.14],[e*(.163+i*.027),.4,-.14]],[.1,.1],10)
    tube('alloy',[[e*.28,.4,-.14],[e*.31,.4,-.14],[e*.345,.4,-.14],[e*.36,.4,-.14]],[.098,.098,.08,.05],10);tube('chrome',[[e*.26,.35,-.19],[e*.25,.26,-.24],[e*.2,.2,-.12],[e*.18,.2,.2]],.02,7)
    tube('chrome',[[e*.18,.2,.16],[e*.19,.21,.24],[e*.2,.235,.72],[e*.205,.25,.98],[e*.205,.255,1.06]],[.021,.042,.046,.04,.018],9)
    // The boards for the boots, those of the one behind; the knee pads on the tank.
    q.box('black',X+e*.27,.235,-.14,.17,.02,.3);tube('black',[[e*.12,.24,-.14],[e*.2,.225,-.14]],.016,5);tube('black',[[e*.13,.3,.34],[e*.3,.29,.34]],.017,6)
  }
  q.hull('alloy',[[-.34,.07,.3,.5],[-.28,.115,.22,.56],[.06,.12,.22,.58],[.2,.1,.24,.56],[.34,.08,.28,.5]].map(([z,w,a,b])=>[[X-w*.7,a,z],[X+w*.7,a,z],[X+w,a+.06,z],[X+w*.95,b-.07,z],[X+w*.5,b,z],[X-w*.5,b,z],[X-w*.95,b-.07,z],[X-w,a+.06,z]]))
  q.box('iron',X,.6,.02,.16,.07,.2);for(const e of [-1,1]){tube('iron',[[e*.1,.5,.0],[e*.15,.49,.02]],.035,8);tube('chrome',[[e*.118,.33,.15],[e*.126,.33,.15]],.05,10)}
  // The tank like a drop, its stripe and cap; the saddle on its springs, the cushion behind.
  shell('paint',[[-.5,.045,.77,.86],[-.44,.1,.73,.90],[-.32,.145,.70,.925],[-.14,.15,.69,.915],[.04,.105,.695,.865],[.14,.05,.71,.81]])
  for(const e of [-1,1]){q.hull('black',[[-.2,.147,.155,.03],[-.14,.146,.157,.055],[-.02,.122,.134,.05],[.05,.096,.108,.03]].map(([z,a,b,h])=>[[X+e*a,.78-h,z],[X+e*b,.78-h,z],[X+e*b,.78+h,z],[X+e*a,.78+h,z]]));q.hull('white',[[-.44,.101],[-.32,.146],[-.22,.149]].map(([z,w])=>[[X+e*w*.98,.835,z],[X+e*(w+.004),.835,z],[X+e*(w*.96+.004),.857,z],[X+e*w*.93,.857,z]]))}
  tube('chrome',[[0,.915,-.26],[0,.945,-.26]],.034,10)
  const pad=(z0,y,k=1)=>q.hull('seat',[[-.17,.035,.03],[-.11,.075,.05],[0,.125,.055],[.09,.15,.06],[.15,.13,.05],[.175,.08,.03]].map(([z,w,h])=>[[X-w*k*.8,y-.03,z0+z],[X+w*k*.8,y-.03,z0+z],[X+w*k,y,z0+z],[X+w*k*.7,y+h,z0+z],[X-w*k*.7,y+h,z0+z],[X-w*k,y,z0+z]]))
  pad(.2,.75);pad(.6,.76,.95);for(const e of [-1,1])for(const z of [.29,.68])for(let i=0;i<4;i++)tube('chrome',[[e*.09,.645+i*.02,z],[e*.09,.655+i*.02,z]],[.028,.028],7);tube('black',[[0,.72,.0],[0,.69,.25],[0,.69,.66]],.018,5)
  tube('chrome',[[-.09,.82,.43],[-.09,.87,.42],[.09,.87,.42],[.09,.82,.43]],.011,5) // the grip of the one behind
  const [,z,r]=wheels[1];q.guard('paint',X,r,z,r+.05,.19,-.95,1.9,11,.08);q.box('black',X,.62,z+.36,.12,.12,.05);q.box('tail',X,.62,z+.395,.085,.075,.03)
  q.hull('plate',[0,.008].map(e=>[[X-.1,.56,z+.392+e],[X+.1,.56,z+.392+e],[X+.1,.45,z+.415+e],[X-.1,.45,z+.415+e]]))
  // The boxes for tools on both sides.
  for(const e of [-1,1]){q.box('paint',X+e*.145,.5,.42,.07,.2,.22);q.box('black',X+e*.183,.56,.42,.008,.02,.04)}
}
// What turns with the bar: the fork in its long sleeves, the guard over the wheel, the lamp in its shell, the broad bar.
function front(q){
  const X=AT,tube=(m,pts,...a)=>q.tube(m,pts.map(([x,y,z])=>[X+x,y,z]),...a),[,z,r]=wheels[0]
  const axis=y=>-.75+(y-.34)*.35
  for(const e of [-1,1]){
    tube('alloy',[[e*.1,r-.03,z],[e*.1,.5,axis(.5)]],.028,8);tube('paint',[[e*.1,.48,axis(.48)],[e*.1,.88,axis(.88)]],.036,8);tube('chrome',[[e*.06,r,z],[e*.125,r,z]],.02,7)
    tube('black',[[e*.1,.5,axis(.5)-.03],[e*.09,.52,z-.25]],.008,4)
    tube('chrome',[[e*.02,1.0,axis(1.0)],[e*.1,1.03,axis(1.0)],[e*.2,1.1,axis(1.0)+.02],[e*.3,1.11,axis(1.0)+.12]],.013,7)
    tube('black',[[e*.285,1.112,-.415],[e*.3,1.112,-.4],[e*.42,1.1,-.29],[e*.43,1.1,-.28]],[.018,.022,.021,.026],8);tube('chrome',[[e*.24,1.09,-.49],[e*.3,1.09,-.47],[e*.4,1.08,-.38]],.007,4)
    tube('black',[[e*.25,1.09,-.47],[e*.14,.98,-.58],[e*.05,.8,-.55]],.006,3)
  }
  q.guard('paint',X,r,z,r+.045,.17,-1.15,1.45,10,.075)
  for(const y of [.86,.97])q.hull('black',[-.045,.045].map(d=>oval(X,y,axis(y)+d,.135,.02,8)))
  // The lamp's shell with the clock in it, the chrome ring, the horn under it.
  q.hull('paint',[oval(X,.9,-.56,.05,.05,12),oval(X,.89,-.62,.09,.09,12),oval(X,.88,-.7,.108,.108,12),oval(X,.88,-.77,.108,.108,12)]);q.hull('chrome',[oval(X,.88,-.765,.114,.114,12),oval(X,.88,-.795,.112,.112,12)],{caps:[null,null]});q.hull('head',[oval(X,.88,-.77,.108,.108,12),oval(X,.88,-.802,.085,.085,12)])
  tube('chrome',[[0,.985,-.66],[0,.998,-.655]],.045,10);tube('white',[[0,.996,-.655],[0,1.001,-.653]],.036,10)
}
bodies.Sidecar=(o,color)=>{
  const still=pen(),[spare,place]=sidecar(still);bike(still);still.lay(o,color)
  const s=group(o);spare.lay(s,color);place.decompose(s.position,s.quaternion,s.scale)
  const {at,up}=steering.Sidecar,bar=group(o,...at);bar.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(...up));bar.updateMatrix()
  const q=pen();front(q);q.lay(bar,color);const back=bar.matrix.clone().invert();for(const m of bar.children)m.applyMatrix4(back);bar.userData.part={kind:'steer'}
  for(const [x,z,r] of wheels)wire().lay(wheel(o,x,r,z,r,Math.PI/8,z<0),color)
}
