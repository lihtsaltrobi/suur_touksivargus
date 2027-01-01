// B2386: the flags are cloth (docs/cloth.md): what the core does is tested in tuum/src/cloth.rs; here what lies between it and the game.
import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync,readdirSync,readFileSync,statSync} from 'node:fs'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {fromNative,fromWasm} from '../public/tuum.js'
import {Loom,Sines,ROW,usable} from '../public/cloth-loom.js'
import {BUDGET,LEVELS,MOST,ROOM,aloft,carry,flag,flags,levelOf,pointsOf,weightOf} from '../public/cloth-flags.js'
import {Group,Quaternion,Vector3} from '../public/kit/three.js'

const at=p=>new URL('../'+p,import.meta.url),native=fileURLToPath(at('tuum/target/tuum-here.node'))
const wasm=async()=>usable(await fromWasm(readFileSync(at('public/tuum/tuum.wasm'))))
const kind=(long,high,mast)=>({size:[long,high],mast,weight:weightOf(long),seed:.37})
const put=(io,r,id,steps,{wind=[0,0,0],up=[0,1,0],pull=[0,0,0],from=[0,0,0],first=0,dt=0}={})=>io.set([id,steps,...from,...up,1,0,0,...wind,...pull,0,0,1,first,dt,0,0],r*ROW)
const gone=(l,id,steps,seconds,more)=>{for(let k=0;k<seconds*60;k++){put(l.room(ROW*64),0,id,steps,typeof more==='function'?more(k/60):more);l.run(1,ROOM,1/60)}return l}

