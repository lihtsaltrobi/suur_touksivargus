// B1732: what the first draw of new geometry costs while moving, on the real graphics card: drives a street past tile
// borders and says, for all frames and for the slow ones, how long the uploads to the graphics card took (buffers,
// textures, mipmaps), how many and how big they were, the setting up of vertex arrays, programs, bounds worked out while
// drawing, and the shadow maps, and which new geometries the slowest frames drew.
//   node dev/first-draw.mjs [--root .] [--secs 45] [--speed 14] [--from 1150,250] [--slow 12] [--worst 8] [--json file]
//     [--rounds 0]   instead of driving: that many rounds of six places, the renderer's geometries and textures after each
// Its own offline server from --root, as in frame-cpu.mjs, so one tool measures before and after; take them alternately.
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {writeFileSync} from 'node:fs'
import {parseArgs} from 'node:util'
import {fileURLToPath} from 'node:url'
import {launch} from './shots.mjs'
import {cityEpoch,dayMs} from '../public/clock.js'

const {values:o}=parseArgs({options:{root:{type:'string',default:fileURLToPath(new URL('..',import.meta.url))},secs:{type:'string',default:'45'},speed:{type:'string',default:'14'},
  from:{type:'string',default:'1150,250'},slow:{type:'string',default:'12'},worst:{type:'string',default:'8'},rounds:{type:'string',default:'0'},json:{type:'string'}}})
const at=cityEpoch+dayMs*(400+(17-12)/24),// The headers isolate the page from other origins: its clock then runs in steps of 5 µs, not 100.
  clock='data:text/javascript,'+encodeURIComponent(`import http from 'node:http';const real=Date.now,by=${Math.round(at)}-real();Date.now=()=>real()+by
const f=http.ServerResponse.prototype.writeHead;http.ServerResponse.prototype.writeHead=function(...a){this.setHeader('Cross-Origin-Opener-Policy','same-origin');this.setHeader('Cross-Origin-Embedder-Policy','require-corp');return f.apply(this,a)}`)
const server=spawn(process.execPath,['--import',clock,'server.mjs'],{cwd:o.root,env:{...process.env,PORT:'0',OFFLINE:'1',GRAFFITI_DB:':memory:',APARTMENT_DB:':memory:'}})
const url=(await once(server.stdout,'data'))[0].toString().split('\n')[0].trim().replace(/.*localhost/,'http://127.0.0.1');server.stdout.resume();server.stderr.resume()
const {browser}=await launch()

