// B1737: what the doors and signs of the map's places cost (places.js) while driving through the Old Town: how often each
// tile's doors are made, the longest single frame of it, signs painted, sign pages sent, how long a tile waits for its
// first doors and how near they were then; and the frames' processor time with the doors' share of the slowest per cent.
//   node dev/door-work.mjs [--root .] [--speed 14] [--secs 30] [--from 300,250] [--slow 1] [--graphics high] [--nodraw]
//     [--parts] [--label name] [--json file]
// --slow 4: the page's processor slowed four times, as on a slower computer. --nodraw: the draw calls do nothing once the
// city stands, for a machine without a graphics card. --parts: every part by itself. The served modules get timers by
// text, so one tool measures any --root before and after; it has its own offline server, as frame-cpu.mjs.
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {writeFileSync} from 'node:fs'
import {parseArgs} from 'node:util'
import {fileURLToPath} from 'node:url'
import {launch} from './shots.mjs'
import {cityEpoch,dayMs} from '../public/clock.js'
const {values:o}=parseArgs({options:{root:{type:'string',default:fileURLToPath(new URL('..',import.meta.url))},nodraw:{type:'boolean'},speed:{type:'string',default:'14'},secs:{type:'string',default:'30'},from:{type:'string',default:'300,250'},slow:{type:'string',default:'1'},json:{type:'string'},label:{type:'string',default:''},parts:{type:'boolean'},graphics:{type:'string',default:'high'}}})
const at=cityEpoch+dayMs*(400+5/24)
const clock='data:text/javascript,'+encodeURIComponent(`import http from 'node:http';const real=Date.now,by=${Math.round(at)}-real();Date.now=()=>real()+by
const f=http.ServerResponse.prototype.writeHead;http.ServerResponse.prototype.writeHead=function(...a){this.setHeader('Cross-Origin-Opener-Policy','same-origin');this.setHeader('Cross-Origin-Embedder-Policy','require-corp');return f.apply(this,a)}`)
const server=spawn(process.execPath,['--import',clock,'server.mjs'],{cwd:o.root,env:{...process.env,PORT:'0',OFFLINE:'1',GRAFFITI_DB:':memory:',APARTMENT_DB:':memory:'}})
const url=(await once(server.stdout,'data'))[0].toString().split('\n')[0].trim().replace(/.*localhost/,'http://127.0.0.1');server.stdout.resume();server.stderr.resume()
const {browser}=await launch()
// name( -> timed; `into` marks everything called inside as door work.
const timed={'places.js':['frontageFor','entrances','makeDoors'],'sign-atlas.js':['spot'],'prims-art.js':['batch','dispose','sign']}
function boot(){
  localStorage.setItem('graphics',window.__graphics);localStorage.setItem('shaderChecks','off')
  const now=performance.now.bind(performance),P={};window.__parts=P;window.__builds=[];window.__door=0;window.__painted=[0,0];window.__calls=[]
  const add=(k,ms)=>{if(!window.__rec)return;const q=P[k]??=[0,0,0];q[0]+=ms;q[1]++;if(ms>q[2])q[2]=ms}
  window.__t=(k,f,self,a)=>{
    const door=k==='entrances'||k==='makeDoors',s=now();if(door)window.__door++
    const inner=window.__door>0
    try{return f.apply(self,a)}finally{const ms=now()-s;if(door)window.__door--;add((inner?'door ':'other ')+k,ms);if(door&&!window.__door){row.door+=ms;if(ms>.5&&window.__rec)window.__calls.push(ms)}else if(!inner&&k==='spot')row.spot+=ms}
  }
  const g=CanvasRenderingContext2D.prototype,gi=g.getImageData
  g.getImageData=function(...a){const s=now(),r=gi.apply(this,a);add((window.__door?'door ':'other ')+'read-back',now()-s);return r}
  const G=WebGL2RenderingContext.prototype
  for(const k of ['texSubImage2D','texImage2D']){const f=G[k];G[k]=function(...a){const s=now(),r=f.apply(this,a);if(a[4]===2048&&a[5]===1024||a[3]===2048&&a[4]===1024){const ms=now()-s;add('page upload',ms);row.page+=ms;window.__pageMip=1}return r}}
  for(const k of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced','drawRangeElements','clear','blitFramebuffer']){const f=G[k];G[k]=function(...a){if(!window.__nodraw)return f.apply(this,a)}}
  const gm=G.generateMipmap;G.generateMipmap=function(...a){const s=now(),r=gm.apply(this,a);if(window.__pageMip){window.__pageMip=0;const ms=now()-s;add('page mipmaps',ms);row.page+=ms}return r}
  const raf=window.requestAnimationFrame.bind(window);window.__f=[];let frame=0,row={t:0,cpu:0,door:0,page:0,spot:0}
  window.requestAnimationFrame=cb=>raf(t=>{const s=now();if(t!==frame){if(window.__rec&&frame)window.__f.push(row);frame=t;row={t,cpu:0,door:0,page:0,spot:0}}cb(t);row.cpu+=now()-s})
}
try{
  const page=await browser.newPage({viewport:{width:1280,height:720}})
  page.on('console',m=>/error|warn/.test(m.type())&&!/GL Driver|GPU stall|Failed to load resource|Info Log/.test(m.text())&&console.log(m.type(),m.text().slice(0,200)))
  page.on('pageerror',e=>console.log('page error',e.message.slice(0,200)))
  await page.addInitScript({content:'window.__graphics='+JSON.stringify(o.graphics)+';('+boot+')()'})
  for(const [file,names] of Object.entries(timed))await page.route('**/'+file,async route=>{
    const r=await route.fetch();let s=await r.text()
    for(const n of names)if(s.includes('export function '+n+'('))s=s.replace('export function '+n+'(','function '+n+'_(')+`\nexport function ${n}(...a){return __t('${n}',${n}_,this,a)}`
    s=s.replace(/\r\n/g,'\n');if(file==='sign-atlas.js')s=s.replace('spots.set(key,s)','spots.set(key,s);if(window.__rec)__painted[window.__door?0:1]++')
    if(file==='places.js'&&s.includes('doorStats')){s+='\nwindow.__doorStats=doorStats;window.__swaps=[]';s=s.replace('function swap({t,made,sources}){','function swap({t,made,sources}){if(window.__rec)__swaps.push([t.x/300+","+t.z/300,!made?"kept":t.doors?"remade "+made.plan.length+" was "+t.doors.length+", new "+made.plan.filter(d=>!t.doors.some(o=>sameDoor(d,o))).length:"first",Math.round(performance.now()-__rec)]);')}
    if(file==='places.js')s=s.replace("if(t.entryGroup)dispose(t.entryGroup)\n",`{const was=t.doorSources;if(window.__rec)__builds.push([t.x/300+','+t.z/300,t.places.length,!was?'first':close.length>was.length?'more near':close.length<was.length?'fewer near':close.some((o,i)=>o===t&&!was.includes(o.solids))?'own houses':'neighbour houses',Math.round(performance.now()-__rec),Math.round(performance.now()-t.built)])}\n$&`)
    await route.fulfill({response:r,body:s})
  })
  await page.goto(url+'/?test');await page.locator('#nickname').fill('Mõõdik');await page.locator('#join button[type=submit]').click()
  await page.waitForFunction(()=>window.test?.w.net.online,null,{timeout:120000})
  await page.evaluate(async from=>{
    window.__pos=from;const M=await import('/game.js')
    setInterval(()=>{const q=test.w.p;q.x=__pos[0];q.z=__pos[1];q.y=test.town.height(q.x,q.z);q.a=-Math.PI/2;M.G.vy=0;if(test.cutscene?.active)test.cutscene.stop()},16)
  },o.from.split(',').map(Number))
  await page.waitForFunction(()=>{
    if(test.loading.active)return false
    const [x,z]=__pos,i=Math.round(x/300),j=Math.round(z/300)
    for(let u=-1;u<=1;u++)for(let v=-1;v<=1;v++){const t=test.town.tiles.get((i+u)+','+(j+v));if(!t?.built||t.dirty)return false}
    const n=test.renderer.info.programs.length;if(n!==window.__n){window.__n=n;window.__since=performance.now()}
    return performance.now()-window.__since>2000
  },null,{timeout:240000,polling:200})
  await page.waitForTimeout(3000)
  const cdp=await page.context().newCDPSession(page)
  if(+o.slow>1)await cdp.send('Emulation.setCPUThrottlingRate',{rate:+o.slow})
  await page.waitForTimeout(1500)
  if(o.nodraw)await page.evaluate(()=>{window.__nodraw=true})
  await page.evaluate(()=>history.replaceState(null,'','/')) // no freeze check (?test only)
  const res=await page.evaluate(async([secs,speed])=>{
    let t=performance.now();const timer=setInterval(()=>{const n=performance.now();__pos[0]+=(n-t)/1000*speed;t=n},8)
    __f.length=0;__rec=performance.now();window.__late=[];const had=new Set();for(const [k,t] of test.town.tiles)if(t.doors)had.add(k)
    // How long a built tile waits for its first doors, and how near its nearest place is to the player when they come.
    const since=new Map(),look=()=>{if(!window.__rec)return;for(const [k,t] of test.town.tiles){if(had.has(k)||!t.built||!t.places?.length)continue;const d=Math.min(...t.places.map(q=>Math.hypot(q.x-__pos[0],q.z-__pos[1])));if(!since.has(k)&&Math.abs(t.x-__pos[0])<=280&&Math.abs(t.z-__pos[1])<=280)since.set(k,performance.now());if(t.doors){had.add(k);__late.push([k,Math.round(performance.now()-since.get(k)),Math.round(d)])}}requestAnimationFrame(look)};look()
    await new Promise(r=>setTimeout(r,secs*1000));const ms=performance.now()-__rec;__rec=0;clearInterval(timer)
    return {f:__f,parts:__parts,builds:__builds,calls:__calls,ms,late:__late,painted:__painted,end:__pos[0],stats:window.__doorStats,swaps:window.__swaps,tiles:[...test.town.tiles].map(([k,t])=>[k,t.places?.length||0,t.doors?.length||0])}
  },[+o.secs,+o.speed])
  await cdp.send('Emulation.setCPUThrottlingRate',{rate:1})
  const f=res.f.slice(1),pct=k=>{const s=f.map(r=>r[k]).sort((a,b)=>a-b),q=x=>+s[Math.floor((s.length-1)*x)].toFixed(1);return [q(.5),q(.95),q(.99),q(1)]}
  const gaps=f.slice(1).map((r,i)=>r.t-f[i].t).sort((a,b)=>a-b),gq=x=>+gaps[Math.floor((gaps.length-1)*x)].toFixed(1)
  const by={};for(const [k,,why] of res.builds){by[k]??={};by[k][why]=(by[k][why]||0)+1}
  const slowest=[...f].sort((a,b)=>b.cpu-a.cpu).slice(0,Math.ceil(f.length/100)),mean=k=>+(slowest.reduce((a,r)=>a+r[k],0)/slowest.length).toFixed(1)
  const out={label:o.label,speed:+o.speed,slow:+o.slow,frames:f.length,cpu:pct('cpu'),gap:[gq(.5),gq(.95),gq(.99),gq(1)],over50:f.filter(r=>r.cpu>50).length,door:Math.max(...f.map(r=>r.door)).toFixed(1),doorFrames:f.filter(r=>r.door>1).length,doorSum:+f.reduce((a,r)=>a+r.door,0).toFixed(0),pageMax:Math.max(...f.map(r=>r.page)).toFixed(1),slowest1pct:{cpu:mean('cpu'),door:mean('door'),page:mean('page'),spot:mean('spot')},builds:res.swaps?res.swaps.filter(q=>q[1]!=='kept').length:res.builds.length,signsPainted:res.painted,pagesSent:res.parts['page upload']?.[1]??0,firstDoors:res.late}
  console.log(JSON.stringify(out))
  if(o.parts){
    for(const [k,[ms,n,max]] of Object.entries(res.parts).sort((a,b)=>b[1][0]-a[1][0]))console.log('  '+k.padEnd(22),ms.toFixed(1).padStart(8)+' ms',String(n).padStart(6)+'×','longest',max.toFixed(2))
    console.log('  builds per tile',JSON.stringify(by));console.log('  tiles [places,doors]',JSON.stringify(res.tiles));console.log('  end x',res.end.toFixed(0),'longest door calls',res.calls.sort((a,b)=>b-a).slice(0,12).map(v=>v.toFixed(1)).join(' '))
    if(res.stats)console.log('  stats',JSON.stringify(res.stats),JSON.stringify(res.swaps))
  }
  if(o.json)writeFileSync(o.json,JSON.stringify({out,...res}))
}finally{await browser.close();server.kill()}
process.exit(0)
