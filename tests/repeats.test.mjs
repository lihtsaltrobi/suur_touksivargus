import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../public/vendor/three.module.min.js'
import {numbers,near,flat,slack,shared,lamps,ways,same,settle} from '../public/repeats-rules.js'
import {pack} from '../public/repeats.js'

test('B1982: the numbers of a value, whatever holds them',()=>{
  const o=[]
  assert.equal(numbers(3,o),1);assert.equal(o[0],3)
  assert.equal(numbers(new T.Color(.1,.2,.3),o),3);assert.deepEqual(o.slice(0,3),[.1,.2,.3])
  assert.equal(numbers({x:1,y:2,z:3,w:4},o),4);assert.deepEqual(o,[1,2,3,4])
  assert.equal(numbers(new T.Vector2(5,6),o),2)
  for(const v of [null,undefined,[1,2],'a',new T.Matrix4()])assert.equal(numbers(v,o),-1)
})
test('B1982: a drift nobody sees is not sent, one that adds up is',()=>{
  const [rel,abs]=slack.color,held=[2,.5,0]
  assert.ok(near(held,[2.001,.5,0],3,rel,abs));assert.ok(!near(held,[2.01,.5,0],3,rel,abs))
  assert.ok(!near(held,[NaN,.5,0],3,rel,abs),'never kept when it cannot be told')
  assert.ok(near([1],[1],1));assert.ok(!near([1],[1+1e-7],1),'exact unless told otherwise')
  let have=1,sent=0
  for(let i=0;i<100;i++){const v=1+i*.0005;if(!near([have],[v],1,rel,abs)){have=v;sent++}assert.ok(Math.abs(have-v)<=.0022)}
  assert.ok(sent>5&&sent<40)
})
test('B1982: lists are laid out as three.js sends them',()=>{
  const out=new Float32Array(64),m=[new T.Matrix4().makeTranslation(1,2,3),new T.Matrix4()]
  assert.equal(flat(m,2,out),32);assert.deepEqual([...out.slice(12,16)],[1,2,3,1]);assert.equal(out[31],1)
  assert.equal(flat([new T.Vector4(1,2,3,4)],1,out),4);assert.deepEqual([...out.slice(0,4)],[1,2,3,4])
  assert.equal(flat([1,2,3],3,out),3)
  assert.equal(flat([],2,out),-1);assert.equal(flat(m,3,out),-1,'shorter than the program wants');assert.equal(flat(new Float32Array(99),99,out),-1)
})
test('B1982: what every material shares by reference is found, what three.js copies is not',()=>{
  const v={x:1,y:2,z:3},q=shared([{a:{value:v},b:{value:new T.Vector3()},c:{value:2},d:{value:[]},e:{value:null}},{f:{value:{x:0,y:0}},g:{value:new T.Color()}}])
  assert.deepEqual([...q.keys()],['a','f']);assert.equal(q.get('a').value,v)
  assert.equal(T.UniformsUtils.clone({a:{value:v}}).a.value,v,'three.js still hands a plain object on as it is')
  assert.ok(!near(q.get('a').held,[1,2,3],3),'sent the first time')
})
test('B1982: a list of lights has a new turn when something in it has moved enough, not before',()=>{
  const sun={direction:new T.Vector3(0,1,0),color:new T.Color(1,1,1)},far={direction:new T.Vector3(),color:new T.Color(0,0,0)},list=[sun,far],book=lamps()
  const first=book.turn(list,1);assert.ok(first>0);assert.equal(book.turn(list,2),first)
  far.direction.x=9;assert.equal(book.turn(list,3),first,'a black light\'s way is read by nobody')
  let most=0,had=sun.direction.x,turn=first
  for(let i=4;i<400;i++){sun.direction.x+=.0001;const t=book.turn(list,i);if(t!==turn){turn=t;had=sun.direction.x}most=Math.max(most,Math.abs(sun.direction.x-had))}
  assert.ok(turn>first+20&&most<=slack.direction[1],'never farther off than slack allows: '+most)
  sun.color.r=.5;const next=book.turn(list,500);assert.ok(next>turn);sun.color.r=.9;assert.equal(book.turn(list,500),next,'asked once a picture')
  far.color.g=.1;assert.ok(book.turn(list,501)>next);list.pop();assert.ok(book.turn(list,502)>next+1)
  list.push({map:new T.Texture()});assert.equal(book.turn(list,503),0)
})
test('B1982: a material\'s values in one piece: only what changed goes on, and all three.js sees to itself',()=>{
  const sent=[],one=(id,type,cache=[])=>({id,type,cache,setValue(gl,v){sent.push(id);if(v?.isColor)[cache[0],cache[1],cache[2]]=[v.r,v.g,v.b];else if(v?.isVector2)[cache[0],cache[1]]=[v.x,v.y];else cache[0]=v}})
  const uniforms={diffuse:{value:new T.Color(1,0,0)},opacity:{value:1},map:{value:{}},ambientLightColor:{value:[1,2,3],needsUpdate:true},at:{value:new T.Vector2(1,2)},turn:{value:new T.Matrix3()}}
  const list=[one('diffuse',0x8b51),one('opacity',0x1406),one('map',0x8b5e),one('ambientLightColor',0x8b51),one('at',0x8b50),one('turn',0x8b5b)]
  pack(list,uniforms);assert.equal(list.length,1);assert.ok(list.packed)
  const go=()=>{sent.length=0;assert.notEqual(uniforms[list[0].id].needsUpdate,false);list[0].setValue({},uniforms[list[0].id].value,{});return sent.join()}
  assert.equal(go(),'diffuse,opacity,map,ambientLightColor,at,turn');assert.equal(go(),'map,ambientLightColor,turn')
  uniforms.ambientLightColor.needsUpdate=false;uniforms.diffuse.value.g=.5;uniforms.opacity.value=.5;assert.equal(go(),'diffuse,opacity,map,turn')
  uniforms.at.value=new T.Vector2(1,3);assert.equal(go(),'map,at,turn')
  uniforms.diffuse.value=new T.Vector3(1,2,3);assert.match(go(),/^diffuse/,'another kind of value than at first')
  assert.deepEqual([ways(0x8b5e,{}),ways(0x8b52,[1,2,3,4]),ways(0x8b52,new T.Vector4()),ways(0x8b51,null)],[0,0,5,0]);assert.ok(!same(1,[NaN],NaN))
})
test('B1982: how a picture lies on its material is worked out again whenever it has changed',()=>{
  const t=new T.Texture(),want=()=>new T.Matrix3().setUvTransform(t.offset.x,t.offset.y,t.repeat.x,t.repeat.y,t.rotation,t.center.x,t.center.y).elements
  const check=()=>{t.updateMatrix();assert.deepEqual(t.matrix.elements,want())}
  check();check();t.offset.x=.3;check();t.repeat.set(2,3);check();t.rotation=1;check();t.center.set(.5,.5);check()
  const u=new T.Texture();u.offset.x=.3;t.copy(u);check();t.matrix.identity();check()
  const m=new T.Matrix4();for(const e of [new T.Euler(),new T.Euler(1,0,0),new T.Euler(-0,0,0)])assert.ok(m.makeRotationFromEuler(e).equals(new T.Matrix4().makeRotationFromQuaternion(new T.Quaternion().setFromEuler(e)))||e.x===1)
})
test('B1982: a matrix is sent when a number of it is another to the graphics card',()=>{
  const held=new Float32Array(16).fill(NaN),m=new T.Matrix4().makeTranslation(.1,.2,.3)
  assert.ok(settle(held,m.elements,16));assert.deepEqual([...held],m.elements.map(Math.fround));assert.ok(!settle(held,m.elements,16))
  m.elements[12]+=1e-12;assert.ok(!settle(held,m.elements,16),'the same in 32 bits');m.elements[15]=2;assert.ok(settle(held,m.elements,16));assert.equal(held[15],2)
  m.elements[0]=5;m.elements[15]=1;settle(held,m.elements,16);assert.equal(held[0],5);assert.equal(held[15],1)
})
