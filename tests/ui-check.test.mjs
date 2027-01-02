// B2050: docs/ui.md, as far as it can be measured without a browser (dev/ui-check.mjs). The old faults are in dev/ui-old.json.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {scan,sources,compare,oldFile,rules,faults,palette,owner,wide,calls,written} from '../dev/ui-check.mjs'
import {contrast,over,judge,rank} from '../dev/ui-rules.mjs'
import {views} from '../dev/ui-views.mjs'
import {look} from '../dev/ui-look.mjs'

const files=sources(),css=files['window.css'],known=palette(css.replace(/;/g,';\n'))
test('no window has more small letters, low buttons, colours, corners or blur of its own than on 28.12.2026',()=>{
  const text=readFileSync(oldFile,'utf8').replace(/\r\n/g,'\n'),old=JSON.parse(text),{worse,better}=compare(scan(files),old),say=l=>l.map(([w,k,a,b])=>`${w} ${k}: ${a}, allowed ${b}`).join('\n')
  assert.equal(worse.length,0,'Use the parts of public/window-ui.js and the colours of public/window.css (docs/ui.md); `node dev/ui-check.mjs` lists these:\n'+say(worse))
  assert.equal(better.length,0,'Good, fewer than before. Make the list shorter with `node dev/ui-check.mjs --write`:\n'+say(better))
  assert.equal(text,written(old),'dev/ui-old.json is written by the tool')
})
test('the shared parts themselves keep every rule',()=>{
  const bad=rules(css).flatMap(([s,b])=>faults(b,s,known).map(k=>s+' '+k));assert.deepEqual(bad,[])
  assert.ok(!Object.keys(JSON.parse(readFileSync(oldFile,'utf8'))).some(k=>/^\.win|window-ui/.test(k)))
  assert.doesNotMatch(css,/white-space:\s*nowrap|text-overflow/);assert.match(css,/prefers-reduced-motion:reduce/)
  assert.doesNotMatch(css,/@keyframes|infinite/)
})
test('words on the shared grounds can be read',()=>{
  const c=k=>css.match(new RegExp('--'+k+':(#[0-9a-f]{6})'))[1].match(/\w\w/g).map(x=>parseInt(x,16)),white=[255,255,255]
  for(const [a,b] of [[white,c('ink')],[c('gold'),c('ink')],[c('dim'),c('ink')],[c('ink'),c('gold')],[white,c('line')],[c('ink'),c('red')]])assert.ok(contrast(a,b)>=4.5,a+' on '+b+' '+contrast(a,b).toFixed(2))
  assert.ok(contrast(over([...white,.75],c('ink')),c('ink'))>=4.5)
})
test('the check sees what it should',()=>{
  const f=(sel,body)=>faults(body,sel,known)
  assert.deepEqual(f('#x button','height:30px;color:#123456;border-radius:12px;font-size:11px'),['low','colour','corner','small'])
  assert.deepEqual(f('#x p','height:30px;color:#17223380;border-radius:50%;font:800 12px DM'),[])
  assert.deepEqual(f('#x .close','width:38px'),['low']);assert.deepEqual(f('dialog::backdrop','backdrop-filter:blur(4px)'),['blur'])
  assert.equal(owner('#panel:has(#pank) .close'),'#pank');assert.equal(owner('body.joining #join a'),'#join')
  assert.deepEqual(calls("a(choice('A (b)',[['x','y']]),1)",'choice'),["'A (b)',[['x','y']]"])
  assert.deepEqual(wide("choice('Elektrostaatika',[['a','Ettevaatlikumalt'],['b','Sees']],1);windowFrame({title:'Seaded'})"),['Ettevaatlikumalt'])
  const {worse,better}=compare({a:{low:2}},{a:{low:1},b:{small:3}});assert.deepEqual([worse,better],[[['a','low',2,1]],[['b','small',0,3]]])
})
test('the picture tool: its judgement, and every window has its place from worst to best',()=>{
  const j=judge({texts:[{size:10,weight:400,color:[0,0,0],ground:[20,20,20],cut:true},{size:16,weight:400,color:[255,255,255],ground:[0,0,0]}],taps:[{w:30,h:50}],radii:1,colors:2,out:0,area:5},true)
  assert.deepEqual([j.small,j.dim,j.tight,j.cut],[1,1,1,1]);assert.equal(rank([{id:'a',desk:{...j,small:0}},{id:'b',desk:j}])[0].id,'b')
  const told=look.flatMap(l=>l[0]);assert.equal(new Set(told).size,told.length);assert.deepEqual(views.map(v=>v.id).filter(v=>!told.includes(v)),[])
})
