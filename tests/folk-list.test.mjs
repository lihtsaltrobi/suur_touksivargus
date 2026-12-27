// B1982: the list of the figures (public/folk-list.js) keeps nobody who is no longer in the city.
import test from 'node:test'
import assert from 'node:assert/strict'
import {setFlagsFromString} from 'node:v8'
import {runInNewContext} from 'node:vm'
import {folkList,FOLK,IN,HIDDEN} from '../public/folk-list.js'

setFlagsFromString('--expose-gc');const gc=runInNewContext('gc'),collect=async()=>{for(let i=0;i<4;i++){gc();await new Promise(r=>setTimeout(r,5))}}
const scene={visible:true,parent:null},thing=(parent=null)=>({visible:true,parent})
const stage=()=>{const people=new Set(),list=folkList(people,{top:()=>scene,left:o=>o.street,again:30});let n=0
  return {people,add:o=>{people.add(new WeakRef(o));return o},picture(){n++;const out=[];for(let i=0,k=list.begin();i<k;i++){const q=list.look(i,n);if(q)out.push(q)}return out}}}

test('a figure of a tile taken down goes, with its tile',async()=>{
  const s=stage(),stays=s.add(thing(scene)),refs=(()=>{const tile=thing(scene),l=[1,2,3].map(()=>s.add(thing(tile)));assert.equal(s.picture().length,4);tile.parent=null;return [tile,...l].map(o=>new WeakRef(o))})()
  for(let i=0;i<100;i++)s.picture()
  await collect();for(let i=0;i<40;i++)s.picture()
  assert.equal(refs.filter(r=>r.deref()).length,0);assert.deepEqual(s.picture().map(q=>q.o),[stays]);assert.equal(s.people.size,1)
})
test('who is put into the city, hidden or shown again is looked at as before',()=>{
  const s=stage(),o=s.add(thing()),far=s.add(thing(scene)),walker=s.add(thing(scene));walker.street=true
  assert.deepEqual(s.picture().map(q=>q.o),[far])
  o.parent=scene;let n=0;while(s.picture().length<2)n++;assert.ok(n<FOLK,n)
  o.visible=false;n=0;while(s.picture()[0].is!==HIDDEN)n++;assert.ok(n<FOLK,n);o.visible=true;assert.equal(s.picture()[0].is,IN,'shown again: at once')
})