// In the page: every upload, vertex array call and program question is timed and counted; one row a frame.
function watch(){
  Error.stackTraceLimit=40
  localStorage.setItem('graphics','high');localStorage.setItem('shaderChecks','off') // no reading of the shader logs, as for a player
  const P=WebGL2RenderingContext.prototype,c=window.__c={},now=performance.now.bind(performance)
  const zero=()=>{for(const k of ['buf','bufN','bufB','sub','subN','tex','texN','texB','mip','mipN','vao','vaoN','prog','progN','sync','syncN','bound','boundN','firstN','firstMs','shadow','render','shadowBuf','idle'])c[k]=0;c.news=[];c.why=[]}
  zero();window.__zero=zero
  const wrap=(proto,name,key,bytes)=>{
    const f=proto[name];if(!f)return
    proto[name]=function(...a){const s=now(),r=f.apply(this,a),ms=now()-s;c[key]+=ms;c[key+'N']++;
      if(key==='tex'&&(bytes?.(a)||0)>65536)c.why.push('texture '+(typeof a[3]==='number'&&a.length>8?a[4]+'×'+a[5]:a.at(-1).width+'×'+a.at(-1).height)+(a.at(-1).byteLength?' data':' picture')+' '+ms.toFixed(1)+' ms')
      if((key==='prog'||key==='sync')&&ms>3)c.why.push(name+' '+ms.toFixed(0)+' ms ('+(window.test?.renderer?.info.programs.find(q=>q.program===a[0])?.cacheKey.split(',').at(-1).slice(0,50).replace(/\s+/g,' ')??'?')+') by '+Error().stack.split('\n').slice(2).map(l=>l.match(/([^/ (]+)\/([^/?]+)[?:].*?(\d+):\d+\)?$/)).filter(m=>m&&!/three/.test(m[2])).slice(0,4).map(m=>m[2]+':'+m[3]).join('<'))
      if(bytes)c[key+'B']+=bytes(a)||0;return r}
  }
  wrap(P,'bufferData','buf',a=>typeof a[1]==='number'?a[1]:a[1]?.byteLength);wrap(P,'bufferSubData','sub')
  const pixels=a=>a.at(-1)?.byteLength?Math.min(a.at(-1).byteLength,a.length>8?a[4]*a[5]*4:Infinity):a.at(-1)?.width*a.at(-1)?.height*4
  wrap(P,'texImage2D','tex',a=>a.at(-1)?.byteLength??pixels(a));wrap(P,'texSubImage2D','tex',pixels)
  wrap(P,'texStorage2D','tex');wrap(P,'texSubImage3D','tex');wrap(P,'texImage3D','tex');wrap(P,'generateMipmap','mip')
  for(const k of ['createVertexArray','vertexAttribPointer','vertexAttribIPointer','enableVertexAttribArray','vertexAttribDivisor'])wrap(P,k,'vao')
  for(const k of ['readPixels','getParameter','getExtension','getError','finish','flush','clientWaitSync','fenceSync','getBufferSubData','checkFramebufferStatus'])wrap(P,k,'sync')
  for(const k of ['createProgram','createShader','shaderSource','attachShader','bindAttribLocation','deleteProgram','getShaderParameter','compileShader','linkProgram','getProgramParameter','getUniformLocation','getActiveUniform','getActiveAttrib','getAttribLocation','getProgramInfoLog','getShaderInfoLog'])wrap(P,k,'prog')
  const raf=window.requestAnimationFrame.bind(window);window.__f=[]
  let frame=0,row=null
  window.requestAnimationFrame=cb=>raf(t=>{
    const s=now();if(t!==frame){if(row&&window.__rec)window.__f.push(row);frame=t;row={t,cpu:0,view:window.__view,...c};zero()}
    cb(t);row.cpu+=now()-s
    for(const k in c)if(k!=='news'&&k!=='why')row[k]+=c[k];else row[k]=row[k].concat(c[k])
    zero()
  })
}
const later=async()=>{
  // Once the game is there: the bounds, the first draw of each geometry and the shadow maps.
  const T=await import('/vendor/three.module.min.js'),r=test.renderer,c=window.__c,now=performance.now.bind(performance)
  for(const [C,n] of [[T.BufferGeometry,'computeBoundingSphere'],[T.BufferGeometry,'computeBoundingBox'],[T.InstancedMesh,'computeBoundingSphere']]){
    const f=C.prototype[n];C.prototype[n]=function(){if(!window.__draw)return f.call(this);const s=now();f.call(this);c.bound+=now()-s;c.boundN++}
  }
  // The geometries on the graphics card by what they are, for --rounds: the baked models by their kind.
  const {camera,G,p}=await import('/game.js'),live=window.__live=new Map(),{models}=await import('/art.js'),made={get:g=>{for(const [k,v] of models)if(v===g)return 'model '+k.replace(/[{\d].*/,'')}}
  const seen=new WeakSet(),size=o=>{let b=o.geometry.index?.array.byteLength||0;for(const a of Object.values(o.geometry.attributes))b+=a.array?.byteLength||0;return b+(o.instanceMatrix?.array.byteLength||0)+(o.instanceColor?.array.byteLength||0)}
  const one=r.renderBufferDirect;r.renderBufferDirect=function(cam,scene,g,m,o,group){
    if(seen.has(g))return one.call(this,cam,scene,g,m,o,group)
    seen.add(g);if(!live.has(g)){const what=(made.get(g)??o.name??'')||(o.parent?.name?'in '+o.parent.name:'')||(o.isInstancedMesh?'instanced ':'')+o.type+' '+(Array.isArray(o.material)?o.material.length+' materials':o.material.type.replace(/Mesh|Material/g,''))+' '+Object.keys(g.attributes).join('+')+(Object.keys(o.userData).length?' {'+Object.keys(o.userData)+'}':'')+(o.parent?.parent?.type==='Scene'||o.parent?.parent?.parent?.type==='Scene'?'':' deep');live.set(g,what);g.addEventListener('dispose',()=>{live.delete(g);seen.delete(g)})}
    const s=now();one.call(this,cam,scene,g,m,o,group);c.firstMs+=now()-s;c.firstN++
    let tile='';for(const [k,t] of test.town.tiles)for(let q=o;q;q=q.parent)if(q===t.g||q===t.dynamic)tile=k+(t.g.userData.building?' being built':' '+Math.round(now()-t.built)+' ms old')
    c.news.push([o.name||o.parent?.name||(o.isInstancedMesh?'instanced':o.type)+' '+(Array.isArray(m)?'':m.name||m.type.replace('Mesh','').replace('Material','')),size(o),tile])
  }
  const sm=r.shadowMap,sh=sm.render;sm.render=function(...a){const s=now(),b=c.buf;try{return sh.apply(this,a)}finally{c.shadow+=now()-s;c.shadowBuf+=c.buf-b}}
  const re=r.render;let deep=0;r.render=function(...a){const s=now();window.__draw=true;deep++;try{return re.apply(this,a)}finally{if(!--deep){window.__draw=false;c.render+=now()-s}}}
  // The check for moved frozen objects (?test only, freeze.js) walks the whole scene every three seconds: not a player's frame.
  let known=new Set(r.info.programs.map(p=>p.cacheKey));window.__near=[];window.__came=new Map();let frames=0
  const raf=()=>{
    // How near the edge of the nearest tile that is not there yet is to the player: a tile must not come later than before.
    let near=Infinity;const [x,z]=__pos,i=Math.round(x/300),j=Math.round(z/300)
    for(let u=-1;u<=1;u++)for(let v=-1;v<=1;v++)if(!test.town.tiles.get((i+u)+','+(j+v))?.built)near=Math.min(near,Math.hypot(Math.max(0,Math.abs(x-(i+u)*300)-150),Math.max(0,Math.abs(z-(j+v)*300)-150)))
    if(window.__rec)__near.push(near)
    if(window.__rec)for(const [k,t] of test.town.tiles)if(t.built>window.__rec&&!__came.has(k+' '+t.built))__came.set(k+' '+t.built,[(t.built-__rec)/1000,(t.built-t.requested)/1000,t.buildMs,Math.hypot(Math.max(0,Math.abs(x-t.x)-150),Math.max(0,Math.abs(z-t.z)-150)),frames])
    frames++
    const e=camera.matrixWorld.elements;window.__view=[Math.round(Math.atan2(-e[8],-e[10])*180/Math.PI),G.quality,Math.round(camera.position.distanceTo(G.p??p))]
    for(const p of r.info.programs)if(!known.has(p.cacheKey)){
    // Said by what differs from the most alike program there was.
    // First among those of the same shader patches, if there are any.
    const own=p.cacheKey.split(','),all=[...known].map(k=>k.split(',')).filter(k=>k.length===own.length),same=all.filter(k=>k.at(-1)===own.at(-1)),alike=(same.length?same:all).map(k=>own.flatMap((v,i)=>v===k[i]?[]:[i+':'+k[i].slice(-40)+'→'+v.slice(-40)])).sort((a,b)=>a.length-b.length)[0]
    c.why.push('new program '+p.name+' …'+own.at(-1).slice(0,50).replace(/\s+/g,' ')+' ('+(alike?.slice(0,5).join(' ')??'nothing alike')+')');known.add(p.cacheKey)
  }
    requestAnimationFrame(raf)}
  raf()
  history.replaceState(null,'','/')
}
const sum=(rows,k)=>rows.reduce((a,r)=>a+r[k],0)
try{
  const page=await browser.newPage({viewport:{width:1280,height:720}})
  page.on('console',m=>/error|warn/.test(m.type())&&!/GL Driver|GPU stall|Failed to load resource|Info Log/.test(m.text())&&console.log(m.type(),m.text().slice(0,200)))
  page.on('console',m=>/B1686/.test(m.text())&&console.log(m.text()))
  page.on('pageerror',e=>console.log('page error',e.message.slice(0,200)))
  await page.addInitScript(watch)
  await page.goto(url+'/?test');await page.locator('#nickname').fill('Mõõdik');await page.locator('#join button[type=submit]').click()
  await page.waitForFunction(()=>window.test?.w.net.online,null,{timeout:120000})
  // The tiles round the place are built with all their map data in, the loading screen is gone and no program was made for two seconds.
  const settle=async()=>{
    await page.waitForFunction(()=>{
      if(test.loading.active)return false
      const [x,z]=__pos,i=Math.round(x/300),j=Math.round(z/300)
      for(let u=-1;u<=1;u++)for(let v=-1;v<=1;v++){const t=test.town.tiles.get((i+u)+','+(j+v));if(!t?.built||t.dirty||!t.layers.every(l=>t.arrived.has(l)))return false}
      const n=test.renderer.info.programs.length;if(n!==window.__n){window.__n=n;window.__since=performance.now()}
      return performance.now()-window.__since>2000
    },null,{timeout:240000,polling:200})
  }
  // The player looks where it drives, and no story scene (cutscene.js) takes the camera.
  await page.evaluate(async from=>{
    window.__pos=from;const M=await import('/game.js')
    setInterval(()=>{const q=test.w.p;q.x=__pos[0];q.z=__pos[1];q.y=test.town.height(q.x,q.z);q.a=-Math.PI/2;M.G.vy=0;if(test.cutscene?.active)test.cutscene.stop()},16)
  },o.from.split(',').map(Number))
  await settle();await page.evaluate(later);await page.waitForTimeout(3000)
  if(+o.rounds){
    const places=[[1150,250],[0,0],[-1500,600],[2400,-300],[600,1500],[-600,-900]]
    let last=null
    for(let k=0;k<=+o.rounds;k++){
      for(const p of places){await page.evaluate(p=>{__pos=p},p);await settle()}
      const now=await page.evaluate(async()=>{const by={};for(const v of __live.values())by[v]=(by[v]||0)+1;return {...test.renderer.info.memory,programs:test.renderer.info.programs.length,models:(await import('/art.js')).models.size,by}}),{by}=now
      delete now.by;console.log('round',k,JSON.stringify(now),last?Object.entries(by).map(([n,v])=>[n,v-(last[n]||0)]).filter(([,d])=>d).sort((a,b)=>b[1]-a[1]).slice(0,14).map(([n,d])=>`${n} ${d>0?'+':''}${d}`).join(', '):'');last=by
    }
  }else{
    const rows=await page.evaluate(async([secs,speed])=>{
      let t=performance.now();const timer=setInterval(()=>{const n=performance.now();__pos[0]+=(n-t)/1000*speed;t=n},8)
      __rec=performance.now();await new Promise(r=>setTimeout(r,secs*1000));__rec=false;clearInterval(timer)
      return __f
    },[+o.secs,+o.speed])
    for(let i=0;i+1<rows.length;i++)rows[i].gap=rows[i+1].t-rows[i].t
    rows.pop()
    const pick=k=>{const s=rows.map(r=>r[k]).sort((a,b)=>a-b),q=x=>s[Math.floor((s.length-1)*x)].toFixed(1);return `p50 ${q(.5)} p95 ${q(.95)} p99 ${q(.99)} p99.9 ${q(.999)} max ${q(1)}`}
    console.log('the drive ended at '+new Date().toISOString())
    console.log(`== ${rows.length} frames in ${o.secs} s at ${o.speed} m/s; cpu ${pick('cpu')}; between frames ${pick('gap')}; over ${o.slow} ms cpu: ${rows.filter(r=>r.cpu>+o.slow).length}; gap over 25 ms: ${rows.filter(r=>r.gap>25).length}, over 40: ${rows.filter(r=>r.gap>40).length}`)
    const near=(await page.evaluate(()=>__near.map(v=>Math.min(v,1e4)))),glError=await page.evaluate(()=>test.renderer.getContext().getError())
    console.log(`tiles: the nearest one not there yet came as near as ${Math.min(...near).toFixed(0)} m, one was missing within 150 m in ${(near.filter(v=>v<150).length/near.length*100).toFixed(1)} % of the frames; first draws rehearsed: ${JSON.stringify(await page.evaluate(()=>test.first?.stats??null))}; GL error ${glError}; memory ${JSON.stringify(await page.evaluate(()=>test.renderer.info.memory))}`)
    console.log('tiles that came: '+(await page.evaluate(()=>[...__came].map(([k,[at,s,ms,m]])=>`${k.split(' ')[0]} at ${at.toFixed(1)} s, ${s.toFixed(1)} s after it was asked for, ${ms?.toFixed(0)} ms of work, ${m.toFixed(0)} m away`))).join('; '))
    const line=(name,list)=>{const n=list.length||1,v=(k,d=2)=>(sum(list,k)/n).toFixed(d)
      console.log(`${name.padEnd(26)} n ${String(list.length).padStart(4)} cpu ${v('cpu')} gap ${v('gap',1)} render ${v('render')} (shadow ${v('shadow')}) | bufferData ${v('buf')} ms ${v('bufN',1)}× ${(sum(list,'bufB')/n/1024).toFixed(0)} kB, in shadow ${v('shadowBuf')} | sub ${v('sub')} ${v('subN',1)}× | tex ${v('tex')} ms ${v('texN',1)}× ${(sum(list,'texB')/n/1024).toFixed(0)} kB mip ${v('mip')} ${v('mipN',1)}× | vao ${v('vao')} ${v('vaoN',0)}× | prog ${v('prog')} ${v('progN',0)}× | waits ${v('sync')} ${v('syncN',1)}× | bounds ${v('bound')} ${v('boundN',1)}× | first draws ${v('firstMs')} ms ${v('firstN',1)}×`)}
    line('all',rows);line('nothing new',rows.filter(r=>r.firstN<1));line('1-4 new',rows.filter(r=>r.firstN>0&&r.firstN<5));line('5-19 new',rows.filter(r=>r.firstN>4&&r.firstN<20));line('20+ new',rows.filter(r=>r.firstN>19))
    line('bufferData over 1 MB',rows.filter(r=>r.bufB>1048576));line('slow (cpu)',rows.filter(r=>r.cpu>+o.slow))
    for(const r of [...rows].sort((a,b)=>b.cpu-a.cpu).slice(0,+o.worst)){
      line('  '+((r.t-rows[0].t)/1000).toFixed(1)+' s',[r])
      const by=new Map();for(const [n,b] of r.news){const q=by.get(n)||[0,0];q[0]++;q[1]+=b;by.set(n,q)}
      console.log('     ',[...by].sort((a,b)=>b[1][1]-a[1][1]).slice(0,9).map(([n,[k,b]])=>`${n} ${k}× ${(b/1024).toFixed(0)} kB`).join(', ')+(r.why.length?'\n      '+r.why.slice(0,12).join(', '):''))
    }
    // Where the things of the fullest frames belong: a tile shown whole at once, or things that come one by one.
    for(const r of rows.filter(r=>r.news.length>19).slice(0,8)){const by=new Map();for(const n of r.news)by.set(n[2],(by.get(n[2])||0)+1);console.log('  '+((r.t-rows[0].t)/1000).toFixed(1)+' s: '+r.news.length+' new, view (degrees, quality, metres from the player) '+rows.slice(Math.max(0,rows.indexOf(r)-2),rows.indexOf(r)+3).map(q=>q.view?.join('/')).join(' ')+';',[...by].map(([k,n])=>(k||'no tile')+' '+n+'×').join(', '))}
    if(o.json)writeFileSync(o.json,JSON.stringify(rows))
  }
}finally{await browser.close();server.kill()}
process.exit(0)
