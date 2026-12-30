// B1673: WebGPU or WebGL (renderer-rules.js): the mode asked for, and the renderer used from what the browser had.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {ownFirst,OWN_DEFAULT_READY,readOff,restOf,offAgain,tryAgain,WEBGPU_DEFAULT_READY,modes,fallback,storeKey,known,chosen,wantsWebGPU,decide,isWebGPU,fitVertex,opening,turnedDown,unfinished,readStart,withRenderer,platformOf,rendererFor,startsWebGPU} from '../public/renderer-rules.js'

const src=name=>readFileSync(new URL('../public/'+name,import.meta.url),'utf8').replaceAll('\r\n','\n') // a Windows checkout
const all={gpu:true,adapter:true,loaded:true,init:true,backend:true}

test('the modes, auto by default', () => {
  assert.deepEqual(modes,['auto','webgpu','webgl','own','own-gl']);assert.equal(fallback,'auto');assert.equal(storeKey,'renderer')
  assert.equal(known('webgpu'),'webgpu');assert.equal(known('WebGPU'),null);assert.equal(known(null),null)
})

test('the address wins over the kept choice, which wins over auto', () => {
  assert.equal(chosen('',null),'auto');assert.equal(chosen(undefined,undefined),'auto')
  assert.equal(chosen('?renderer=webgpu',null),'webgpu')
  assert.equal(chosen('?test&renderer=webgl','webgpu'),'webgl')
  assert.equal(chosen('?test','webgpu'),'webgpu')
  assert.equal(chosen('?renderer=auto','webgl'),'auto')
  // Something unknown is as if nothing was asked.
  assert.equal(chosen('?renderer=vulkan','webgl'),'webgl');assert.equal(chosen('?renderer=vulkan','metal'),'auto')
})

