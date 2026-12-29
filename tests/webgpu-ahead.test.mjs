// B1982: a new tile's things go through their first drawing before the tile is shown (public/webgpu-ahead.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from '../public/vendor/three.module.min.js'
import {ahead,things,orderOf,PATIENCE,HURRY} from '../public/webgpu-ahead.js'

const read=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')
// A clock of the test's own; each drawing takes `cost` ms of a picture's 3.
function stage(cost=1){
  let t=0,spent=0;const drawn=[],lacks=new Set()
  const known=new Set(),firsts={news:0,made:0,knows:(o,into)=>known.has(o+':'+into),left:share=>3*share-spent,quietly(f){firsts.made++;t+=cost;spent+=cost;firsts.o=null;f();return !lacks.has(firsts.o)},o:null}
  const all=ahead(firsts,{now:()=>t}),draw=o=>{firsts.o=o;drawn.push(o)}
  return {all,drawn,lacks,draw,firsts,known,next(ms=16){t+=ms;spent=firsts.made=0},spend(ms){spent+=ms},picture(){this.next();all.picture(draw)}}
}
test('things are made ready in what is left of the time of each picture, in their order, and then the tile may come',()=>{
  const s=stage(),ready=s.all.add([1,2,3,4,5,6,7]);assert.equal(ready(),false)
  s.picture();assert.deepEqual(s.drawn,[1,2,3])
  // A picture that has spent its time on new things of its own makes none.
  s.next();s.spend(3);s.all.picture(s.draw);assert.equal(s.drawn.length,3)
  s.picture();assert.equal(ready(),false);s.picture();assert.equal(ready(),true)
  assert.deepEqual(s.drawn,[1,2,3,4,5,6,7]);assert.equal(s.all.busy,false)
})
test('one whose program is still being made is looked at again, one that is gone is not waited for',()=>{
  const s=stage();s.lacks.add('b');const ready=s.all.add(['a','b']);s.picture();assert.equal(ready(),false)
  for(let i=0;i<3;i++)s.picture();assert.deepEqual(s.drawn,['a','b']) // not in every picture
  s.lacks.clear();s.picture();assert.deepEqual(s.drawn,['a','b','b']);assert.equal(ready(),true)
  const g=stage();g.lacks.add('x');const there=g.all.add(['x']);g.next();g.all.picture(o=>{g.draw(o);return false});assert.equal(there(),true)
})
test('the ground is never waited for longer than so, and a tile given up or shown is let go',()=>{
  const s=stage();s.lacks.add(1);const ready=s.all.add([1],HURRY);s.picture();assert.equal(ready(),false);s.next(HURRY);assert.equal(ready(),true);assert.equal(s.all.busy,false)
  assert.ok(HURRY<PATIENCE&&PATIENCE<=3000)
  let there=true;s.all.add([1],PATIENCE,()=>there);s.picture();assert.equal(s.all.busy,true);there=false;const n=s.drawn.length;s.picture();assert.equal(s.all.busy,false);assert.equal(s.drawn.length,n)
  s.all.add([1]);s.next(2000);s.all.picture(s.draw);assert.equal(s.all.busy,false,'nobody asks for it any more')
})
test('the maps take what they show, no more than half of the time, and all of it before the tile comes',()=>{
  const s=stage(),ready=s.all.add([1,2,3,4]);s.next();const near=[];s.all.map('near',o=>o!==2,o=>near.push(o));assert.deepEqual(near,[1,3])
  s.all.picture(s.draw);assert.deepEqual(s.drawn,[1]);s.picture();assert.equal(ready(),false,'the map has not seen all')
  s.next();s.all.map('near',o=>o!==2,o=>near.push(o));assert.deepEqual(near,[1,3,4]);assert.equal(ready(),true)
  // What is about to turn see-through comes before a tile, and in no map: it casts as it did.
  s.all.add(['tile']);s.all.add([{object:1}],undefined,undefined,true);s.next();s.all.map('near',()=>true,o=>near.push(o));assert.equal(near.at(-1),'tile')
  s.drawn.length=0;s.picture();assert.deepEqual(s.drawn[0],{object:1})
})
test('what comes near is made ready one part a picture, in pictures without a new thing, and after any tile',()=>{
  const s=stage(.1),of=()=>s.drawn.map(c=>c.o??c);s.known.add('b:1')
  s.all.comers.push({o:'a',into:4},{o:'a',into:1},{o:'b',into:1},{o:'c',into:1});s.all.shades.push({o:'a',into:2})
  s.next();s.all.shade(s.draw);assert.deepEqual(of(),['a']);s.all.picture(s.draw);assert.equal(s.drawn.length,1,'one, map or picture')
  s.firsts.news=1;s.picture();assert.equal(s.drawn.length,1);s.firsts.news=0
  s.picture();s.picture();assert.deepEqual(s.drawn.slice(1).map(c=>c.into),[4,1])
  s.all.add(['tile']);s.picture();assert.equal(of().at(-1),'tile');s.all.add([]);s.drawn.length=0
  for(let i=0;i<200;i++)s.picture();assert.deepEqual(of(),['c'],'what three.js knows already is passed over');assert.equal(s.all.comers.length,0)
  // One whose program is not there yet is tried a few times, not for ever.
  s.firsts.quietly=f=>{s.firsts.made++;f();return false};s.drawn.length=0;s.all.comers.push({o:'d',into:1});for(let i=0;i<20;i++)s.picture();assert.equal(s.drawn.length,4)
})
test('only what the picture draws by itself is made ready, in the order it has there',()=>{
  const g=new T.Group(),m=new T.MeshBasicMaterial(),box=new T.BoxGeometry(),mesh=(o={})=>{const q=Object.assign(new T.Mesh(box,m),o);g.add(q);return q}
  g.visible=false;const a=mesh(),inside=new T.Group();inside.renderOrder=2;g.add(inside);const b=new T.Mesh(box,m);b.renderOrder=3;inside.add(b)
  mesh({visible:false});mesh({material:[m,m]});g.add(new T.InstancedMesh(box,m,0),new T.SkinnedMesh(box,m),new T.Points(box,new T.PointsMaterial()));mesh({onBeforeRender(){throw 1}})
  const c=mesh();c.onBeforeRender=Object.assign(()=>{},{place:true})
  assert.deepEqual(things(g),[a,b,c]);assert.deepEqual(things(g,o=>o===a),[b,c])
  assert.equal(orderOf(b),2003);assert.equal(orderOf(a),0)
})
test('the game asks for it under WebGPU only, and shows nothing of it',()=>{
  const lean=read('webgpu-lean.js'),patch=read('webgpu-patch.js'),unseen=read('unseen.js'),bundles=read('webgpu-bundles.js')
  assert.match(lean,/backend\.draw=function\(o,info\)\{\r?\n\s+if\(renderer\.quiet\)return/)
  assert.match(patch,/if\(renderer\.firsts\?\.skips\(object,scene,camera,material,geometry\)\)return[^]*?fit\(geometry,free\);renderer\.firsts\?\.spend/)
  assert.match(unseen,/if\(isWebGPU\(renderer\)\)\{const ready=yield\* readying\(groups\);if\(ready\)return ready\}/)
  assert.match(bundles,/readyMap\(ctx,camera,from,lights\)\r?\n/);assert.match(bundles,/readyPicture\(camera,from,lights\)\r?\n/)
  assert.match(read('see-through.js'),/isWebGPU\(renderer\)\?readied\(pairs\):drawable\(pairs\)/)
  assert.match(read('grove.js'),/swaps\.ready\(mesh,fadePaint,pair\)/)
})
test('B1982: what goes in parts goes on in the next picture, not four pictures later',()=>{
  let parts=0;const firsts={news:0,made:0,parted:false,knows:()=>false,left:()=>3,quietly(f){f();this.parted=parts<5;return !this.parted}}
  const all=ahead(firsts,{now:()=>0}),ready=all.add(['road']);let pictures=0
  while(!ready()&&pictures<50){pictures++;all.picture(()=>{parts++})}
  assert.equal(parts,5);assert.equal(pictures,5)
})
