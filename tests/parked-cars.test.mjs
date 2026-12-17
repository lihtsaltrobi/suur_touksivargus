// B1459: the made-up make Põrsas, cars that only stand, and how the ones close by become real.
import test from 'node:test'
import assert from 'node:assert/strict'
import {T,vehicle,dispose} from '../public/art.js'
import {styles,standing,show,park} from '../public/parked-cars.js'
import {swap,close,far} from '../public/parked-rules.js'
import {vehicles} from '../public/motion.js'
import {hulls} from '../public/thing-rules.js'
import {wheelSpots} from '../public/tyres.js'
import {spots} from '../public/lamp-rules.js'
import {layouts} from '../public/seats.js'
import {profiles} from '../public/sound.js'
import {rides} from '../public/whoosh-rules.js'
import {soft} from '../public/lean-rules.js'
import {cars} from '../public/parody-names.js'

const lot=n=>Array.from({length:n},(_,i)=>({x:i*3,y:1,z:-5,a:.4,type:styles[i%styles.length],color:0x102030+i}))
test('every car body is in all the tables of vehicles',()=>{
  for(const type of ['Coupe','Crossover','Sport','SUV','Estate','Car'])for(const [name,table] of Object.entries({vehicles,hulls,wheelSpots,spots,layouts,profiles,rides,soft,cars}))assert.ok(type in table,type+' in '+name)
  // Real makes and badges stay out of the game.
  for(const type of ['Coupe','Crossover'])assert.match(cars[type],/^Põrsas /)
})
test('a standing car has the outline of the one that drives, in far fewer triangles',()=>{
  for(const type of styles){
    const g=new T.Group(),[q]=standing(g,[{x:0,y:0,z:0,a:0,type,color:0xffffff}]),full=vehicle(new T.Group(),type,0xffffff)
    q.mesh.geometry.computeBoundingBox()
    const a=q.mesh.geometry.boundingBox,b=new T.Box3().setFromObject(full),count=o=>{let n=0;o.traverse(m=>{if(m.isMesh)n+=m.geometry.attributes.position.count/3});return n}
    // Mirrors, roof rails and the like are left out.
    for(const k of ['x','y','z'])assert.ok(Math.abs(a.max[k]-b.max[k])<.26&&Math.abs(a.min[k]-b.min[k])<.26,type+' '+k+' '+[a.min[k],b.min[k],a.max[k],b.max[k]])
    assert.ok(count(q.mesh)<560&&count(q.mesh)*2.5<count(full),type+' '+count(q.mesh))
    dispose(g)
  }
})
test('a car park is one mesh a style, and a car that has been taken is not drawn',()=>{
  const g=new T.Group(),list=standing(g,lot(60)),m=new T.Matrix4()
  assert.equal(g.children.length,styles.length)
  assert.equal(g.children.reduce((n,o)=>n+o.count,0),60)
  const q=list[7];q.mesh.getMatrixAt(q.i,m);assert.ok(Math.abs(m.elements[12]-21)<1e-5&&m.determinant()>.99)
  show(q,false);q.mesh.getMatrixAt(q.i,m);assert.equal(m.determinant(),0)
  show(q);q.mesh.getMatrixAt(q.i,m);assert.ok(m.determinant()>.99)
  const t={props:[]};park(t,list)
  assert.equal(new Set(t.standing.map(q=>q.id)).size,60);assert.equal(t.props.length,60)
  for(const q of t.standing)assert.ok(q.slab.h>2&&q.slab.h<3)
})
test('a standing car becomes real beside the player and stays away once somebody has taken it',()=>{
  assert.equal(swap('still',close+1,false),'still');assert.equal(swap('still',close-1,false),'real')
  assert.equal(swap('real',(close+far)/2,false),'real');assert.equal(swap('real',far+1,false),'still')
  for(const is of ['still','real','taken'])for(const away of [1,500])assert.equal(swap(is,away,true),'taken')
  assert.equal(swap('taken',500,false),'still')
})
