// B2175: the trams drive on the rails one sees (tools/tram-lay.mjs, tools/lay-trams.mjs).
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {lines,point,pose,unpack} from '../public/transit.js'
import {lineAt,specials} from '../public/special-tram.js'
import {lay,network,packTenths,streetTracks} from '../tools/tram-lay.mjs'

const data=JSON.parse(gunzipSync(readFileSync(new URL('../server/transit.json.gz',import.meta.url)))),plan=JSON.parse(readFileSync(new URL('../server/transit-plan.json',import.meta.url))).lines
const trams=lines(data.routes).filter(r=>r.mode===4),tracks=data.tracks.map(unpack)
const cells=new Map();for(const l of tracks)for(let i=1;i<l.length;i++){
  const p=l[i-1],q=l[i];for(let a=Math.floor((Math.min(p[0],q[0])-1)/20);a<=(Math.max(p[0],q[0])+1)/20;a++)for(let b=Math.floor((Math.min(p[1],q[1])-1)/20);b<=(Math.max(p[1],q[1])+1)/20;b++){const k=a+','+b;if(!cells.has(k))cells.set(k,[]);cells.get(k).push([p,q])}
}
const off=(x,z)=>Math.min(...(cells.get(Math.floor(x/20)+','+Math.floor(z/20))||[]).map(([[a,b],[u,v]])=>{const dx=u-a,dz=v-b,f=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1)));return Math.hypot(x-a-dx*f,z-b-dz*f)}))

test('every tram line lies on a drawn track, metre by metre',()=>{
  assert.equal(trams.length,12)
  for(const r of [...trams,...Object.keys(specials).map(k=>lineAt(trams,+k))])for(let d=0;d<=r.length;d++){const p=point(r,d),o=off(p.x,p.z);assert.ok(o<.1,`${r.ref} ${r.to} at ${d} m (${p.x|0}, ${p.z|0}) is ${o.toFixed(1)} m off the rails`)}
})
test('a tram turns evenly: no kink in the line, no sudden turn of a car',()=>{
  for(const r of trams){
    let last=null
    for(let d=10;d<r.length;d+=.5){
      const a=pose(r,d,9.6).a;if(last!==null){let t=Math.abs(a-last);t=Math.min(t,2*Math.PI-t);assert.ok(t<.06,`${r.ref} ${r.to} at ${d} m turns ${(t*57.3).toFixed(1)}° in half a metre`)}
      last=a
    }
  }
})
test('every line has its stops in order on it, and a wait of nearly ten seconds or more at each',()=>{
  for(const r of trams){
    assert.ok(r.stops.every((d,i)=>d>=0&&d<=r.length+.05&&(!i||d>r.stops[i-1]+25)),r.ref+' '+r.to)
    assert.ok(plan[r.mode+'|'+r.ref+'|'+r.to].waits.every(w=>w>9.4),r.ref+' '+r.to)
  }
})

// Two tracks side by side, each for one way, with a loop at the end; and a yard.
const way=(id,nodes,line,tags={})=>({id,nodes,line,oneway:!!tags.oneway,tags:{railway:'tram',...tags}})
const ways=[way(1,['a','b'],[[0,0],[300,0]],{oneway:'yes'}),way(2,['c','d'],[[300,-3],[0,-3]],{oneway:'yes'}),
  way(3,['b','e','c'],[[300,0],[320,-1.5],[300,-3]].map(([x,z],i)=>i===1?[340,-1.5]:[x,z]),{oneway:'yes'}),way(4,['b','y'],[[300,0],[400,40]],{service:'yard'}),way(5,['q','r'],[[900,0],[950,0]])]
test('the network: without yards and lone pieces, switches stay points of the tracks',()=>{
  const own=streetTracks(ways);assert.deepEqual(own.map(w=>w.id),[1,2,3])
  const n=network([way(1,['a','m','b'],[[0,0],[50,.05],[100,0]]),way(2,['m','x'],[[50,.05],[90,20]])])
  assert.deepEqual(n.tracks[0],[[0,0],[50,.1],[100,0]].map(p=>p.map(v=>Math.round(v*10)/10)))
})
test('a line goes onto the track of its own way, however near the other is, and its stops with it',()=>{
  const {edges}=network(streetTracks(ways).filter(w=>w.id<3))
  const there=lay([[5,-2.5],[295,-2.5]],[6,150],edges),back=lay([[295,-.5],[5,-.5]],[6,150],edges)
  assert.ok(there.line.every(p=>p[1]===0)&&back.line.every(p=>p[1]===-3))
  assert.deepEqual(there.stops,[6,150]);assert.ok(there.off<2.6)
  assert.deepEqual(lay(there.line,there.stops,edges).line,there.line,'laid once more it stays')
  assert.throws(()=>lay([[0,0],[300,0],[300,400]],[],edges),/no track leads on/)
})
test('packed in tenths and unpacked it is the same line',()=>{
  const l=[[10.3,-4.7],[10.4,-4.6],[99.9,.1]];for(const [i,p] of unpack(packTenths(l)).entries())for(const k of [0,1])assert.ok(Math.abs(p[k]-l[i][k])<1e-9)
})
