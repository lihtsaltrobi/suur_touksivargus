// B1706: what the canvas textures in the scene cost. One headless browser on the graphics card, a DEBUG=1 server, the
// world frozen as for the screenshots (dev/shots.mjs); at each place it lists every texture drawn from a canvas with
// its size, the module that made the canvas, how many meshes use it and whether its pixels repeat another one's, and
// the totals (Mpx, MB with mipmaps, renderer.info.memory.textures, draw calls), after looking round all four ways, and
// every live WebGL texture (what the graphics card holds). --drive then moves across five tiles
// and back and counts again, so a texture that is not freed with its tile shows up.
//   node dev/textures.mjs --after http://127.0.0.1:8338 [--at kesklinn,raekoda] [--drive] [--top 25] [--json file]
import {writeFileSync} from 'node:fs'
import {launch} from './shots.mjs'

const places={
  kesklinn:{x:1150,z:250,name:'Kesklinn · Estonia pst'},
  raekoda:{x:637.7,z:117.8,name:'Vanalinn · Raekoja plats'},
  balti:{x:-120,z:-40,name:'Balti jaam'},
  tartu:{x:117590,z:114855,name:'Tartu · Raekoja plats'}
}
const args=process.argv.slice(2),opt=k=>{const i=args.indexOf('--'+k);return i<0?null:args[i+1]}
const url=opt('after')||'http://127.0.0.1:8338',want=(opt('at')||'kesklinn,raekoda').split(','),top=+(opt('top')||25)

// In the page before any module: each canvas remembers the stack that first asked it for a context, and every live
// WebGL texture its size, format, mip levels and the canvas it was last filled from: what the graphics card holds.
const init=()=>{
  const get=HTMLCanvasElement.prototype.getContext
  HTMLCanvasElement.prototype.getContext=function(...a){if(!this.__made)this.__made=new Error().stack;return get.apply(this,a)}
  const P=WebGL2RenderingContext.prototype,live=new Map(),bound=new Map();let unit=0
  window.__gl={live}
  const wrap=(name,f)=>{const o=P[name];P[name]=function(...a){return f.call(this,o,a)}}
  wrap('createTexture',function(o,a){const t=o.apply(this,a);live.set(t,{w:0,h:0,d:1,bytes:4,levels:1,src:null});return t})
  wrap('deleteTexture',function(o,a){live.delete(a[0]);return o.apply(this,a)})
  wrap('activeTexture',function(o,a){unit=a[0];return o.apply(this,a)})
  wrap('bindTexture',function(o,a){bound.set(unit+':'+a[0],a[1]);return o.apply(this,a)})
  const per={0x8058:4,0x8C43:4,0x8229:1,0x822B:2,0x881A:8,0x8814:16,0x822D:2,0x822E:4,0x81A6:4,0x88F0:4,0x8CAC:4,0x8051:4,0x8C3A:4,0x1908:4,0x1907:4,0x8C41:4,0x8D62:2,0x8D7C:4}
  const cur=(gl,target)=>live.get(bound.get(unit+':'+(target>=0x8515&&target<=0x851A?0x8513:target)))
  wrap('texStorage2D',function(o,[target,levels,fmt,w,h]){const e=cur(this,target);if(e)Object.assign(e,{w,h,d:1,levels,bytes:per[fmt]||4});return o.apply(this,arguments[1])})
  wrap('texStorage3D',function(o,[target,levels,fmt,w,h,d]){const e=cur(this,target);if(e)Object.assign(e,{w,h,d,levels,bytes:per[fmt]||4});return o.apply(this,arguments[1])})
  const src=a=>a.find(x=>x&&typeof x==='object'&&'width' in x&&!ArrayBuffer.isView(x))
  wrap('texImage2D',function(o,a){
    const e=cur(this,a[0]),s=src(a)
    if(e&&a[1]===0){if(s)Object.assign(e,{w:s.width,h:s.height,src:s});else Object.assign(e,{w:a[3],h:a[4],src:null});e.bytes=per[a[2]]||4;if(a[0]>=0x8515&&a[0]<=0x851A)e.d=6}
    return o.apply(this,a)})
  wrap('texSubImage2D',function(o,a){const e=cur(this,a[0]),s=src(a);if(e&&s&&a[1]===0&&s.width>=e.w/2)e.src=s;return o.apply(this,a)})
  wrap('generateMipmap',function(o,a){const e=cur(this,a[0]);if(e)e.levels=Math.max(e.levels,2);return o.apply(this,a)})
}

