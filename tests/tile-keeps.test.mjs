// B1982: what a built tile keeps, in few things: the collections of the young last as long as there are things that outlive them.
import test from 'node:test'
import assert from 'node:assert/strict'
process.env.OFFLINE='1'
const {Cells}=await import('../public/cells.js')
const {walkerWays}=await import('../public/walker-ways-rules.js')

let s=5
const random=()=>(s=Math.imul(s,48271)>>>1)/2147483648
const rowOf=(c,k)=>{const out=[];for(let n=c.first(k);n>=0;n=c.next(n))out.push(c.of(n));return out}
test('a grid of squares answers as a map of lists does, in the order things were put',()=>{
  for(const size of [0,1,7,3000]){
    const cells=new Cells(),lists=new Map()
    for(let i=0;i<size;i++)for(let n=0;n<4;n++){
      const k=(Math.floor(random()*60)-30)*65536+Math.floor(random()*60)-30,l=lists.get(k)
      cells.put(k,i);if(!l)lists.set(k,[i]);else if(l.at(-1)!==i)l.push(i)
    }
    cells.seal()
    for(let i=-32;i<32;i++)for(let j=-32;j<32;j++)assert.deepEqual(rowOf(cells,i*65536+j),lists.get(i*65536+j)||[])
  }
})
test('the walkers\' roads answer by the nearest things of their square: along, over and beside a road, on its bridge and off it',()=>{
  const main={line:[[0,-100],[0,100]],width:12,lanes:4,name:'Pärnu mnt'},side={line:[[0,0],[300,0]],width:7},over={line:[[50,-60],[50,60]],width:8,bridge:true}
  const {asphalt}=walkerWays({ways:[main,side],reach:[over]})
  assert.deepEqual([asphalt(0,50,false,0,1),asphalt(0,50,false,1,0),asphalt(0,50,false),asphalt(9,50,false)],[3,2,3,0])
  assert.deepEqual([asphalt(200,1,false,0,1),asphalt(200,1,false,1,0),asphalt(200,5,false,0,1)],[1,3,0])
  assert.deepEqual([asphalt(50,30,true,1,0),asphalt(50,30,false,1,0)],[1,0])
})
