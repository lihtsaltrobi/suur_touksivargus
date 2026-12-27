// B1985: every name the code uses is declared, imported or known where it runs, and every import exists (dev/names.mjs).
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,mkdtempSync,mkdirSync,writeFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {dirname,join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {check,files} from '../dev/names.mjs'

const root=fileURLToPath(new URL('..',import.meta.url)).replace(/[\\/]$/,'')
const lines=r=>r.found.map(q=>q.file+':'+q.line+'  '+q.text)
// One file with a piece of it changed, as somebody's slip would leave it.
const slip=async(file,was,now,only=[file])=>lines(await check(root,{only,read:f=>{
  const t=readFileSync(f,'utf8');if(f!==join(root,file))return t
  assert.ok(t.includes(was),file+' still has: '+was);return t.replace(was,now)
}}))

test('public, server, dev and tools use no undeclared name and import nothing that is not there',async()=>{
  const r=await check(root)
  assert.deepEqual(lines(r),[],'declare or import it; a real global that is new here goes into dev/names-known.mjs')
  assert.ok(r.files>1500&&r.files===files(root).length)
})
test('the police error of 24 December is found: policy used without its import',async()=>{
  const l=await slip('public/police-play.js',"import {policy} from './policy.js'\n",'')
  assert.equal(l.length,1);assert.match(l[0],/^public\/police-play\.js:\d+  policy is not declared/)
})
test('a renamed export is found at everyone who imports it',async()=>{
  const l=await slip('public/policy.js','export const policy=','export const policies=',['public/police-play.js'])
  assert.match(l.join('\n'),/public\/police-play\.js:\d+  '\.\/policy\.js' does not export policy/)
})

// Small files with one mistake each, and the same thing done right.
async function small(t,put){
  const dir=mkdtempSync(join(tmpdir(),'names-'));t.after(()=>rmSync(dir,{recursive:true}))
  for(const [f,text] of Object.entries({'package.json':'{"type":"module"}','server.mjs':'','public/a.js':'export const one=1,two=2\nexport default 3',...put})){mkdirSync(dirname(join(dir,f)),{recursive:true});writeFileSync(join(dir,f),text)}
  return lines(await check(dir))
}
const bad=[
  ['a file that cannot be parsed',{'public/b.js':'const a=1\nconst a=2'},/public\/b\.js:2  cannot be parsed/],
  ['a file that is not there',{'public/b.js':"import './c.js'"},/no such file '\.\/c\.js'/],
  ['a module of Node that lacks the name',{'server/b.mjs':"import {readFile,redFile} from 'node:fs'"},/'node:fs' does not export redFile/],
  ['R.name of a whole module',{'public/b.js':"import * as R from './a.js'\nR.one;R.three"},/b\.js:2  .*does not export three/],
  ['T passed on by another module',{'public/t.js':"import * as T from './a.js'\nexport {T}",'public/u.js':"export * from './t.js'",'public/b.js':"import {T} from './u.js'\nT.two;T.four()"},/does not export four/],
  ['await import, taken apart',{'public/b.js':"const {one,ten}=await import('./a.js')"},/does not export ten/],
  ['await import, asked at once',{'public/b.js':"(await import('./a.js')).nine"},/does not export nine/],
  ['import().then',{'public/b.js':"import('./a.js').then(m=>m.one+m.six)"},/does not export six/],
  ['an export passed on that is not there',{'public/b.js':"export {seven} from './a.js'"},/does not export seven/],
  ['a const given a new value',{'public/b.js':'const a=1\nexport const f=()=>{a++}'},/b\.js:2  a is a const/],
  ['a name of another block',{'public/b.js':'if(1){let a=1}\na'},/b\.js:2  a is not declared/],
  ['a name that window has, but nobody means',{'public/b.js':'export const f=()=>name+event.key'},/name is not declared[^]*event is not declared/],
  ['a name asked for with typeof, used elsewhere',{'public/b.js':"typeof chrome!=='undefined'&&chrome.id\nchrome.id"},/b\.js:2  chrome is not declared/],
  ['a page name on the server',{'server/b.mjs':'document.title'},/document is not declared/],
  ['a page name in what a worker imports',{'public/tile-worker.js':"import './b.js'",'public/b.js':'export const w=()=>document.title'},/document is not declared/],
  ['a variable of the script in evaluate()',{'dev/b.mjs':'const far=3,ev=(page,fn)=>page.evaluate(fn)\nexport const f=page=>ev(page,()=>document.title+far)'},/b\.mjs:2  far is used in the page/],
]
for(const [name,put,want] of bad)test('found: '+name,async t=>assert.match((await small(t,put)).join('\n'),want))
test('no false alarms',async t=>{
  assert.deepEqual(await small(t,{
    'public/b.js':`import three,{one as uno} from './a.js'
export function f(a,{b,c:[d=a,...e]}={},...g){try{h()}catch{return arguments.length}finally{x:for(const i of g){if(i)continue x}}function h(){return v+b+d+e+uno+three}var v=1}
export class K extends Map{#p=1;static s=K.t;get q(){return this.#p+new.target}static{var z=1;z}}
const o={name:1,event(){return o.name},[uno]:2},{name}=o;let n=0;n++;({n}=o);for(n of [1]);switch(n){case 1:let k=1;k}
export const w=()=>{window.mine=1;return mine+name+import.meta.url}
import('./a.js').then(({one,default:q})=>one+q)
export const old=typeof chrome!=='undefined'&&chrome.id;if(typeof opera!=='undefined'&&1)opera()
const go=function self2(){return self2};go;late();function late(){return after}const after=1`,
    'server/b.mjs':"#!/usr/bin/env node\nimport fs,{existsSync} from 'node:fs'\nimport {one} from '../public/a.js?v=1'\nexport const f=()=>fs.x+existsSync+one+process.pid",
    'public/tile-worker.js':"import './vendor/lib.js'",'public/vendor/lib.js':'export const picture=()=>document.title',
    'server/old/package.json':'{}','server/old/c.js':"const a=require('x');module.exports=a+__dirname",
    'dev/b.mjs':"const look=()=>document.title+innerWidth\nexport const f=async page=>{await page.evaluate(()=>{__seen=1});await page.evaluate(look);return page.evaluate(async a=>(await import('./a.js')).one+a+__seen,1)}",
  }),[])
})
