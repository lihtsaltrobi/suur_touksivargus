import test from 'node:test'
import assert from 'node:assert/strict'
import {manifest} from '../public/plugins/touksiliit/index.js'
import {door,marker,party,talks,innocent,turn,says,handover,permits,nextPermit,readHeld} from '../public/plugins/touksiliit/rules.js'
import {parties} from '../public/parody-names.js'

test('the office belongs to the made-up party and stands on Narva maantee',()=>{
  assert.ok(parties.some(q=>q.name===party)&&manifest.name.startsWith(party))
  assert.ok(door.x>1500&&door.x<1650&&Math.abs(Math.hypot(marker.x-door.x,marker.z-door.z)-2.2)<.05)
  const said=[...talks.flat(),...innocent,...permits,party].join(' ').toLowerCase()
  for(const real of ['keskerakond','reformierakond','ekre','isamaa','sotsiaaldemokraat','eesti 200','parempoolsed','rohelised'])assert.ok(!said.includes(real),real)
})
test('each pair talks in turns and the envelope changes hands',()=>{
  for(const i of talks.keys()){
    assert.equal(talks[i].length%2,0)
    const all=new Set();for(let k=0;k<talks[i].length;k++)all.add(says(i,(k+.1)*turn).text)
    assert.equal(all.size,talks[i].length)
    const way=Array.from({length:80},(_,k)=>handover(i,k*.1));assert.ok(way.every(q=>q>=0&&q<=1)&&way.includes(0)&&way.includes(1))
  }
})
test('every envelope brings a new permit until all are held',()=>{
  const held=[];for(let i=nextPermit(held,.99);i!==null;i=nextPermit(held,Math.random())){assert.ok(!held.includes(i));held.push(i)}
  assert.equal(held.length,permits.length)
  assert.deepEqual(readHeld('[1,1,99,"a",2]'),[1,2]);assert.deepEqual(readHeld('{'),[]);assert.deepEqual(readHeld(null),[])
})
