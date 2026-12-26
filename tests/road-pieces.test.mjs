import test from 'node:test'
import assert from 'node:assert/strict'
import {T} from '../public/art.js'
import {pavement} from '../public/road-mesh.js'
import {bends} from '../public/road-bends.js'
import {push,joinWays,streetEdges,edges,lengthOf,pointAt} from '../public/road-joins.js'
import {field} from '../public/kerb-rules.js'
import {finish} from '../public/build-steps.js'

// The mesh of a tile's streets laid as road-art.js roads() lays them: its triangles as {q: corners, slush, y}.
function laid(ways,forks=[],medians=null){
  const g=new T.Group(),t={x:0,z:0,g,ways,forks,medians,height:()=>0},s=pavement(t,{snow:false}),trims=finish(bends(t,s)),out=[]
  for(const f of forks)s.fork(f)
  for(const way of ways){
    const {line,width}=way,[a,b]=trims.get(way)||[0,0],total=lengthOf(line)
    let along=0
    for(let k=1;k<line.length;k++){
      const [x,z]=line[k-1],[u,v]=line[k],len=Math.hypot(u-x,v-z),dx=(u-x)/len,dz=(v-z)/len,count=Math.ceil(len/10)
      const point=(d,side=0)=>[x+dx*d+dz*side,z+dz*d-dx*side]
      for(let j=0;j<count;j++){
        const d=len/count*(j+.5),bits=edges(way,along+d)
        s.add(point,d,len/count,width,a-along,total-b-along,way,[0],bits,along)
        s.cycle(point,d,len/count,way,along+d,a-along,total-b-along,bits)
      }
      along+=len
    }
  }
  if(medians)finish(s.islands(medians.islands))
  s.finish()
  const geo=g.children[0].geometry,{position:p,slush}=geo.attributes
  for(let i=0;i<geo.index.count;i+=3){
    const at=[0,1,2].map(j=>geo.index.getX(i+j))
    out.push({q:at.map(n=>[p.getX(n),p.getZ(n)]),slush:slush.getX(at[0]),y:p.getY(at[0])})
  }
  geo.dispose()
  return {tris:out,trims}
}
const over=({q:[a,b,c]},x,z)=>{
  const s=[[a,b],[b,c],[c,a]].map(([p,q])=>(q[0]-p[0])*(z-p[1])-(q[1]-p[1])*(x-p[0]))
  return s.every(v=>v>-1e-3)||s.every(v=>v<1e-3)
}
const asphalt=t=>Math.abs(t.slush)<=1.01,red=t=>t.slush===3.5,white=t=>t.slush===3,kerb=t=>t.slush>=4&&t.slush<4.6,walk=t=>t.slush>=5.2&&t.slush<6
const has=(m,kind,x,z)=>m.tris.some(t=>kind(t)&&over(t,x,z))

