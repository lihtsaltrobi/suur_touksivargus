// B1745: how footpaths meet (path-joins-rules.js), and what stands by a street that widens.
import test from 'node:test'
import assert from 'node:assert/strict'
import {T} from '../public/art.js'
import {kerbs} from '../public/streets.js'
import {pavement} from '../public/road-mesh.js'
import {bends} from '../public/road-bends.js'
import {finish} from '../public/build-steps.js'
import {pathJoins,clipTo} from '../public/path-joins-rules.js'
import {halfAt,flares} from '../public/street-edge-rules.js'
import {frameOf,binAt} from '../public/street-bins-rules.js'

const path=(line,width=2,surface)=>({line,width,...surface?{surface}:{}})
// The colour on top at a point, null on the grass.
function laid(ways){
  const g=new T.Group(),t={x:0,z:0,g,ways,forks:[],height:()=>0},s=pavement(t,{snow:false});finish(bends(t,s))
  for(const way of ways)for(let k=1,along=0;k<way.line.length;k++){
    const [x,z]=way.line[k-1],[u,v]=way.line[k],len=Math.hypot(u-x,v-z),dx=(u-x)/len,dz=(v-z)/len,n=Math.ceil(len/10)
    for(let j=0;j<n;j++)s.add((d,o=0)=>[x+dx*d+dz*o,z+dz*d-dx*o],len/n*(j+.5),len/n,way.width,-Infinity,Infinity,way,[],31,along)
    along+=len
  }
  s.finish()
  const {position:p,color:c}=g.children[0].geometry.attributes,I=g.children[0].geometry.index
  return (x,z)=>{
    let best=null,top=-1
    for(let i=0;i<I.count;i+=3){
      const n=[0,1,2].map(k=>I.getX(i+k)),q=n.map(k=>[p.getX(k),p.getZ(k)]),s=q.map((a,k)=>{const b=q[(k+1)%3];return (b[0]-a[0])*(z-a[1])-(b[1]-a[1])*(x-a[0])}),y=p.getY(n[0])
      if((s.every(v=>v>-1e-4)||s.every(v=>v<1e-4))&&y>top){top=y;best=[c.getX(n[0]),c.getY(n[0]),c.getZ(n[0])].map(v=>v.toFixed(2)).join()}
    }
    return best
  }
}
test('a gravel path stops at the edge of the paved one it meets, along that edge',()=>{
  const at=laid([path([[-20,0],[0,0],[20,0]]),path([[0,0],[12,12]],2,'gravel')]),paved=at(-10,0),gravel=at(9,9)
  assert.ok(paved&&gravel&&paved!==gravel)
  for(let x=-3;x<=5;x+=.25)for(const z of [-.9,0,.9])assert.equal(at(x,z),paved,x+','+z)
  // Its own strip begins right at the edge, on both sides of its middle.
  for(const x of [.2,1.2,2.1])assert.equal(at(x,1.1),gravel,'at '+x)
})
test('a paved path crosses a dirt one to its far edge and no further',()=>{
  const at=laid([path([[-20,0],[0,0],[20,0]],2,'dirt'),path([[0,20],[0,0]])]),paved=at(0,10)
  for(const x of [-.9,0,.9]){assert.equal(at(x,-.9),paved);assert.equal(at(x,-1.1),null)}
})
test('at a sharp angle a paved path stops at the near edge instead of lying as a wedge on the dirt one',()=>{
  const at=laid([path([[-20,0],[0,0],[20,0]],2,'dirt'),path([[20,8],[0,0]])]),dirt=at(-10,0)
  for(let x=-6;x<=6;x+=.5)for(const z of [-.8,0,.8])assert.equal(at(x,z),dirt,x+','+z)
  assert.ok(at(10,4)&&at(10,4)!==dirt)
})
test('a wide path narrows to the one it goes on in, with no square shoulders',()=>{
  const at=laid([path([[0,20],[0,0]],3),path([[0,0],[0,-20]],1.5)])
  assert.equal(at(1.3,.2),null);assert.equal(at(-1.3,.2),null)
  assert.ok(at(1.3,2)&&at(.6,.1)&&at(.6,-.1))
})
test('an oblique wide end does not stick out past a narrow path, and paths under a street are left alone',()=>{
  const wide=path([[0,0],[10,6]],3),thin=path([[-20,0],[0,0],[20,0]],1.5),j=pathJoins([wide,thin])
  assert.ok(j.get(wide).start&&!j.get(wide).end&&!j.has(thin))
  const kept=clipTo([[-6,-6],[6,-6],[6,6],[-6,6]],j.get(wide).start.planes)
  assert.ok(kept.every(([,z])=>z>-.76))
  assert.equal(pathJoins([wide,thin,{line:[[0,-20],[0,0],[0,20]],width:7}]).size,0)
})
test('a footway along a street lies over its narrow pavement; a plain one stays under a pavement with its own cycle half',()=>{
  // The pavement is as wide as shared.width says; the footway's middle runs on it.
  const lay=(street,bike)=>{
    const t={x:0,z:0,ways:[street],reach:[],height:()=>0},W=kerbs(t).width(street),x=street.width/2+W/2+.3
    const foot={line:[[x,-40],[x,40]],width:1.5,...bike?{bike:[1,1]}:{surface:'dirt'}},at=laid([street,foot]),alone=laid([street])
    return {W,over:at(x,3)!==alone(x,3)}
  }
  const narrow=lay({line:[[0,-60],[0,60]],width:7}),wide=[false,true].map(b=>lay({line:[[0,-60],[0,60]],width:14,sidewalk:4},b))
  assert.ok(narrow.W<3.5&&narrow.over,JSON.stringify(narrow))
  assert.ok(wide[0].W>=3.5&&!wide[0].over&&wide[1].over,JSON.stringify(wide))
})
test('a bin by a street that widens stands behind the moved kerb',()=>{
  const a={line:[[0,60],[0,0]],width:7},b={line:[[0,0],[0,-60]],width:12};flares([a,b])
  assert.equal(halfAt(a,5,55),3.5);assert.ok(halfAt(a,5,1)>5.8)
  const f=frameOf([a],7,1),q=binAt(f,0,2),plain=binAt(frameOf([a],7,55),0,2)
  assert.ok(q.x-plain.x>2.2,q.x+' '+plain.x)
})