test('B1677: auto starts WebGPU in a Chromium on a computer; a phone, Firefox and Safari have it as a choice', () => {
  assert.equal(WEBGPU_DEFAULT_READY,true)
  const chrome='Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36'
  for(const a of [chrome,chrome+' Edg/143.0.0.0',chrome.replace('Windows NT 10.0; Win64; x64','Macintosh; Intel Mac OS X 10_15_7'),chrome.replace('Chrome','HeadlessChrome')])assert.equal(startsWebGPU(a),true,a)
  for(const a of ['','Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36','Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36',
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:145.0) Gecko/20100101 Firefox/145.0','Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Safari/605.1.15','Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/143.0 Mobile/15E148 Safari/604.1'])assert.equal(startsWebGPU(a),false,a)
  // The Xbox's rule comes first: its agent is a computer's Edge.
  const xbox=chrome.replace('x64','x64; Xbox; Xbox Series X')+' Edg/143.0.0.0';assert.equal(wantsWebGPU(opening({rule:rendererFor(platformOf('',xbox))}).mode,startsWebGPU(xbox)),false)
  const r=src('renderer.js');assert.match(r,/ready=startsWebGPU\(globalThis\.navigator\?\.userAgent\),facts=\{mode,ready\}/)
})
test('auto stays WebGL while WebGPU is not ready, explicit webgpu tries it anyway', () => {
  assert.equal(wantsWebGPU('auto',false),false);assert.equal(wantsWebGPU('auto',true),true)
  assert.equal(wantsWebGPU('webgpu',false),true);assert.equal(wantsWebGPU('webgl',true),false)
  assert.equal(wantsWebGPU('auto'),WEBGPU_DEFAULT_READY)
  assert.deepEqual(decide({mode:'auto',ready:false,...all}),{use:'webgl',why:null})
  assert.deepEqual(decide({mode:'auto',ready:true,...all}),{use:'webgpu',why:null})
  assert.deepEqual(decide({mode:'webgpu',ready:false,...all}),{use:'webgpu',why:null})
  assert.deepEqual(decide({mode:'webgl',ready:true,...all}),{use:'webgl',why:null})
  assert.deepEqual(decide({ready:false}),{use:'webgl',why:null});assert.equal(decide().use,'webgl')
})

test('any missing step falls back to WebGL, and says which', () => {
  for(const mode of ['webgpu','auto']){
    const at=facts=>decide({mode,ready:true,...all,...facts})
    assert.deepEqual(at({gpu:false}),{use:'webgl',why:'no navigator.gpu'})
    assert.deepEqual(at({adapter:false}),{use:'webgl',why:'no WebGPU adapter'})
    assert.deepEqual(at({loaded:false}),{use:'webgl',why:'the WebGPU module did not load'})
    assert.deepEqual(at({init:false}),{use:'webgl',why:'WebGPURenderer init() failed'})
    assert.deepEqual(at({backend:false}),{use:'webgl',why:'WebGPURenderer fell back to its WebGL2 backend'})
    // The first missing step is the reason.
    assert.equal(at({gpu:false,init:false}).why,'no navigator.gpu')
  }
})

test('isWebGPU', () => {
  assert.equal(isWebGPU({isWebGPURenderer:true}),true);assert.equal(isWebGPU({isWebGLRenderer:true}),false);assert.equal(isWebGPU(null),false)
})

test('vertex arrays WebGPU cannot read are widened to floats, read as the GPU would', () => {
  const f=new Float32Array([1,2,3]),q=new Uint8Array(8)
  assert.equal(fitVertex(f,3).array,f);assert.equal(fitVertex(q,4,true).array,q);assert.equal(fitVertex(q,4,true).normalized,true)
  const n=fitVertex(new Int8Array([0,127,-128]),3,true)
  assert.ok(n.array instanceof Float32Array);assert.equal(n.normalized,false);assert.deepEqual([...n.array],[0,1,-1])
  const c=fitVertex(new Uint8Array([0,255,51]),3,true);assert.deepEqual([...c.array].map(v=>+v.toFixed(3)),[0,1,.2])
  assert.deepEqual([...fitVertex(new Uint16Array([7]),1).array],[7])
  assert.deepEqual([...fitVertex(new Int16Array([-32767,32767]),1,true).array],[-1,1])
})

test('wired: WebGPU is loaded only on demand, and WebGL stays as it was', () => {
  const main=src('main.js'),r=src('renderer.js')
  assert.doesNotMatch(main,/three\.webgpu/);assert.doesNotMatch(r,/^import .*three\.webgpu/m)
  assert.match(r,/await import\('\.\/vendor\/three\.webgpu\.min\.js'\)/)
  assert.match(r,/if\(!wantsWebGPU\(mode,ready\)\)return done\(\)/)
  assert.ok(r.indexOf('wantsWebGPU(mode,ready)')<r.indexOf("import('./vendor/three.webgpu"),'decided before the module is asked for')
  assert.match(r,/await guard\.within\(renderer\.init\(\)\)/)
  assert.match(main,/if\(!renderer\)try\{renderer=new \(await webgl\(\)\)\.WebGLRenderer\(\{canvas,\.\.\.canvasOptions\(/) // B1707
  assert.match(src('vendor/three.webgpu.min.js'),/from"\.\/three\.core\.min\.js"/)
  // The guards: one helper, in every module that touches WebGL directly.
  for(const f of ['bloom.js','unseen.js','material-release.js','pace.js','skylight.js'])assert.match(src(f),/isWebGPU\(renderer\)/,f)
})

// ---- B2007: WebGPU as a choice, and the way back.
test('B2007: on an Xbox only the address starts WebGPU, not the kept choice nor the default', () => {
  const rule=rendererFor(platformOf('','Mozilla/5.0 (Windows NT 10.0; Win64; x64; Xbox; Xbox Series X) Edg/150'))
  assert.equal(rule,'webgl');assert.equal(rendererFor(platformOf('?few','')),'webgl');assert.equal(rendererFor(platformOf('','Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/150')),null)
  assert.equal(chosen('','webgpu',{rule}),'webgl');assert.equal(chosen('?few','auto',{rule}),'webgl');assert.equal(chosen('?renderer=auto','webgpu',{rule}),'webgl')
  assert.equal(chosen('?renderer=webgpu',null,{rule}),'webgpu');assert.equal(chosen('?renderer=webgl','webgpu',{rule}),'webgl')
  assert.equal(opening({stored:'webgpu',rule}).mode,'webgl')
  // The existing detection, asked before the adapter and before the setting.
  const r=src('renderer.js');assert.match(r,/rendererFor\(platformOf\(search,globalThis\.navigator\?\.userAgent\)\)/);assert.match(r,/navigator\?\.gpu&&rule!=='webgl'\)document\.addEventListener/)
  // A platform whose rule is WebGPU: its default only.
  const gpu={rule:'webgpu'};assert.equal(chosen('',null,gpu),'webgpu');assert.equal(chosen('','auto',gpu),'webgpu');assert.equal(chosen('','webgl',gpu),'webgl');assert.equal(chosen('?renderer=webgl',null,gpu),'webgl')
})
test('B2007: a tab that lost the card stays on WebGL through its reloads, whatever the address says', () => {
  for(const search of ['','?renderer=webgpu','?renderer=auto'])for(const back of ['new','told'])assert.equal(opening({search,stored:'webgpu',back}).mode,'webgl')
  assert.equal(opening({back:'new'}).notice,'lost');assert.equal(opening({back:'told'}).notice,null)
})
test('B2007: a start that never ended puts the choice back; leaving early once does not', () => {
  assert.equal(readStart(null),null);assert.equal(readStart('x'),null);assert.equal(readStart('3'),null)
  assert.deepEqual(readStart('{"left":-2,"away":1}'),{left:0,away:false})
  assert.equal(unfinished(null),false);assert.equal(unfinished({left:0,away:false}),true)
  assert.equal(unfinished({left:1,away:true}),false);assert.equal(unfinished({left:2,away:true}),true)
  assert.deepEqual(opening({stored:'webgpu',start:{left:0,away:false}}),{mode:'webgl',keep:'webgl',notice:'start'})
  assert.deepEqual(opening({stored:'webgpu',start:{left:1,away:true}}),{mode:'webgpu',keep:null,notice:null})
  // A developer's address still tries, and the kept choice is ordinary all the same.
  assert.deepEqual(opening({search:'?renderer=webgpu',stored:'webgpu',start:{left:0,away:false}}),{mode:'webgpu',keep:'webgl',notice:null})
})
test('B2007: a start that failed: what is kept and what is said', () => {
  const why=facts=>decide({mode:'webgpu',...all,...facts}).why
  assert.deepEqual(turnedDown(null,'webgpu','webgpu'),{keep:null,notice:null})
  assert.deepEqual(turnedDown(why({gpu:false}),'webgpu','webgpu'),{keep:'auto',notice:'none'})
  assert.deepEqual(turnedDown(why({adapter:false}),'webgpu',null),{keep:null,notice:'none'})
  assert.deepEqual(turnedDown(why({loaded:false}),'webgpu','webgpu'),{keep:null,notice:'start'},'the network: the choice stays')
  for(const f of [{init:false},{backend:false}])assert.deepEqual(turnedDown(why(f),'webgpu','webgpu'),{keep:'webgl',notice:'start'})
  assert.equal(turnedDown(why({gpu:false}),'auto','auto').notice,null)
})
test('B2007: the address without its renderer, the rest to the letter', () => {
  assert.equal(withRenderer('?test'),'?test');assert.equal(withRenderer('?renderer=webgpu'),'');assert.equal(withRenderer(''),'')
  assert.equal(withRenderer('?test&renderer=webgpu&at=1,2'),'?test&at=1,2');assert.equal(withRenderer('?rendererX=1&renderer','webgl'),'?rendererX=1&renderer=webgl')
})
test('B2007: no reload loop: a card that is lost every time starts WebGPU once, with every address, choice and storage', () => {
  let runs=0
  for(const search of ['','?renderer=webgpu','?test&renderer=webgpu','?renderer=auto'])for(const stored of [null,'auto','webgpu'])
  for(const local of [true,false])for(const session of [true,false])for(const ready of [true,false])for(const rule of [null,'webgl','webgpu']){
    // One tab; every load that starts WebGPU loses the device, every WebGL one loses its context too (main.js reloads then).
    const page={search,stored:local?stored:null,back:null};let starts=0
    for(let load=0;load<12;load++){
      const o=opening({search:page.search,stored:page.stored,back:page.back,rule})
      if(page.back)page.back='told'
      if(!wantsWebGPU(o.mode,ready))continue
      starts++
      if(local)page.stored='webgl'
      if(session)page.back='new';else page.search=withRenderer(page.search,'webgl')
    }
    assert.ok(starts<=1,JSON.stringify({search,stored,local,session,ready,rule,starts}));runs+=starts
    // The next visit of the same browser, without the address asking: not again.
    if(local&&starts)assert.equal(wantsWebGPU(opening({stored:page.stored,rule}).mode,ready),false)
  }
  assert.ok(runs>0)
  const g=src('renderer-guard.js')
  assert.equal(g.match(/location\.reload\(\)/g).length,1);assert.match(g,/if\(over\)return\n  over=true/)
  assert.ok(g.indexOf("sessionStorage.setItem(backKey,back)")<g.indexOf('location.reload()'))
})
test('B2007: a WebGL player loads neither the guard nor the setting at the start', () => {
  const r=src('renderer.js')
  assert.doesNotMatch(r,/^import .*renderer-(guard|row)/m);assert.doesNotMatch(src('main.js'),/renderer-(guard|row)/)
  assert.ok(r.indexOf('if(!wantsWebGPU(mode,ready))return done()')<r.indexOf("import('./renderer-guard.js')"))
})
test('B1674: a black picture is told apart from a dark one, and what the card said is one short line',async()=>{
  const {blackPicture,faultLine,opening,notices}=await import('../public/renderer-rules.js')
  const px=new Uint8ClampedArray(16*16*4);for(let i=3;i<px.length;i+=4)px[i]=255
  assert.equal(blackPicture(px),true);px[4*40+2]=9;assert.equal(blackPicture(px),false);assert.equal(blackPicture([]),false)
  assert.equal(opening({stored:'webgl',back:'black'}).notice,'black');assert.match(notices.black,/must/)
  assert.equal(faultLine(null),'')
  const line=faultLine({why:'pilt jäi mustaks',vendor:'arm',architecture:'valhall',asked:80,failed:80,waiting:0,said:['internal\n  error','x'.repeat(900)]})
  assert.match(line,/Kaart: arm valhall\. Programme 80, ebaõnnestus 80, ootel 0\. internal error \| x+$/);assert.ok(line.length<500)
})

test('B1674: the game\'s own way back to WebGL is not for ever, the player\'s choice is', () => {
  const day=864e5,t=1e12,one=offAgain(null,t)
  assert.deepEqual(one,{at:t,n:1});assert.deepEqual(readOff(JSON.stringify(one)),one)
  for(const bad of [null,'','x','{}','{"at":1}','{"at":1,"n":0}'])assert.equal(readOff(bad),null)
  assert.equal(opening({stored:'webgl',off:one,now:t+day-1}).mode,'webgl');assert.equal(opening({stored:'webgl',off:one,now:t+day}).mode,'auto')
  assert.equal(opening({stored:'webgl',off:null,now:t+99*day}).mode,'webgl','chosen by the player')
  const two=offAgain(one,t+day);assert.equal(two.n,2)
  assert.equal(tryAgain('webgl',two,two.at+day),false);assert.equal(tryAgain('webgl',two,two.at+3*day),true)
  assert.equal(restOf(3),10*day);assert.equal(restOf(9),30*day)
  assert.equal(offAgain(two,two.at+61*day).n,1);assert.equal(tryAgain('webgl',one,t-5),true)
  assert.equal(opening({stored:'webgl',off:one,now:t+9*day,rule:'webgl'}).mode,'webgl','an Xbox never')
  assert.equal(opening({stored:'webgl',off:one,now:t+9*day,back:'new'}).mode,'webgl','not in the tab that lost it')
  assert.equal(opening({stored:'webgl',off:one,now:t+9*day,start:{left:0,away:false}}).keep,'webgl')
})

test("B2299: our own renderer first where WebGPU starts, and three.js's after a fault of ours", () => {
  const day=864e5,t=1e12,first=o=>ownFirst({now:t,on:true,...o})
  assert.equal(first({mode:'auto',ready:true}),true);assert.equal(first({mode:'auto',ready:false}),false,'a phone that has not chosen')
  assert.equal(first({mode:'webgpu'}),true,"the player's choice of WebGPU");assert.equal(first({mode:'webgl',ready:true}),false)
  for(const n of ['webgpu','webgl'])assert.equal(first({mode:n,search:'?renderer='+n,ready:true}),false,'the address gets what it names')
  const off=offAgain(null,t);assert.equal(first({mode:'auto',ready:true,off}),false);assert.equal(first({mode:'auto',ready:true,off,now:t+day}),true)
  const twice=offAgain(off,t+day);assert.equal(first({mode:'auto',ready:true,off:twice,now:t+3*day}),false);assert.equal(first({mode:'auto',ready:true,off:twice,now:t+4*day}),true)
  assert.equal(ownFirst({mode:'auto',ready:true,on:false}),false)
  // A start of ours that never ended is told from three.js's.
  assert.equal(readStart('{"left":0,"away":false,"own":true}').own,true);assert.equal(readStart('{"left":0,"away":false}').own,undefined)
  const r=src('renderer.js'),g=src('renderer-guard.js')
  assert.match(r,/start\?\.own&&unfinished\(start\)/);assert.match(g,/if\(ours\)\{\s+try\{localStorage\.setItem\(ownOffKey/)
})
