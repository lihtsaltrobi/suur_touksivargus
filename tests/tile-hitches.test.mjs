// B1982: the places where a tile's build held one picture for 20 to 86 ms on a console: now each in short steps, with the same result.
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../public/vendor/three.module.min.js'
import {prepare} from '../public/grades.js'
import {begin} from '../public/build-steps.js'
import * as R from '../public/vabaduse-rules.js'
import {openGround} from '../public/vabaduse-art.js'
import {rimming} from '../public/car-parks-rules.js'
import {walkerWays,walkerWaysOf} from '../public/walker-ways-rules.js'
import {dealt,mixAt,useRows} from '../public/car-mix-rules.js'
import {vabaduseGrades,vabadusePlaza} from '../server/vabaduse.mjs'

// Runs a job whose every late() says yes, and counts its pauses.
const slowly=job=>{
  const now=performance.now;let at=0,n=0
  performance.now=()=>at+=10
  try{for(;;){begin();const q=job.next();if(q.done)return {n,value:q.value};n++}}finally{performance.now=now}
}
test('Vabaduse square: the ground round the holes covers all of the tile but them, in many short steps',()=>{
  const plane=new T.PlaneGeometry(300,300,96,96).rotateX(-Math.PI/2),pos=plane.attributes.position,all=plane.index.count
  for(let i=0;i<pos.count;i++)pos.setY(i,3)
  const t={x:600,z:600,grid:Array(289).fill(17),ways:[],grades:prepare(vabaduseGrades(2,2),R.datum),plaza:vabadusePlaza(2,2),g:new T.Group(),groundMesh:new T.Mesh(plane),ground:new T.MeshBasicMaterial()}
  const {n}=slowly(openGround(t));assert.ok(n>150,n+' steps')
  const rim=t.g.children[0].geometry.attributes.position,left=plane.index.array
  assert.ok(left.length<all&&left.length>all*.9&&left.constructor===Uint16Array)
  const size=(p,a,b,c)=>Math.abs((p.getX(b)-p.getX(a))*(p.getZ(c)-p.getZ(a))-(p.getX(c)-p.getX(a))*(p.getZ(b)-p.getZ(a)))/2
  let laid=0;for(let i=0;i<left.length;i+=3)laid+=size(pos,left[i],left[i+1],left[i+2])
  let round=0;for(let i=0;i<rim.count;i+=3)round+=size(rim,i,i+1,i+2)
  assert.ok(round>0)
  // How much of the tile is hole, by a grid of points half a metre apart.
  let open=0;for(let x=450.25;x<750;x+=.5)for(let z=450.25;z<750;z+=.5)if(R.holes.some(h=>{let c=false;for(let i=0,j=h.length-1;i<h.length;j=i++){const [a,b]=h[i],[u,v]=h[j];if(b>z!==v>z&&x<(u-a)*(z-b)/(v-b)+a)c=!c}return c}))open+=.25
  assert.ok(open>200&&Math.abs(90000-laid-round-open)<25,'laid '+laid+' round '+round+' open '+open)
  for(let i=0;i<rim.count;i++)assert.ok(Math.abs(rim.getY(i)-3)<1e-4)
})
test('a long side of a car park gets the same kerbstones in pieces as in one go',()=>{
  const ring=[[0,0],[203,0],[203,40],[0,40],[0,0]],ways=[{line:[[90,-20],[90,20]],width:6}]
  const {n,value}=slowly(rimming(ring,ways,[]));assert.ok(n>14,n+' steps')
  const along=value.filter(k=>k.z===0),each=203/Math.ceil(203/4)
  assert.equal(along.length,Math.ceil(203/4)-[...Array(Math.ceil(203/4))].filter((_,k)=>[k,k+.5,k+1].some(q=>Math.abs(q*each-90)<=4)).length)
  for(const k of along)assert.ok(Math.abs(k.len-each)<1e-9&&Math.abs(k.x-90)>4)
  assert.equal(new Set(along.map(k=>k.x)).size,along.length)
})
test('the rules for walkers are made a street at a time, once for a tile',()=>{
  const t={ways:Array.from({length:12},(_,i)=>({line:[[i*20,0],[i*20,90]],width:8,name:'Tänav '+i}))}
  const {n,value}=slowly(walkerWaysOf(t));assert.equal(n,12);assert.equal(walkerWays(t),value)
  assert.ok(value.asphalt(20,40,false)&&!value.asphalt(30,40,false))
})
test('the lanes of the car kinds are dealt in many short steps, the same as at once, also when somebody asks half way',()=>{
  const at=()=>{const out=[];for(let x=-60e3;x<140e3;x+=1700)out.push(mixAt(x,x/3));return JSON.stringify(out)}
  useRows();const whole=at()
  useRows();const {n}=slowly(dealt());assert.ok(n>1000,n+' steps');assert.equal(at(),whole)
  useRows();const job=dealt(),now=performance.now;let t=0;performance.now=()=>t+=10
  try{for(let k=0;k<300;k++)job.next()}finally{performance.now=now}
  assert.equal(at(),whole);assert.ok(job.next().done)
})
