// For the tests of public/kit (B2299): the same call made on three.js's class and on ours must leave the same behind, to the last bit.
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'

// A thing as plain words: its fields by name (not the order), lists with their kind, and what cannot be told apart by === marked: -0, NaN.
const num=n=>Object.is(n,-0)?'-0':Number.isFinite(n)?n:String(n)
export function plain(o,seen=new Map()){
  if(typeof o==='number')return num(o)
  if(typeof o==='function')return 'function'
  if(o===null||typeof o!=='object')return o
  if(seen.has(o))return 'again '+seen.get(o)
  seen.set(o,seen.size)
  if(ArrayBuffer.isView(o))return [Object.prototype.toString.call(o),o.length,...Array.from(o,num)]
  if(Array.isArray(o))return Array.from(o,v=>plain(v,seen))
  const to={}
  for(const k of Object.keys(o).sort())if(!/^(is[A-Z]|uuid$|_uuid$|id$)/.test(k))to[k]=plain(o[k],seen)
  const marks=[];for(const k in o)if(/^is[A-Z]/.test(k)&&o[k]===true)marks.push(k)
  if(marks.length)to.marks=marks.sort().join()
  return to
}
// (deepEqual of node is slow with long lists: the words first.)
export function same(ours,theirs,what=''){
  const a=JSON.stringify(plain(ours)),b=JSON.stringify(plain(theirs))
  if(a!==b)assert.deepEqual(JSON.parse(a),JSON.parse(b),what)
}
// Numbers that come out the same on every run, with the awkward ones among them.
export function dice(seed=1){
  const rnd=()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}
  const some=[0,-0,1,-1,.5,2,-3,1e-9,Math.PI,1e6]
  const n=()=>{const r=rnd();return r<.15?some[rnd()*some.length|0]:r<.6?(rnd()-.5)*2:r<.9?(rnd()-.5)*400:(rnd()-.5)*1e5}
  return {rnd,n,i:k=>rnd()*k|0,pick:l=>l[rnd()*l.length|0]}
}
const texts=[]
// The game's own scripts that have to do with three.js: [[name, text]].
export function files(){
  if(texts.length)return texts
  const walk=d=>{for(const f of readdirSync(new URL(d,import.meta.url),{withFileTypes:true})){
    if(f.isDirectory()){if(!/^(vendor|node_modules|kit|fixtures|three)$/.test(f.name))walk(d+f.name+'/')}
    else if(/\.m?js$/.test(f.name)&&!/^kit-/.test(f.name)){
      const s=readFileSync(new URL(d+f.name,import.meta.url),'utf8')
      if(/kit\/|vendor\/three|\bT\./.test(s))texts.push([(d+f.name).replace('../../',''),s])
    }
  }}
  for(const d of ['../../public/','../../dev/','../../tests/'])walk(d)
  return texts
}
// The methods of three.js's class that ours does not have, and where the game calls something of that name.
export function missing(theirs,ours){
  const names=c=>new Set([...Object.getOwnPropertyNames(c.prototype),...Object.getOwnPropertyNames(c).filter(k=>!/^(length|name|prototype)$/.test(k))])
  const has=names(ours);return [...names(theirs)].filter(k=>!has.has(k)&&!/^is[A-Z]/.test(k))
}
export function called(names){
  if(!names.length)return []
  const re=new RegExp(`(?<!\\bMath)(?:\\.|\\b(?=MathUtils))(${names.join('|')})\\(`,'g'),out=[]
  for(const [f,s] of files())for(const m of s.matchAll(re)){
    const from=s.lastIndexOf('\n',m.index)+1
    out.push(f+':'+s.slice(0,m.index).split('\n').length+' '+s.slice(Math.max(from,m.index-60),m.index+30).split('\n')[0])
  }
  return out
}
