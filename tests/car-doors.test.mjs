// B2449: the doors cut out of the cars' own bodies (car-pieces-rules.js, car-doors.js), every kind of car there is.
import './page-stub.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
const {T,vehicle}=await import('../public/art.js'),{doorsOf}=await import('../public/acts.js'),R=await import('../public/car-pieces-rules.js')
const {doorOn,openDoors,foresee,ahead,ready,forgetCuts,hasDoors,SWING}=await import('../public/car-doors.js'),{cars}=await import('../public/car-types.js'),{finish}=await import('../public/build-steps.js')
const {cab}=await import('../public/taxi.js'),{patrolCar}=await import('../public/patrol.js'),{undent,bending,atOnce}=await import('../public/dents.js')
const only=process.env.TYPES?.split(','),all=[...cars.map(c=>[c.type,c.doors>2]),['Hatch',true],['Touring',true],['Patrol',true],['Van',false],['Truck',false],['Rig',false],['Timber',false]].filter(q=>!only||only.includes(q[0]))
const meshOf=o=>{let b;o.traverse(m=>{if(m.isMesh&&!b&&m.geometry.userData.pieces)b=m});return b}
const areas=at=>{let s=0;for(let i=0;i<at.length;i+=9){const [a,b]=[3,6].map(k=>[0,1,2].map(j=>at[i+k+j]-at[i+j]));s+=Math.hypot(a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0])/2}return s}
// The nearest thing a ray along x from the side meets: how far out of the middle it is, or null. faces: which way the triangle must look.
function meet(at,side,y,z){
  let x=null
  for(let i=0;i<at.length;i+=9){
    const [a,b,c]=[0,3,6].map(k=>[at[i+k],at[i+k+1],at[i+k+2]]),e=(b[1]-a[1])*(c[2]-a[2])-(b[2]-a[2])*(c[1]-a[1])
    if(Math.abs(e)<1e-12||e*side<0)continue
    const u=((y-a[1])*(c[2]-a[2])-(z-a[2])*(c[1]-a[1]))/e,v=((b[1]-a[1])*(z-a[2])-(b[2]-a[2])*(y-a[1]))/e;if(u<0||v<0||u+v>1)continue
    const w=side*(a[0]+(b[0]-a[0])*u+(c[0]-a[0])*v);if(x===null||w>x)x=w
  }
  return x
}
test('every car: its doors and the rest are the whole body, and one looks in where a door is open',()=>{
  for(const [type,four] of all){
    forgetCuts();if(only)console.error(type,Math.round(process.memoryUsage().heapUsed/1e6)+' MB')
    const o=vehicle(new T.Group(),type,0xb3262b),m=meshOf(o),d=doorsOf(type),g=m.geometry,own=g.userData.pieces
    const body={};for(const k of ['position','normal','color']){const a=g.attributes[k].array,l=body[k]=[];let n=0;for(const q of [...own,{from:a.length/3,count:0}]){for(let i=n*3;i<q.from*3;i++)l.push(a[i]);n=q.from+q.count}}
    const q=finish(R.seaming(g.attributes.position.array,g.attributes.color.array,own,d,four)),{rest,doors}=finish(R.parting(body.position,body.normal,body.color,q,d))
    assert.equal(!!q.rear,four,type+' has a rear door only if it has four')
    const sum=areas(rest.at)+doors.filter(Boolean).reduce((n,o)=>n+areas(o.skin.at)+areas(o.glass.at)+areas(o.under.at),0),was=areas(body.position)
    assert.ok(Math.abs(sum/was-1)<.002,type+': '+sum.toFixed(3)+' of '+was.toFixed(3)+' m2')
    for(const o of doors.filter(Boolean))assert.ok(q.front.pane&&o.glass.at.length,type+' has glass in '+o.name)
    if(q.rear)for(let y=q.front.y[0]+.01;y<q.front.y.at(-1);y+=.03)if(y>q.rear.y[0]&&y<q.rear.y.at(-1))assert.ok(R.edgeAt(q.rear,y)[0]>R.edgeAt(q.front,y)[1]-.012,type+': the doors lie over one another at '+y.toFixed(2))
    // On the car.
    for(const [side,rear] of [[-1,false],[1,false],...four?[[-1,true],[1,true]]:[]]){
      const door=doorOn(o,type,d,side,rear);door.swing(1)
      const o2=rear?q.rear:q.front,low=(o2.y[0]+d.waist)/2,[a,b]=R.edgeAt(o2,low),z=(a+b)/2,at=m.geometry.attributes.position.array
      for(const [y,k] of [[low,z],[low,a+(b-a)*.8],[low,a+(b-a)*.25]]){
        const x=meet(at,side,y,k);assert.ok(x!==null,type+': one sees through the car at '+[y,k].map(v=>v.toFixed(2)));assert.ok(x<d.half-.12,type+(rear?' rear ':' ')+side+': something is left in the doorway at '+[y,k,x].map(v=>v.toFixed(2)))
      }
      assert.equal(m.parent.children.filter(c=>c.name.startsWith('uks')).length,1);door.swing(0)
      assert.ok(m.geometry===g,type+' has its own shape again');assert.equal(openDoors(o),0)
    }
  }
})
test('the leaf hangs at its hinge, outside the car, and takes the mirror along',()=>{
  const o=vehicle(new T.Group(),'Car',0xb3262b),d=doorsOf('Car'),m=meshOf(o)
  for(const side of [-1,1]){
    const door=doorOn(o,'Car',d,side);door.swing(1);o.updateMatrixWorld(true)
    const leaf=m.parent.children.find(c=>c.name.startsWith('uks')),box=new T.Box3().setFromObject(leaf)
    assert.ok(Math.abs(Math.abs(leaf.rotation.y)-SWING)<1e-9);assert.ok(Math.max(Math.abs(box.min.x),Math.abs(box.max.x))>d.half+.7,'it stands out');assert.ok(leaf.children.length<=2)
    assert.ok(box.max.z<d.hinge+d.length,'it opens forward')
    door.end();assert.ok(!leaf.parent)
  }
  // Two at a time, and one shut again.
  const a=doorOn(o,'Car',d,-1),b=doorOn(o,'Car',d,1,true);a.swing(1);b.swing(.5);assert.equal(openDoors(o),9);a.swing(0);assert.equal(openDoors(o),8);b.end();assert.equal(openDoors(o),0)
})
test('the cut is made in steps beforehand, and once for a paint',()=>{
  forgetCuts();const o=vehicle(new T.Group(),'SUV',0x3a5f43),d=doorsOf('SUV');foresee(o,'SUV',d);assert.equal(ready(o,'SUV'),false)
  for(let n=0;n<4000&&ahead(1);n++);assert.equal(ready(o,'SUV'),true)
  const two=vehicle(new T.Group(),'SUV',0x3a5f43),a=doorOn(o,'SUV',d,1),b=doorOn(two,'SUV',d,1);a.swing(1);b.swing(.4);assert.ok(meshOf(o).geometry===meshOf(two).geometry)
})
test('dents, a taxi\'s checks and a police car\'s stripes go with the doors',()=>{
  const d=doorsOf('Car'),o=vehicle(new T.Group(),'Car',0xb3262b,2,0,'Car',[0,0,2,0]),m=meshOf(o),bent=m.geometry,door=doorOn(o,'Car',d,-1);door.swing(1)
  for(const z of [-.5,-.3,-.1]){const x=meet(m.geometry.attributes.position.array,-1,.6,z);assert.ok(x===null||x<d.half-.3,'nothing of a caved-in door is left in its doorway: '+x)}
  assert.ok(m.geometry!==bent);undent(o);assert.equal(openDoors(o),0);door.swing(1);assert.equal(openDoors(o),1);door.end()
  assert.ok(m.geometry!==bent,'whole by now')
  for(const [car,type] of [[cab(new T.Group()),'Saloon'],[patrolCar(new T.Group()),'Patrol']]){
    const mesh=meshOf(car),before=mesh.parent.children.map(c=>c.geometry),door=doorOn(car,type,doorsOf(type),1);door.swing(1)
    const leaf=mesh.parent.children.find(c=>c.name.startsWith('uks'));assert.equal(leaf.children.length,3,type+': leaf, pane and what is painted on it')
    door.end();assert.ok(mesh.parent.children.every((c,i)=>c.geometry===before[i]))
  }
  assert.equal(hasDoors('Tractor'),false);assert.ok(!doorOn(vehicle(new T.Group(),'Tractor',0xff0000),'Tractor',doorsOf('Tractor'),1))
})
test('a dent that is ready while the door stands open: the body is cut anew, no shut door under the open one',()=>{
  bending(0);const o=vehicle(new T.Group(),'Car',0x2f6b4f,2,0,'Car',[2,0,0,0]),m=meshOf(o),d=doorsOf('Car'),door=doorOn(o,'Car',d,-1);door.swing(1)
  // No worker here answers: past its time the page does it itself.
  const now=performance.now.bind(performance);let on=0;performance.now=()=>now()+(on+=.01);for(let n=0;n<400000&&bending(2);n++);performance.now=now;atOnce();assert.ok(!m.userData.dent.job)
 ;door.swing(1)
  const q=finish(R.seaming(m.userData.dent.base.attributes.position.array,m.userData.dent.base.attributes.color.array,m.userData.dent.base.userData.pieces,d,true)),y=(q.front.y[0]+d.waist)/2,[a,b]=R.edgeAt(q.front,y)
  assert.equal(openDoors(o),1);assert.ok(meet(m.geometry.attributes.position.array,-1,y,(a+b)/2)<d.half-.12);assert.equal(m.parent.children.filter(c=>c.name.startsWith('uks')).length,1);door.end()
  assert.ok(m.geometry===m.userData.dent.geometry,'its dented shape again')
})
test('the inside stays inside: nothing of it sticks out through the skin of any car',()=>{
  const seats=new Map(cars.map(c=>[c.type,c.seats.seats])),bad=[]
  for(const [type,four] of all){
    const o=vehicle(new T.Group(),type,0xb3262b),m=meshOf(o),d=doorsOf(type),g=m.geometry,body=[...g.attributes.position.array],q=finish(R.seaming(body,g.attributes.color.array,g.userData.pieces,d,four)),s=seats.get(type),bare=[];{let n=0;for(const w of [...g.userData.pieces,{from:body.length/3,count:0}]){for(let i=n*3;i<w.from*3;i++)bare.push(body[i]);n=w.from+w.count}}
    const {at}=finish(R.furnished({at:[],normal:[],tint:[]},d,{x:s?.[0]?.[0]??(type==='Van'?.5:.42),back:four?s?.[1]?.[1]??.85:null,rear:Math.max(...(q.rear||q.front).r),skin:[bare]}))
    // From the left and from above; z and y as they come.
    for(const [a,b,c] of [[0,1,2],[1,0,2]]){
      const top=new Map(),grid=.06,put=(list,into)=>{for(let i=0;i<list.length;i+=9){
        const p=[0,3,6].map(k=>[a?list[i+k+a]:-list[i+k],list[i+k+b],list[i+k+c]]),lo=j=>Math.ceil(Math.min(p[0][j],p[1][j],p[2][j])/grid),hi=j=>Math.floor(Math.max(p[0][j],p[1][j],p[2][j])/grid)
        const e=(p[1][1]-p[0][1])*(p[2][2]-p[0][2])-(p[1][2]-p[0][2])*(p[2][1]-p[0][1]);if(Math.abs(e)<1e-12)continue
        for(let y=lo(1);y<=hi(1);y++)for(let z=lo(2);z<=hi(2);z++){const Y=y*grid-p[0][1],Z=z*grid-p[0][2],u=(Y*(p[2][2]-p[0][2])-Z*(p[2][1]-p[0][1]))/e,v=((p[1][1]-p[0][1])*Z-(p[1][2]-p[0][2])*Y)/e;if(u<0||v<0||u+v>1)continue;into(y+'|'+z,p[0][0]+u*(p[1][0]-p[0][0])+v*(p[2][0]-p[0][0]))}
      }}
      put(body,(k,h)=>{if(!(top.get(k)>h))top.set(k,h)});let worst=0,where=''
      put(at,(k,h)=>{const [y,z]=k.split('|').map(v=>v*grid);if(!a&&z<d.hinge+.42&&y<d.sill+.03)return // the floor behind the front wheel
        const over=h-(top.get(k)??(a?9:.5));if(over>worst){worst=over;where=k.split('|').map(v=>(v*grid).toFixed(2)).join()}})
      if(worst>.015)bad.push(type+(a?' over the top ':' through the side ')+worst.toFixed(2)+' at '+where)
    }
  }
  assert.deepEqual(bad,[])
})
