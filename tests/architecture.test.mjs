import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {Vector2} from '../public/kit/shaded.js'
import {architecture,pitchedRoof} from '../public/facades.js'
import {distance} from '../public/city.js'
import {mapNames,safePost} from '../public/addresses.js'
import {frontsOf} from '../public/street-name-rules.js'

const line=[[0,0],[10,0],[10,20],[0,20],[0,0]]
test('street signs stay on the verge and off all crossing roads',()=>{
  const t={x:0,z:0,solids:[],rails:[],ways:[{line:[[0,50],[100,50]],width:7},{line:[[50,0],[50,100]],width:7}]}
  const place=(x,z)=>safePost(t,x,z,()=>false,distance)
  assert.ok(place(70,55))
  assert.ok(!place(50,55))
  assert.ok(!place(50,50))
  assert.ok(!place(70,75))
  assert.ok(!place(70,54))
})
test('plate faces its own street regardless of footprint winding',()=>{
  const ways=[{name:'Pikk',width:7,line:[[-50,-8],[50,-8]]},{name:'Lai',width:7,line:[[18,-50],[18,50]]}]
  for(const path of [line,line.slice().reverse()]){
    const [wall]=frontsOf(path,'Pikk',ways)
    assert.ok(wall.a[1]===0&&wall.b[1]===0&&wall.nz===-1)
  }
})
test('building tags affect design, and irregular footprints stay flat',()=>{
  const facade=kind=>architecture(line,8,[5,10,'Pikk','32a',kind,''])
  assert.notEqual(facade('office').style,facade('apartments').style)
  assert.deepEqual(facade('house'),facade('house'))
  const points=line.slice(0,4).map(p=>new Vector2(...p))
  const {height,eaves}=pitchedRoof(points,8,11)
  assert.equal(height(5,10),11)
  assert.equal(height(0,18),eaves)
  assert.equal(height(10,12),eaves)
  assert.equal(pitchedRoof(points.slice(0,3),8,11),undefined)
})
test('minimap skips duplicate streets, overlapping labels, rim and player',()=>{
  const names=[],c={canvas:{width:420,height:420},save(){},restore(){},measureText:()=>({width:76}),strokeText(){},fillText:text=>names.push(text)}
  mapNames(c,[{names:[[210,210,'A'],[211,100,'B'],[213,91,'C'],[210,350,'B'],[10,12,'D']]}],x=>x,(x,z)=>z,false)
  assert.deepEqual(names,['B'])
})
// B2122: five files gave onSetup an order number, which it does not take: the function was dropped and the hook threw at the start.
test('onSetup is given a function and nothing before it',()=>{
  const dir=new URL('../public/',import.meta.url),bad=[]
  for(const f of readdirSync(dir,{recursive:true}))if(String(f).endsWith('.js')&&!String(f).includes('vendor')&&/\bonSetup\(\s*[\d'"]/.test(readFileSync(new URL(String(f).replaceAll('\\','/'),dir),'utf8')))bad.push(f)
  assert.deepEqual(bad,[])
})
