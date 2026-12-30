import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../public/vendor/three.core.min.js'
import * as M from '../public/kit/math.js'
import * as G from '../public/kit/geometry.js'
import * as S from '../public/kit/shapes.js'
import {same,dice,missing,called,files} from './fixtures/kit-same.mjs'

const K={...M,...G,...S},d=dice(99),{rnd,i:int,pick}=d
const both=f=>[f(K),f(T)]
const span=(a,b)=>a+rnd()*(b-a)
// What both are; three.js's pipe also keeps the ways it reckoned with, which nobody asks for.
const alike=(f,what)=>{
  const [a,b]=both(f);delete b.tangents;delete b.normals;delete b.binormals
  same(a,b,what);assert.equal(a.index?.array.constructor,b.index?.array.constructor)
  assert.deepEqual(Object.keys(a.attributes),Object.keys(b.attributes),what);assert.deepEqual(Object.keys(a.parameters),Object.keys(b.parameters),what)
  return [a,b]
}
const size=()=>pick([1,.5,.05,3,span(.01,20)]),turn=()=>pick([0,Math.PI/2,span(-7,7)]),arc=()=>pick([Math.PI*2,Math.PI,span(.1,6.2)]),part=k=>pick([1+int(k),1+int(k),1+int(k)+.7])
const ARGS={
  BoxGeometry:()=>[size(),size(),size(),part(5),part(5),part(5)],PlaneGeometry:()=>[size(),size(),part(9),part(9)],
  CircleGeometry:()=>[size(),1+int(40),turn(),arc()],RingGeometry:()=>[pick([0,size()]),size(),1+int(40),int(6),turn(),arc()],
  CylinderGeometry:()=>[pick([0,size()]),pick([0,size()]),size(),part(30),part(5),rnd()<.5,turn(),arc()],ConeGeometry:()=>[size(),size(),part(30),part(5),rnd()<.5,turn(),arc()],
  SphereGeometry:()=>[size(),part(30),part(20),turn(),arc(),pick([0,0,span(0,2)]),pick([Math.PI,span(.2,3)])],CapsuleGeometry:()=>[size(),pick([0,size()]),part(8),part(20),part(4)],
  TorusGeometry:()=>[size(),size(),part(12),part(40),arc()],IcosahedronGeometry:()=>[size(),int(5)],OctahedronGeometry:()=>[size(),int(5)],DodecahedronGeometry:()=>[size(),int(4)]
}
for(const [name,make] of Object.entries(ARGS))test(name+' is the same to the last bit, whatever it is made with',()=>{
  const args=make() // with nothing, with ever more, with all
  for(let k=0;k<=args.length;k++)alike(m=>new m[name](...args.slice(0,k)),name+' '+args.slice(0,k))
  for(let run=0;run<60;run++){const l=make();alike(m=>new m[name](...l),name+' '+l)}
})
test('a corner count over 65535 has a wide index',()=>{const [a]=alike(m=>new m.PlaneGeometry(1,1,260,260));assert.equal(a.index.array.constructor,Uint32Array)})