// The canvas textures reachable from the scene (materials, their uniforms, a material's compiled uniforms), grouped
// by the canvas they show (clones of one texture share one upload).
const measure=()=>(async()=>{
  const {scene,renderer}=await import('./game.js')
  const byImage=new Map(),textures=new Set()
  const note=(t,o)=>{
    if(!t?.isTexture)return
    textures.add(t)
    const im=t.image
    if(!(im instanceof HTMLCanvasElement||(typeof OffscreenCanvas!=='undefined'&&im instanceof OffscreenCanvas)))return
    if(!byImage.has(im))byImage.set(im,{im,textures:new Set(),meshes:new Set(),names:new Set()})
    const e=byImage.get(im);e.textures.add(t);e.meshes.add(o);if(o.name)e.names.add(o.name)
  }
  const look=(m,o)=>{
    if(!m)return
    for(const k in m){const v=m[k];if(v?.isTexture)note(v,o)}
    const u={...m.uniforms,...renderer.properties.get(m)?.uniforms}
    for(const k in u){const v=u[k]?.value;if(v?.isTexture)note(v,o);else if(Array.isArray(v))v.forEach(t=>note(t,o))}
  }
  scene.traverse(o=>{for(const m of [o.material].flat())look(m,o)})
  const mod=s=>{
    const out=[]
    for(const line of (s||'').split('\n').slice(1)){
      const m=line.match(/\/([\w.-]+\.js):\d+/)
      if(!m||/three|vendor/.test(line)||out.includes(m[1]))continue
      out.push(m[1]);if(out.length===2)break
    }
    return out.join(' < ')||'?'
  }
  const hash=im=>{
    try{
      if(!im.__made||im.width*im.height>8e6)return 'size:'+im.width+'x'+im.height
      const ctx=im.getContext('2d');if(!ctx)return 'gl'
      const d=new Uint32Array(ctx.getImageData(0,0,im.width,im.height).data.buffer)
      let h=2166136261>>>0
      for(let i=0;i<d.length;i++){h^=d[i];h=Math.imul(h,16777619)>>>0}
      return im.width+'x'+im.height+':'+h.toString(16)
    }catch(e){return 'err'}
  }
  const rows=[...byImage.values()].map(e=>{
    const t=[...e.textures][0],mip=!!(t.generateMipmaps&&t.minFilter!==1006&&t.minFilter!==1003)
    const px=e.im.width*e.im.height
    return {w:e.im.width,h:e.im.height,px,mip,mb:px*4*(mip?4/3:1)/1048576,owner:mod(e.im.__made),meshes:e.meshes.size,textures:e.textures.size,
      name:[...e.names][0]||'',hash:hash(e.im)}
  })
  const seen=new Map()
  for(const r of rows)seen.set(r.hash,(seen.get(r.hash)||0)+1)
  for(const r of rows)r.copies=seen.get(r.hash)
  const sum=f=>rows.reduce((s,r)=>s+f(r),0)
  // What the graphics card holds: every live WebGL texture, by the module that drew its canvas.
  const gpu=new Map();let gpuMb=0,gpuCount=0
  for(const e of window.__gl.live.values()){
    if(!e.w)continue
    const mb=e.w*e.h*e.d*e.bytes*(e.levels>1?4/3:1)/1048576,k=e.src?.__made?mod(e.src.__made):e.src?(e.src.constructor?.name||'image'):'data/target '+e.w+'×'+e.h
    gpuMb+=mb;gpuCount++
    const g=gpu.get(k)||{n:0,mb:0};g.n++;g.mb+=mb;gpu.set(k,g)
  }
  return {gpuMb,gpuCount,gpu:[...gpu].sort((a,b)=>b[1].mb-a[1].mb).map(([k,g])=>({owner:k,...g})),
    canvases:rows.length,textures:textures.size,mpx:sum(r=>r.px)/1e6,mb:sum(r=>r.mb),
    duplicateMb:[...new Set(rows.map(r=>r.hash))].reduce((s,h)=>{const g=rows.filter(r=>r.hash===h);return s+g.slice(1).reduce((a,r)=>a+r.mb,0)},0),
    gpuTextures:renderer.info.memory.textures,geometries:renderer.info.memory.geometries,calls:window.__shot?.info?.calls,
    atlas:await import('./sign-atlas.js').then(m=>m.atlasInfo(),()=>null),
    rows:rows.sort((a,b)=>b.mb-a.mb)}
})()

