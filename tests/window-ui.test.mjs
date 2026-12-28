// B2050: the shared parts of the windows (public/window-ui.js, docs/ui.md) on a page made of the little they ask of one.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

let active=null
class Node{
  constructor(tag){this.tagName=tag;this.kids=[];this.attrs={};this.dataset={};this.classes=new Set();this.on={};this.style={setProperty(){}};this.up=null;this.disabled=false}
  set className(v){this.classes=new Set(v.split(' ').filter(Boolean))}
  get classList(){return {add:c=>this.classes.add(c)}}
  append(...k){for(const n of k){if(n instanceof Node)n.up=this;this.kids.push(n)}}
  replaceChildren(...k){this.kids=[];this.append(...k)}
  setAttribute(k,v){this.attrs[k]=String(v)}
  getAttribute(k){return this.attrs[k]??null}
  addEventListener(t,f){(this.on[t]??=[]).push(f)}
  fire(t,e={}){for(let n=this;n;n=n.up)for(const f of n.on[t]||[])f({target:this,preventDefault(){this.stopped=true},stopPropagation(){},...e})}
  get isConnected(){return true}
  getClientRects(){return [1]}
  scrollIntoView(){}
  focus(){active=this;this.fire('focusin')}
  contains(n){for(;n;n=n.up)if(n===this)return true;return false}
  matches(q){return q.split(',').some(one=>{const m=one.trim().replace(/:not\(.*?\)|\[.*?\]/g,'').match(/^(\w*)((?:\.[\w-]+)*)$/);return !!m&&(!m[1]||m[1]===this.tagName)&&m[2].split('.').filter(Boolean).every(c=>this.classes.has(c))&&!(one.includes(':not(.still)')&&this.classes.has('still'))&&!(one.includes(':not([type=range]')&&this.type==='range')})}
  closest(q){for(let n=this;n;n=n.up)if(n.matches(q))return n;return null}
  *all(){for(const k of this.kids)if(k instanceof Node){yield k;yield* k.all()}}
  querySelectorAll(q){return [...this.all()].filter(n=>n.matches(q))}
  querySelector(q){return this.querySelectorAll(q)[0]||null}
  get textContent(){return this.kids.map(k=>k instanceof Node?k.textContent:k).join('')}
  set textContent(v){this.kids=[String(v)]}
  showModal(){this.open=true}
  close(){this.open=false;this.fire('close')}
}
globalThis.document={createElement:t=>new Node(t),createElementNS:(_,t)=>new Node(t),get activeElement(){return active},body:new Node('body')}
const {windowFrame,choice,toggle,slider,entry,fact,action,actions}=await import('../public/window-ui.js')
const key=(d,code)=>active.fire('keydown',{code})

test('a choice goes round both ways, says its word and tells what was picked',()=>{
  const got=[],c=choice('Kvaliteet',[['a','Automaatne'],['m','Madal'],['k','Kõrge']],'a',v=>got.push(v))
  c.control.turnBy(1);c.control.turnBy(-1);c.control.turnBy(-1);c.control.onclick()
  assert.deepEqual(got,['m','a','k','a']);assert.equal(c.control.textContent,'Automaatne');assert.equal(c.value,'a')
  c.set('m');assert.equal(c.control.textContent,'Madal');assert.equal(got.length,4,'set() is not a choice of the player')
  assert.equal(c.control.attrs['aria-valuetext'],'Madal')
})
test('a switch: a press turns it over, a side sets it, and the word says it',()=>{
  const got=[],t=toggle('Udu',false,v=>got.push(v));t.control.onclick();t.control.turnBy(1);t.control.turnBy(-1)
  assert.deepEqual(got,[true,false]);assert.equal(t.control.attrs['aria-checked'],'false');assert.match(t.control.textContent,/Väljas/)
})
test('a line that cannot be changed stays, says why and changes nothing',()=>{
  for(const c of [choice('Joonistaja',[['l','WebGL'],['g','WebGPU']],'l',assert.fail,{off:'Brauser ei anna.'}),toggle('Udu',true,assert.fail,{off:'Ei saa.'})]){
    c.control.turnBy(1);c.control.onclick();assert.ok(c.classes.has('off'));assert.match(c.textContent,/Brauser ei anna|Ei saa/);assert.equal(c.control.attrs['aria-disabled'],'true')
  }
})
test('a slider passes numbers',()=>{const got=[],s=slider('Heli',70,v=>got.push(v),{step:5});s.control.value='75';s.control.oninput();assert.deepEqual(got,[75]);assert.match(s.textContent,/75 %/)})
test('the frame: tabs with Q and E, lines round the ends, the help of the line in focus, Sulge',()=>{
  const seen=[],shut=[],d=windowFrame({title:'Seaded',tabs:[['a','Üks'],['b','Kaks']],onTab:t=>seen.push(t),onShut:()=>shut.push(1),
    draw:t=>t==='a'?[choice('Üks',[[1,'1'],[2,'2']],1,()=>{},{help:'Abi üks.'}),fact('Seis','3'),toggle('Kaks',false,()=>{},{help:'Abi kaks.'})]:[entry('Nupp','E',()=>{}),actions(action('Taasta',()=>{}))]})
  d.win.open();const first=active;assert.ok(d.open);assert.equal(first.textContent,'1');assert.match(d.textContent,/Abi üks\./)
  key(d,'ArrowDown');assert.match(active.textContent,/Väljas/);assert.match(d.textContent,/Abi kaks\./)
  key(d,'ArrowDown');assert.equal(active,first,'round the end, over the line that only tells')
  key(d,'ArrowRight');assert.equal(first.textContent,'2')
  key(d,'KeyE');assert.equal(d.win.at,'b');assert.equal(active.textContent,'E')
  key(d,'ArrowDown');assert.equal(active.textContent,'Taasta','to the button under the lines')
  key(d,'KeyE');key(d,'KeyQ');assert.deepEqual(seen,['b','a','b'])
  assert.equal(d.win.tab(1),true);assert.equal(d.win.at,'a')
  const x=[...d.all()].find(n=>n.attrs['aria-label']==='Sulge');assert.equal(x.up,d,'the controller finds it');x.onclick();assert.equal(d.open,false);assert.equal(shut.length,1)
})
test('the controller asks the window for lines, tabs and changes',()=>{
  const src=readFileSync(new URL('../public/gamepad.js',import.meta.url),'utf8')
  for(const s of ["a.turnBy(dir==='right'?1:-1)","d.win.row(dir==='down'?1:-1)","d?.win?.tab(by)"])assert.ok(src.includes(s),s)
})
test('a case ending stays with its word',async()=>{
  const {whole}=await import('../public/window-ui-rules.js'),j='\u2060-\u2060'
  assert.equal(whole('Ei anna WebGPU-d. WebGL-iga küll.'),`Ei anna WebGPU${j}d. WebGL${j}iga küll.`);assert.equal(whole('veojõu- ja 3-4, e-tõuksiga'),'veojõu- ja 3-4, e-tõuksiga');assert.equal(whole(undefined),undefined)
})
