import test from 'node:test'
import assert from 'node:assert/strict'
import {T} from '../public/art.js'
import {datum} from '../public/streets.js'
import {pavement} from '../public/road-mesh.js'
import {kinds} from '../public/cycle-ways-rules.js'

function areas(roads,tile={}){
  const g=new T.Group(),s=pavement({x:0,z:0,g,ways:[],...tile})
  for(const [point,width,way,edges=0,length=40] of roads)s.add(point,0,length,width,-Infinity,Infinity,way,[0],edges)
  s.finish()
  const geo=g.children[0].geometry,{position:p,paving,slush}=geo.attributes
  const area={}
  for(let i=0;i<geo.index.count;i+=3){
    const [a,b,c]=[0,1,2].map(j=>geo.index.getX(i+j))
    const part=Math.abs((p.getX(b)-p.getX(a))*(p.getZ(c)-p.getZ(a))-(p.getZ(b)-p.getZ(a))*(p.getX(c)-p.getX(a)))/2
    // B1241: an asphalt carriageway's paving is its street code (asphalt-rules.js), below 0: asphalt like the rest.
    const key=slush.getX(a)===3?'paint':Math.max(0,paving.getX(a))
    area[key]=(area[key]||0)+part
  }
  geo.dispose()
  return area
}
const east=(d,v=0)=>[d,-v],south=(d,v=0)=>[v,d]
const close=(a,b)=>assert.ok(Math.abs(a-b)<.001,a+' vs '+b)
test('B1461: equal-height paving and grass meet once in either build order, even at grid corners',()=>{
  const strips=[[east,9,{surface:'grass'}],[south,8,{surface:'paving_stones'}]]
  for(const roads of [strips,[...strips].reverse()]){
    const a=areas(roads)
    close(a[2],40.06*8)
    close(a[7],(40.06-8)*9)
  }
})
test('B1461: a path and pavement yield to asphalt without losing markings',()=>{
  const a=areas([[east,8,{},31],[south,2,{surface:'gravel'}]])
  close(a[5],(40.06-12)*2)
  close(a[0],40.06*8+40.04*4)
  assert.ok(a.paint>0)
})
test('B1461: a bridge does not cut out the road below',()=>{
  const grid=Array(289).fill(datum)
  for(const i of [3,4,12,13])grid[8*17+i]+=6
  const bridge={line:[[-90,0],[90,0]],width:8,bridge:true}
  const a=areas([[east,8,bridge],[south,6,{surface:'sett'}]],{grid})
  close(a[3],40.06*6)
  close(a[0],40.06*8)
})
// B1729: what lies in the road mesh per slush value, in square metres.
function bySlush(tile,lay,keep=()=>true){
  const g=new T.Group(),s=pavement({x:0,z:0,g,ways:[],...tile})
  lay(s);s.finish()
  const geo=g.children[0].geometry,{position:p,slush}=geo.attributes,area={}
  for(let i=0;i<geo.index.count;i+=3){
    const [a,b,c]=[0,1,2].map(j=>geo.index.getX(i+j))
    const part=Math.abs((p.getX(b)-p.getX(a))*(p.getZ(c)-p.getZ(a))-(p.getZ(b)-p.getZ(a))*(p.getX(c)-p.getX(a)))/2
    const k=slush.getX(a);if(keep((p.getX(a)+p.getX(b)+p.getX(c))/3))area[k]=(area[k]||0)+part
  }
  geo.dispose()
  return area
}
test('B1729: a footway across a car park cuts its asphalt away though one is laid finer by a measured crossing',()=>{
  const lot=[[-30,-30],[30,-30],[30,30],[-30,30]]
  // A measured patch just inside the reach of the car park's halves, not of the footway: the asphalt is cut on the
  // fine grid, the footway on the coarse one.
  for(const grades of [[],[{kind:'patch',x:33,z:33,step:1,cols:2,rows:2}]]){
    const a=bySlush({grades},s=>{s.lot(lot);s.add(east,0,40,2,-Infinity,Infinity,{name:'Kalasaba'},[0],0)})
    close(a[5],40.06*2)
    close(a[.5],60*60-40.06*2)
  }
})
test('B1729: a split cycle path\'s white line stops where the path crosses a carriageway',()=>{
  const path={line:[[0,-40],[0,40]],width:3,bike:[kinds.split,0]}
  const paint=crossing=>bySlush({ways:crossing?[{line:[[-60,0],[60,0]],width:8}]:[]},s=>{
    if(crossing)s.add(east,0,40,8,-Infinity,Infinity,crossing,[0],0)
    s.cycle(south,0,80,path,0)
  },x=>Math.abs(x)<.06)[3] // the line, not the bicycles beside it
  close(paint(null),80.04*.1)
  // 8 m of the road's asphalt over the line's 80 m, to the half metre it is laid in.
  const left=paint({line:[[-60,0],[60,0]],width:8})/.1
  assert.ok(left>71.5&&left<72.6,left)
})
test('B1729: a named footway\'s pavers and an unnamed footway\'s asphalt, one colour and one lift, are laid once where they cross',()=>{
  const a=bySlush({},s=>{s.add(east,0,40,2,-Infinity,Infinity,{name:'Kalasaba'},[0],0);s.add(south,0,40,2,-Infinity,Infinity,{},[0],0)})
  close(a[5],2*40.06*2-2*2)
  // Two footways that look alike stay one plane, as before: each keeps its whole strip.
  const b=bySlush({},s=>{s.add(east,0,40,2,-Infinity,Infinity,{name:'Kalasaba'},[0],0);s.add(south,0,40,2,-Infinity,Infinity,{name:'Kalasaba'},[0],0)})
  close(b[5],2*40.06*2)
})
test('B1729: where a named footway\'s pavers and an unnamed asphalt footway cross, the pavers stay whole, whichever is laid first',()=>{
  for(const first of [0,1]){
    const g=new T.Group(),s=pavement({x:0,z:0,g,ways:[]})
    const lay=[()=>s.add(east,0,40,2,-Infinity,Infinity,{name:'Kalasaba'},[0],0),()=>s.add(south,0,40,2,-Infinity,Infinity,{},[0],0)]
    lay[first]();lay[1-first]();s.finish()
    const geo=g.children[0].geometry,{position:p,paving}=geo.attributes
    let pavers=0
    for(let i=0;i<geo.index.count;i+=3){
      const [a,b,c]=[0,1,2].map(j=>geo.index.getX(i+j))
      if(paving.getX(a)<-.5)pavers+=Math.abs((p.getX(b)-p.getX(a))*(p.getZ(c)-p.getZ(a))-(p.getZ(b)-p.getZ(a))*(p.getX(c)-p.getX(a)))/2
    }
    geo.dispose()
    close(pavers,40.06*2)
  }
})
// B1768: two carriageways that cross are one surface: each square metre is drawn once, by the bigger road.
test('B1768: crossing carriageways never lie over each other, and the bigger one keeps its surface',()=>{
  const main={line:[[-60,0],[60,0]],width:12,lanes:4,name:'Narva mnt'},side={line:[[0,-60],[0,60]],width:8,name:'Vilmsi'}
  for(const order of [[main,side],[side,main]]){
    const a=areas(order.map(w=>[w===main?east:south,w.width,w,0]),{ways:order})
    close(Object.entries(a).filter(([k])=>k!=='paint').reduce((s,[,v])=>s+v,0),40.06*12+(40.06-12)*8)
  }
})
test('B1768: a carriageway has no dark edge where another one joins it',()=>{
  const main={line:[[-60,0],[60,0]],width:12,lanes:4,name:'Narva mnt'},side={line:[[0,0],[0,60]],width:8,name:'Vilmsi'}
  const g=new T.Group(),s=pavement({x:0,z:0,g,ways:[main,side]})
  s.add(east,0,40,12,-Infinity,Infinity,main,[0],31);s.finish()
  const {position:p,paving,slush}=g.children[0].geometry.attributes,codes={mouth:new Set(),clear:new Set()}
  for(let i=0;i<p.count;i++)if(Math.abs(slush.getX(i))<=1.001&&p.getZ(i)>1)(Math.abs(p.getX(i))<2.5?codes.mouth:Math.abs(p.getX(i))>9?codes.clear:new Set()).add(paving.getX(i))
  g.children[0].geometry.dispose()
  assert.ok(codes.clear.size&&codes.mouth.size)
  for(const c of codes.mouth)assert.ok(!codes.clear.has(c),'the mouth has its own code '+c)
})