const plan=(n=3+int(30),x=0,z=0,r=5,lo=.4)=>{ // round about a point, never crossing itself; now and then a corner twice or on a straight line
  const l=[],round=rnd()<.3?0:1;for(let i=0;i<n;i++){const a=(i+(round&&rnd()*.8))/n*Math.PI*2,q=round?span(lo,1)*r:r;l.push([x+Math.cos(a)*q,z+Math.sin(a)*q])}
  if(rnd()<.2)l.splice(1,0,[...l[0]]);if(rnd()<.2)l.splice(1,0,[(l[0][0]+l[1][0])/2,(l[0][1]+l[1][1])/2])
  if(rnd()<.3)l.push([...l[0]]);if(rnd()<.5)l.reverse();return rnd()<.2?l.map(p=>p.map(Math.round)):l
}
const yards=()=>Array.from({length:int(5)},(_,i)=>plan(3+int(8),Math.cos(i*1.57)*1.2,Math.sin(i*1.57)*1.2,.6))
const mess=n=>Array.from({length:n},()=>rnd()<.5?[int(8),int(8)]:[span(-9,9),span(-9,9)]) // crossing itself anyhow
const V=(m,l)=>l.map(p=>new m.Vector2(...p))
test('plans are cut into the same triangles: with yards, many corners, crossings, corners in one place',()=>{
  let most=0,cut=0
  for(let run=0;run<4000;run++){
    const kind=rnd(),ring=kind<.7?plan(kind<.06?90+int(250):undefined):mess(1+int(kind<.72?140:16)),holes=rnd()<.6?yards():rnd()<.1?[mess(1+int(5)),mess(1)]:[]
    const f=m=>{const o=V(m,ring),h=holes.map(l=>V(m,l));return {area:m.ShapeUtils.area(o),way:m.ShapeUtils.isClockWise(o),faces:m.ShapeUtils.triangulateShape(o,h),o,h}}
    const [a,b]=both(f);same(a,b,'run '+run);most=Math.max(most,ring.length);cut+=a.faces.length
  }
  assert.ok(most>200&&cut>4e4,most+' '+cut)
  // The great square with many yards in rows: ends of holes on one line, many at the same distance.
  const grid=[];for(let x=0;x<7;x++)for(let y=0;y<7;y++)grid.push([[x*2+1,y*2+1],[x*2+2,y*2+1],[x*2+2,y*2+2],[x*2+1,y*2+2]])
  same(...both(m=>m.ShapeUtils.triangulateShape(V(m,[[0,0],[15,0],[15,15],[0,15]]),grid.map(l=>V(m,l)))))
})
test('shapes drawn with a pen give the same corners and pieces',()=>{
  for(let run=0;run<300;run++){
    const steps=[],p=()=>[pick([0,1,span(-3,3)]),pick([0,1,span(-3,3)])];for(let i=0;i<2+int(8);i++)steps.push(pick([['lineTo',...p()],['quadraticCurveTo',...p(),...p()],['lineTo',...p()]]))
    const start=p(),closes=rnd()<.5,auto=rnd()<.3,k=1+int(12),ring=plan(),holes=yards()
    const f=m=>{
      const s=new m.Shape();assert.equal(s.moveTo(...start),s);for(const [name,...l] of steps)assert.equal(s[name](...l),s)
      if(closes)assert.equal(s.closePath(),s);s.autoClose=auto
      const q=new m.Shape(V(m,ring));for(const h of holes)q.holes.push(new m.Path(V(m,h)))
      return {s,points:s.getPoints(k),usual:s.getPoints(),q,all:q.extractPoints(k),yards:q.getPointsHoles(3),path:new m.Path(),line:new m.LineCurve(),bend:new m.QuadraticBezierCurve()}
    }
    same(...both(f),'run '+run)
  }
  assert.match(new K.Shape().uuid,/^[0-9a-f]{8}-/)
})
test('plates, flat and thick, of one shape or many',()=>{
  const args=()=>{const list=Array.from({length:1+int(3)},()=>[plan(),yards()]),one=list.length===1&&rnd()<.7;return m=>{const l=list.map(([o,h])=>{const s=new m.Shape(V(m,o));s.holes=h.map(x=>new m.Path(V(m,x)));return s});return one?l[0]:l}}
  let stopped=0
  alike(m=>new m.ShapeGeometry())
  for(let run=0;run<300;run++){
    const make=args(),k=pick([undefined,1+int(9)]),depth=pick([undefined,1,.05,span(0,9)]),o={bevelEnabled:false};if(depth!==undefined)o.depth=depth;if(k)o.curveSegments=k
    alike(m=>new m.ShapeGeometry(make(m),k),'flat '+run);
    // (A yard all of whose corners lie in one place stops both: three.js too has nothing to go round.)
    const [a,b]=both(m=>{try{return new m.ExtrudeGeometry(make(m),{...o})}catch(e){return e.constructor.name}})
    if(typeof b==='string'){assert.equal(a,b);stopped++}else alike(m=>new m.ExtrudeGeometry(make(m),{...o}),'thick '+run)
  }
  assert.ok(stopped<30,stopped)
  const bent=m=>{const s=new m.Shape();s.moveTo(-1,-1);s.lineTo(1,-1);s.lineTo(1,0);s.quadraticCurveTo(.9,.7,0,1.2);s.quadraticCurveTo(-.9,.7,-1,0);s.closePath();return s}
  for(const k of [1,4,undefined]){alike(m=>new m.ShapeGeometry(bent(m),k));alike(m=>new m.ExtrudeGeometry(bent(m),{depth:.03,bevelEnabled:false,...k&&{curveSegments:k}}))}
  const s=bent(K);for(const o of [undefined,{},{depth:1},{bevelEnabled:true},{bevelEnabled:false,steps:2},{bevelEnabled:false,extrudePath:1}])assert.throws(()=>new K.ExtrudeGeometry(s,o),/ExtrudeGeometry/)
})
test('turned lines',()=>{
  alike(m=>new m.LatheGeometry())
  for(let run=0;run<200;run++){const l=Array.from({length:2+int(9)},(_,i)=>[pick([0,span(0,3)]),i*.3+rnd()*.2]),more=[part(20),turn(),pick([Math.PI*2,9,-1,span(.1,6)])].slice(0,int(4));alike(m=>new m.LatheGeometry(V(m,l),...more),'run '+run)}
})
test('smooth lines and the pipes along them',()=>{
  const lines=()=>{const n=2+int(12),closed=n>2&&rnd()<.5,kind=rnd(),l=Array.from({length:n},(_,i)=>kind<.2?[i,0,0]:kind<.4?[Math.cos(i/n*6.283),0,Math.sin(i/n*6.283)]:[span(-3,3),span(-3,3),span(-3,3)]);if(rnd()<.2)l[1]=[...l[0]];return m=>new m.CatmullRomCurve3(l.map(p=>new m.Vector3(...p)),closed)}
  same(...both(m=>new m.CatmullRomCurve3()))
  for(let run=0;run<250;run++){
    const make=lines(),t=[0,1,.5,rnd(),rnd(),rnd()],k=1+int(40),closed=rnd()<.5
    same(...both(m=>{
      const c=make(m),to=new m.Vector3();assert.equal(c.getPoint(.3,to),to);assert.equal(c.getTangent(.3,to),to);assert.equal(c.getPointAt(.3,to),to);assert.equal(c.getTangentAt(.3,to),to)
      const out=t.map(q=>[c.getPoint(q),c.getPointAt(q),c.getTangent(q),c.getTangentAt(q),c.getUtoTmapping(q)]);out.push(c.getPoints(),c.getPoints(k),c.computeFrenetFrames(k,closed),c.getLengths(),c)
      assert.equal(c.getLengths(),c.getLengths());c.points[0].x+=1;c.needsUpdate=true;out.push([...c.getLengths()],c.needsUpdate,[...c.getLengths(7)]);return out
    }),'run '+run)
    const more=[1+int(60),size(),2+int(10),closed].slice(0,int(5));alike(m=>new m.TubeGeometry(make(m),...more),'pipe '+run)
  }
  assert.throws(()=>new K.CatmullRomCurve3([],false,'catmullrom'),/centripetal/)
})
test('a copy has the kind and what it was made with, and no list in common',()=>{
  const makes=[...Object.entries(ARGS).map(([name,make])=>{const l=make();return m=>new m[name](...l)}),m=>new m.LatheGeometry(),m=>new m.ShapeGeometry(),m=>new m.TubeGeometry(new m.CatmullRomCurve3([new m.Vector3(),new m.Vector3(1,2,3),new m.Vector3(2,0,1)]),5),
    m=>new m.ExtrudeGeometry(new m.Shape(V(m,[[0,0],[1,0],[0,1]])),{bevelEnabled:false})]
  for(const make of makes){
    const changed=m=>{const g=make(m);g.name='x';g.userData={a:1};g.translate(1,2,3).scale(2,1,1);g.computeBoundingBox();return g}
    const a=changed(K),c=a.clone(),b=changed(T),e=b.clone()
    delete e.tangents;delete e.normals;delete e.binormals
    same(c,e,b.type);assert.equal(c.constructor,a.constructor);assert.ok(c instanceof K.BufferGeometry);assert.notEqual(c.parameters,a.parameters);assert.notEqual(c.uuid,a.uuid);assert.notEqual(c.id,a.id)
    for(const k in a.attributes)assert.notEqual(c.attributes[k].array,a.attributes[k].array)
    let gone=0;c.addEventListener('dispose',()=>gone++);c.dispose();assert.equal(gone,1)
    same(...both(m=>{const g=make(m).toNonIndexed();return [g.type,g.attributes]}));same(new K.BoxGeometry().copy(a).parameters,new T.BoxGeometry().copy(b).parameters)
  }
})
test('what the game makes and calls is there',()=>{
  // Kinds of shapes and lines three.js has and the game names.
  const kinds=Object.keys(T).filter(k=>/Geometry$|Curve3?$|CurvePath$|^Path$|^Shape(Utils|Path)?$|^Earcut$/.test(k)&&!(k in K)),re=new RegExp('\\bT\\.('+kinds.join('|')+')\\b|new ('+kinds.join('|')+')\\(','g'),used=[]
  for(const [f,s] of files())for(const m of s.matchAll(re))used.push(f+' '+m[0])
  assert.deepEqual(used,[]);assert.ok(kinds.includes('EdgesGeometry')&&kinds.length<20)
  const left=new Set();for(const k of Object.keys(S))if(T[k]?.prototype&&S[k].prototype)for(const n of missing(T[k],S[k]))if(!(n in (S[k].prototype??{}))&&!(n in S[k]))left.add(n)
  for(const n of Object.getOwnPropertyNames(T.ShapeUtils))if(typeof T.ShapeUtils[n]==='function')assert.ok(n in S.ShapeUtils,n)
  for(const k of ['toJSON','fromJSON','copy','clone'])left.delete(k) // (called on much else; of a line or a shape by nobody)
  // (A canvas has a pen of the same words: those count only in a script that draws shapes.)
  const pen=['arc','ellipse','bezierCurveTo'].filter(k=>left.delete(k)),draws=files().filter(([,s])=>/\b(Shape|Path)\(\)/.test(s)).map(([f])=>f)
  assert.deepEqual(called([...left]),[]);assert.deepEqual(called(pen).filter(l=>draws.includes(l.split(':')[0])),[]);assert.ok(pen.length===3&&draws.includes('public/turniir-art.js'))
})
