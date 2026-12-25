// B2005: Tallinn's LoD2 houses survive a restart: the archive is fetched once and later starts read the disk.
import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {E,N} from '../server/geo.mjs'
import {houses} from '../server/land.mjs'
import {useLod2Cache,closeLod2Cache} from '../server/lod2.mjs'

// One box of a house, 20 x 10 m, its first corner at game x,z, in a zip with one stored file.
function archive(x,z){
  const at=(a,b,h)=>`${N-z-b} ${E+x+a} ${h}`,ring=l=>`<gml:posList>${l.join(' ')}</gml:posList>`
  const base=[[0,0],[0,10],[20,10],[20,0],[0,0]],top=[...base].reverse()
  const gml=Buffer.from(`<x><core:cityObjectMember><bldg:measuredHeight>12</bldg:measuredHeight>${ring(base.map(p=>at(...p,5)))}${ring(top.map(p=>at(...p,17)))}</core:cityObjectMember></x>`)
  const name=Buffer.from('a.gml'),local=Buffer.alloc(30),dir=Buffer.alloc(46),end=Buffer.alloc(22)
  local.writeUInt32LE(0x04034b50,0);local.writeUInt16LE(name.length,26)
  dir.writeUInt32LE(0x02014b50,0);dir.writeUInt32LE(gml.length,20);dir.writeUInt32LE(gml.length,24);dir.writeUInt16LE(name.length,28)
  end.writeUInt32LE(0x06054b50,0);end.writeUInt32LE(30+name.length+gml.length,16)
  return Buffer.concat([local,name,gml,dir,name,end])
}
test('B2005: the second start has Tallinn\'s houses at once, without the network',async()=>{
  const dir=mkdtempSync(join(tmpdir(),'lod2-')),file=join(dir,'a.sqlite');let asked=0
  try{
    useLod2Cache(file)
    const get=async url=>{asked++;assert.match(url,/hooned_lod2-Tallinn-citygml/);return new Response(archive(3300,1500))}
    const first=await houses(11,5,E,N,get)
    assert.ok(first?.some(b=>b.h>0),JSON.stringify(first))
    assert.equal(await houses(0,0,E,N,get),null) // no house there: still nothing, so the map's own blocks stay
    assert.equal(asked,1)
    closeLod2Cache();useLod2Cache(file)
    assert.deepEqual(await houses(11,5,E,N,async()=>{throw Error('offline')}),first)
  }finally{closeLod2Cache();rmSync(dir,{recursive:true,force:true})}
})