test('B1764: a branch pushed aside still ends at its node, though the push stops just before it',()=>{
  const twin=[[0,0],[2,-10],[4,-20],[30,-60]]
  for(const total of [22.3,23,24.37,25.9]){
    const path=[[0,0],[0,-10],[0,-total]],moved=push(path,twin,7,9.8,total)
    assert.deepEqual(moved.at(-1),[0,-total])
    // No jump on the way: the push has eased out before the end.
    for(let k=1;k<moved.length;k++)assert.ok(Math.abs(moved[k][0]-moved[k-1][0])<1.7,k+': '+moved[k])
  }
})
test('B1764: two connected carriageways leave no ground between them after a fork beside them',()=>{
  const stem={line:[[0,40],[0,0]],width:8,oneway:true},left={line:[[0,0],[-5,-10],[-9,-23]],width:7,oneway:true}
  const right={line:[[0,0],[1,-10],[3,-24],[3,-60]],width:7,oneway:true},on={line:[[-9,-23],[-15,-60]],width:7,oneway:true}
  const j=joinWays([stem,left,right,on],[0,0])
  assert.equal(j.forks.length,1)
  assert.deepEqual(j.ways[1].line.at(-1),[-9,-23])
  const m=laid(j.ways,j.forks,j.medians)
  for(let d=-4;d<=4;d+=.25)assert.ok(has(m,asphalt,-9+d*-.16,-23-d),d+' m past the node')
})
const bent=[[0,0],[40*Math.sin(.6),-40*Math.cos(.6)]]
test('B1764: a street that changes its width at a bend is closed on the outer side, and its lines run on',()=>{
  const a={line:[[0,40],[0,0]],width:9},b={line:bent,width:7},m=laid([a,b])
  for(const t of m.trims.values())assert.deepEqual(t,[0,0])
  // The turn is to the right, so the wedge opens on the left (-x).
  for(const r of [1,2,3])assert.ok(has(m,asphalt,-r*Math.cos(.3),-r*Math.sin(.3)),r)
})
test('B1764: nobody stands on a raised kerb on the asphalt of such a bend',()=>{
  const raise=field({ways:[{line:[[0,40],[0,0]],width:9},{line:bent,width:7}],width:()=>2})
  assert.equal(raise(-3*Math.cos(.3),-3*Math.sin(.3)),0)
})
test('B1747: a cycle lane, its line and the lane lines run on where the street carries on as the next way',()=>{
  for(const widths of [[9,9],[9,10],[10,9]]){
    const ways=[{line:[[0,40],[0,0]],width:widths[0],cycle:[2,2]},{line:[[0,0],[0,-40]],width:widths[1],cycle:[2,2]}],m=laid(ways)
    for(let z=-20;z<=20;z+=.25)for(const s of [-1,1]){
      const w=widths[z>0?0:1];if(Math.abs(z)<.1&&widths[0]!==widths[1])continue
      assert.ok(has(m,red,s*(w/2-1.04),z),widths+' lane '+s+' at '+z)
      assert.ok(has(m,white,s*(w/2-1.8),z),widths+' line '+s+' at '+z)
    }
  }
})
test('B1747: but at a real side street the lane still goes on in blocks',()=>{
  const m=laid([{line:[[0,40],[0,-40]],width:9,cycle:[2,2]},{line:[[0,0],[40,0]],width:7}])
  const gaps=[];for(let z=-3;z<=3;z+=.25)if(!has(m,red,3.46,z))gaps.push(z)
  assert.ok(gaps.length>5)
  for(let z=-10;z<=10;z+=.5)assert.ok(has(m,red,-3.46,z))
})
test('B1747: a cycle lane closes on the outer side of a bend',()=>{
  const m=laid([{line:[[0,40],...bent],width:9,cycle:[2,2]}])
  assert.ok(has(m,red,-3.46*Math.cos(.3),-3.46*Math.sin(.3)))
})
// Two one-way carriageways that run side by side and part: the gap grows from nothing to 10 m.
const parting=()=>{
  const ways=[{line:[[0,60],[0,0],[-1,-60]],width:7,oneway:true},{line:[[7.2,60],[7.2,0],[17,-60]],width:7,oneway:true}]
  return {ways,medians:streetEdges(ways,[],[0,0])}
}
// How wide the grass between them is every metre from z=60 to z=-55.
const grassOf=(m,ways)=>{
  const out=[],mid=z=>{const [a,b]=ways.map(w=>pointAt(w.line,60-z).p[0]);return (a+b)/2}
  for(let z=40;z>-55;z-=1){let n=0;for(let x=mid(z)-6;x<mid(z)+6;x+=.1)if(!has(m,t=>t.y>0,x,z))n++;out.push({z,g:n/10,mid:mid(z)})}
  return out
}
test('B1746: between two carriageways that part there is asphalt first, then one whole island with a kerb round its end',()=>{
  const {ways,medians}=parting(),m=laid(ways,[],medians),grass=grassOf(m,ways),first=grass.findIndex(e=>e.g>.05)
  assert.ok(first>0&&grass.slice(first).every(e=>e.g>0),'one island, no breaks')
  assert.ok(grass[first].z<0&&grass[first].z>-30,'starts at '+grass[first].z)
  // Before the grass there is a kerb right across, and asphalt before that.
  const {z,mid}=grass[first]
  assert.ok([.25,.5,.75,1,1.25].some(d=>has(m,kerb,mid,z+d)),'kerb at the end')
  assert.ok(has(m,asphalt,mid,z+4))
  // A kerb on both sides all along, and no pavement on it.
  for(const {z,g,mid} of grass.slice(first+2))for(const s of [-1,1]){
    let hit=false;for(let d=0;d<1.5;d+=.1)hit||=has(m,kerb,mid+s*(g/2+d),z)
    assert.ok(hit,'kerb '+s+' at '+z)
  }
  for(const {z,mid} of grass.slice(first))for(let x=mid-4;x<mid+4;x+=.5)assert.ok(!has(m,walk,x,z))
})
test('B1746: a street that goes on wider widens over some metres: its asphalt, kerb and pavement in one line',()=>{
  const ways=[{line:[[0,60],[0,0]],width:7},{line:[[0,0],[0,-60]],width:12}],m=laid(ways,[],streetEdges(ways,[],[0,0]))
  for(const s of [-1,1]){
    let last=null
    for(let z=-20;z<=30;z+=.5){
      let e=0;while(has(m,t=>asphalt(t)||white(t),s*(e+.05),z+.01)&&e<12)e+=.05
      if(last!==null)assert.ok(Math.abs(e-last)<.3,`edge ${s} at ${z}: ${last} ${e}`)
      last=e
      assert.ok(has(m,kerb,s*(e+.25),z+.01),`kerb ${s} at ${z}`);assert.ok(has(m,walk,s*(e+1),z+.01),`pavement ${s} at ${z}`)
    }
    assert.ok(Math.abs(last-3.5)<.11)
  }
})
test('B1746: a bend along a median lays no lone wedge of pavement, and an ordinary one still does',()=>{
  const line=[[0,60],[0,0],[-20,-50]],alone={line,width:7},m=laid([alone]),out=[4.6*Math.cos(.19),-4.6*Math.sin(.19)]
  assert.ok(has(m,walk,...out))
  const ways=[{line,width:7},{line:line.map(([x,z])=>[x+14,z]),width:7}],n=laid(ways,[],streetEdges(ways,[],[0,0]))
  assert.ok(!has(n,walk,...out)&&has(n,kerb,3.72*Math.cos(.19),-3.72*Math.sin(.19)))
})
test('B1746: the kerb out round a fork\'s entry has no holes where a branch bends out past the entry patch',()=>{
  const stem={line:[[0,40],[0,0]],width:7,oneway:true},left={line:[[0,0],[-1,-12],[-2,-60]],width:7,oneway:true},right={line:[[0,0],[1,-12],[2,-60]],width:7,oneway:true}
  const j=joinWays([stem,left,right],[0,0]),[f]=j.forks,m=laid(j.ways,j.forks,j.medians)
  assert.ok(f.kerbs.every(k=>k.length>3))
  for(const k of f.kerbs)for(let i=1;i<k.length;i++)for(const s of [.1,.5,.9]){
    const [x,z]=k[i-1],[u,v]=k[i],l=Math.hypot(u-x,v-z),out=x+u>0?1:-1,nx=-(v-z)/l,nz=(u-x)/l,e=.25*Math.sign(nx*out)
    assert.ok(has(m,t=>kerb(t)||asphalt(t),x+(u-x)*s+nx*e,z+(v-z)*s+nz*e),k[i]+' '+s)
    // Just past the kerb there is pavement, not grass.
    assert.ok(has(m,t=>walk(t)||kerb(t),x+(u-x)*s+nx*e*4,z+(v-z)*s+nz*e*4),k[i]+' walk '+s)
  }
})