const fmt=n=>n.toFixed(1)
function report(label,m){
  console.log(`\n== ${label}: ${m.canvases} canvases (${m.textures} textures in the scene), ${fmt(m.mpx)} Mpx, ${fmt(m.mb)} MB with mipmaps, `+
    `duplicates ${fmt(m.duplicateMb)} MB; renderer textures ${m.gpuTextures}, geometries ${m.geometries}, draw calls ${m.calls}`)
  if(m.atlas)console.log('sign atlas:',JSON.stringify(m.atlas))
  console.log(`GPU: ${m.gpuCount} live WebGL textures, ${fmt(m.gpuMb)} MB with mipmaps; by owner (count, MB):`)
  for(const g of m.gpu.slice(0,top))console.log(`  ${g.owner.padEnd(40)} ${String(g.n).padStart(4)} ${fmt(g.mb).padStart(7)}`)
  console.log('In the scene (uploaded or not):')
  const by=new Map()
  for(const r of m.rows){const k=r.owner;const g=by.get(k)||{n:0,mb:0,px:0,meshes:0,dup:0};g.n++;g.mb+=r.mb;g.px+=r.px;g.meshes+=r.meshes;g.dup+=r.copies>1?1:0;by.set(k,g)}
  console.log('by owner (count, Mpx, MB, meshes, with copies):')
  for(const [k,g] of [...by].sort((a,b)=>b[1].mb-a[1].mb).slice(0,top))console.log(`  ${k.padEnd(40)} ${String(g.n).padStart(4)} ${fmt(g.px/1e6).padStart(6)} ${fmt(g.mb).padStart(7)} ${String(g.meshes).padStart(5)} ${String(g.dup).padStart(4)}`)
  console.log('largest:')
  for(const r of m.rows.slice(0,12))console.log(`  ${(r.w+'×'+r.h).padEnd(11)} ${fmt(r.mb).padStart(6)} MB ${r.mip?'mip':'   '} ×${r.meshes} meshes copies ${r.copies} ${r.owner} ${r.name}`)
}