test('WebAssembly and machine code weave the same cloth, bit for bit',{skip:!existsSync(native)&&'no machine code for this computer'},async()=>{
  const ls=[new Loom(await wasm()),new Loom(usable(fromNative(createRequire(import.meta.url)(native))))]
  const way=t=>({wind:[9*Math.sin(t*.7)+3,Math.sin(t*3),6*Math.cos(t)],up:t>3?[.1,.99,-.05]:[0,1,0],pull:t>2&&t<2.3?[-9,0,0]:[0,0,0]})
  for(const [i,f,sleeve] of [[0,kind(7.7,4.9,.13),false],[1,kind(1.9,1.2,.05),false],[2,kind(.3,.2,.009),true]]){
    const [a,b]=ls.map(l=>{const id=l.make(LEVELS[i],f,sleeve);gone(l,id,LEVELS[i].steps,5,way);l.regrid(id,LEVELS[2]);gone(l,id,4,1,way);return l.out.slice()})
    assert.ok(a.some(v=>v!==0)&&a.every(Number.isFinite));assert.deepEqual(new Uint32Array(a.buffer),new Uint32Array(b.buffer))
  }
})
test('in a storm a flag streams, in a calm it hangs, and it is never stretched over 3 % or in its mast',async()=>{
  const l=new Loom(await wasm())
  for(const [i,long,high,mast] of [[0,7.7,4.9,.13],[1,1.9,1.2,.05],[2,1.9,1.2,.05],[1,.3,.2,.009]]){
    const id=l.make(LEVELS[i],kind(long,high,mast),long<.9);assert.ok(id>=0)
    gone(l,id,5,6,{wind:[14,0,5]});assert.ok(l.ask(id,4)>.75*long,'streams');assert.ok(l.ask(id,0)<.03,'stretched '+l.ask(id,0));assert.ok(l.ask(id,1)>-.01,'in the mast')
    gone(l,id,5,25);assert.ok(l.ask(id,5)>.7*long,'hangs');assert.ok(Math.abs(l.ask(id,4))<.5*long);assert.ok(l.ask(id,0)<.03);assert.ok(l.ask(id,1)>-.01);assert.equal(l.ask(id,3),1)
    l.drop(id)
  }
})
test('the front of the triangles is the side its normals point to',async()=>{
  for(const l of [new Loom(await wasm()),new Sines()]){
    const g=LEVELS[2],id=l.make(g,kind(1.6,1,.04),false),m=g.nv+1;l.lay(id,0,1,0,1,0,0,8,0,0);gone(l,id,4,2,{wind:[8,0,0]})
    let good=0,all=0
    for(let i=0;i<g.nu;i++)for(let j=0;j<g.nv;j++){
      const p=k=>new Vector3().fromArray(l.out,k*3),a=i*m+j,n=p(a+1).sub(p(a)).cross(p(a+m).sub(p(a)))
      all++;if(n.dot(new Vector3().fromArray(l.out,(l.all+a)*3))>0)good++
    }
    assert.ok(good>all*.9,l.kind+' '+good+' of '+all);assert.ok(l.out[(l.all+m)*3+2]>.3,'a flag blown to +x shows its front to +z')
  }
})
test('a cloth stepped every other picture, one laid out and one put on a finer grid go on without a leap',async()=>{
  const l=new Loom(await wasm()),f=kind(1.9,1.2,.05),id=l.make(LEVELS[2],f,false)
  l.lay(id,0,1,0,1,0,0,7,0,0);gone(l,id,4,1,{wind:[7,0,0]})
  const end=({nu,nv})=>new Vector3().fromArray(l.out,(nu*(nv+1)+nv/2)*3),was=end(LEVELS[2])
  l.regrid(id,LEVELS[1]);put(l.room(ROW*64),0,id,5,{wind:[7,0,0]});l.run(1,ROOM,1/60)
  assert.ok(end(LEVELS[1]).distanceTo(was)<.25,'leapt '+end(LEVELS[1]).distanceTo(was))
  for(let k=0;k<200;k++){put(l.room(ROW*64),0,id,7,{wind:[7,0,0],dt:1/30});l.run(1,ROOM,1/60)}
  assert.ok(l.ask(id,0)<.03&&l.ask(id,3)===1)
})
test('a mast is found where its carrier stands, whatever groups lie between',()=>{
  const a=new Group(),b=new Group(),c=new Group();a.add(b);b.add(c)
  a.position.set(100,5,-40);a.rotation.y=1.1;b.position.set(1,2,3);b.rotation.set(.2,.3,-.1);b.scale.set(2,2,2);c.position.set(0,1,0);c.rotation.z=.5
  a.updateMatrixWorld(true)
  const v=[.3,.4,.5,0,1,0,1,0,0];assert.equal(carry(v,c),a)
  const w=new Vector3(.3,.4,.5).applyMatrix4(c.matrixWorld),q=c.getWorldQuaternion(new Quaternion()),u=new Vector3(0,1,0).applyQuaternion(q)
  for(const [i,x] of [...w.toArray(),...u.toArray()].entries())assert.ok(Math.abs(v[i]-x)<1e-9,i+'')
  // The same when a group's matrix was set by hand, and when `at` is told in a group that is emptied afterwards.
  b.matrixAutoUpdate=false;const z=[.3,.4,.5,0,1,0,1,0,0];carry(z,c);for(let i=0;i<9;i++)assert.ok(Math.abs(z[i]-v[i])<1e-9)
  const f=flag({on:a,from:c,at:[.3,.4,.5]});c.removeFromParent()
  const t=[...f.at,...f.up,1,0,0];carry(t,a);for(let i=0;i<6;i++)assert.ok(Math.abs(t[i]-v[i])<1e-9)
  f.drop();assert.ok(f.gone);flags.length=0
})
test('the grids go by the size on the screen and have a bound',()=>{
  assert.equal(levelOf(400),0);assert.equal(levelOf(100),1);assert.equal(levelOf(10),2);assert.equal(levelOf(1),-1)
  assert.equal(levelOf(240,0),0,'it keeps its grid a little longer');assert.equal(levelOf(240,1),1);assert.equal(levelOf(2.2,2),2);assert.equal(levelOf(2.2,-1),-1)
  assert.equal(ROOM,LEVELS.reduce((n,l,i)=>n+pointsOf(l)*MOST[i],0));assert.ok(ROOM<65536&&BUDGET<40)
  assert.equal(aloft(1),1);assert.ok(aloft(55)>2.5&&aloft(55)<=3);assert.ok(weightOf(7.7)>weightOf(.3))
})
// No flag of the old kind: three boxes or faces beside each other in blue, black and white. (Who paints something else so says why here.)
const other={
  'public/erm.js':'a small flag laid flat in a show case','public/autod-rules.js':'the paints of cars',
  'public/flags-rules.js':'the colours of the Estonian flag','public/ferry-harbour-art.js':'the colours of its three flags, handed to flag()',
}
test('no flag is made of boxes',()=>{
  const blue=/0x0072ce|#0072ce|0x2f74c0/gi,found=[]
  const walk=d=>{for(const n of readdirSync(at(d))){const p=d+'/'+n;if(statSync(at(p)).isDirectory()){if(!/vendor|kit|own|tuum$/.test(n))walk(p)}else if(/\.m?js$/.test(n)){
    const s=readFileSync(at(p),'utf8');let m
    while(m=blue.exec(s)){const near=s.slice(m.index,m.index+90).split('\n')[0];if(/^\S+?,\s*(0x(0|1[0-9a-f])(0|1[0-9a-f]){2,}|0x000000|black|ink|'#0|0x1)[^,]*,\s*(0xf|white|'#f)/i.test(near)&&!/flag\(|look/.test(s.slice(Math.max(0,m.index-160),m.index)))found.push(p)}}}}
  walk('public');assert.deepEqual([...new Set(found)].filter(p=>!other[p]),[])
})