// Joins the DEBUG server and freezes it as dev/shots.mjs does, with room for a busy machine.
async function open(browser,url){
  const page=await browser.newPage({viewport:{width:1280,height:720}})
  page.on('pageerror',e=>console.log('page error:',e.message.slice(0,200)))
  await page.addInitScript(()=>{try{localStorage.setItem('season','summer');localStorage.setItem('debug-clock','13:00');localStorage.setItem('debug-weather','clear');localStorage.setItem('debug-open','0')}catch{}})
  await page.addInitScript(init)
  await page.goto(url.replace(/\/$/,'')+'/?test',{timeout:180000})
  await page.locator('#nickname').fill('Textures')
  await page.locator('#join button[type=submit]').click()
  await page.waitForFunction(()=>window.test?.w?.net?.online&&window.debug?.ready,null,{timeout:300000})
  await page.evaluate(()=>{
    debug.freeze?.({clock:'13:00',weather:'clear'})
    const s=test.quality.state;s.level=0;Object.defineProperty(s,'times',{get:()=>[],set(){},configurable:true});window.onresize?.()
    window.__shot={info:null};test.sample=(now,cpu,gpu,i)=>{window.__shot.info={calls:i.calls,triangles:i.triangles}}
  })
  return page
}
// Until the tiles round the camera are built and the renderer's memory has not changed for 15 frames (dev/shots.mjs).
const steady=page=>page.evaluate(async()=>{
  const t0=performance.now(),r=test.renderer;let same=0,prev=''
  while(performance.now()-t0<300000){
    await new Promise(f=>requestAnimationFrame(f))
    const m=r.info.memory,here=test.town.current(debug.fly.x,debug.fly.z)
    const ok=!!here?.built&&debug.ready()&&!debug.landing
    const sig=[m.geometries,m.textures,r.info.programs?.length,...[...test.town.tiles.values()].map(t=>t.built||0)].join()
    same=ok&&sig===prev?same+1:0;prev=sig
    if(same>=15)return {ok:true}
  }
  return {ok:false}
})

async function stand(page,{x,z},look=true){
  await page.evaluate(([x,z])=>{debug.teleport(x,z);debug.flyMode(true,{x,y:(test.town.current(x,z)?.height?.(x,z)??0)+40,z:z+60,yaw:0,pitch:-.4})},[x,z])
  await page.waitForFunction(()=>!debug.landing,null,{timeout:180000}).catch(()=>{})
  let s=await steady(page)
  // Round the four ways, as a player looking about would: a texture goes to the graphics card when first drawn.
  if(look)for(const yaw of [Math.PI/2,Math.PI,-Math.PI/2,0]){
    await page.evaluate(([x,z,yaw])=>debug.flyMode(true,{x:x-Math.sin(yaw)*60,y:(test.town.current(x,z)?.height?.(x,z)??0)+40,z:z+Math.cos(yaw)*60,yaw,pitch:-.4}),[x,z,yaw])
    const t=await steady(page);s={ok:s.ok&&t.ok}
  }
  for(let i=0;i<5;i++)await page.evaluate(()=>new Promise(r=>requestAnimationFrame(r)))
  return s
}

const {browser}=await launch()
const out={url,places:{}}
try{
  const page=await open(browser,url)
  for(const k of want){
    const p=places[k];const s=await stand(page,p)
    const m=await page.evaluate(measure);report(p.name+(s.ok?'':' (NOT steady)'),m);out.places[k]=m
  }
  if(args.includes('--drive')){
    const p=places[want[0]];await stand(page,p);const start=await page.evaluate(measure)
    for(let i=1;i<=5;i++){await stand(page,{x:p.x+300*i,z:p.z+(i%2)*150},false);process.stdout.write(`tile ${i} `)}
    await stand(page,p)
    const back=await page.evaluate(measure)
    // Five more steps the other way and back: a leak grows with each round, a cache settles.
    for(let i=1;i<=5;i++)await stand(page,{x:p.x-300*i,z:p.z-(i%2)*150},false)
    await stand(page,p)
    const again=await page.evaluate(measure)
    const line=m=>`canvases ${m.canvases}, ${fmt(m.mb)} MB; GPU ${m.gpuCount} textures ${fmt(m.gpuMb)} MB; renderer textures ${m.gpuTextures}, geometries ${m.geometries}`
    console.log(`\n== drive: before ${line(start)}\n   after 5 tiles and back: ${line(back)}\n   after 5 more and back: ${line(again)}`)
    out.drive={start,back,again}
  }
  await page.close()
}finally{await browser.close()}
if(opt('json'))writeFileSync(opt('json'),JSON.stringify(out,null,1))
