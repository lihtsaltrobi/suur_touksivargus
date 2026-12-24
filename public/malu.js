// B1982: the script of malu.html (there: what it is for). A file of its own: the live server allows no script inside a page.
const $=id=>document.getElementById(id),key='malu-proov',names={page:'Lehe mälu',card:'Graafikamälu'},step=64
const most=Math.min(8192,Math.max(step,+new URLSearchParams(location.search).get('max')||8192))
const read=()=>{try{return JSON.parse(localStorage.getItem(key))||{}}catch{return {}}}
const write=(test,mb,end)=>{const all=read();all[test]={mb,end};try{localStorage.setItem(key,JSON.stringify(all))}catch{}}
const ends={running:'brauser pani lehe kinni',refused:'brauser ei andnud rohkem',lost:'graafika võeti ära',most:'rohkem ei proovitud'}
const show=()=>{const all=read();$('results').innerText=Object.keys(names).filter(t=>all[t]).map(t=>`${names[t]}: ${all[t].mb} MB (${ends[all[t].end]||all[t].end})`).join('\n')}
const wait=ms=>new Promise(r=>setTimeout(r,ms))
const held=[] // nothing may be let go while the test runs

function pages(){
  // Random bytes, so the system cannot squeeze the memory together.
  const noise=new Uint8Array(65536);crypto.getRandomValues(noise)
  return ()=>{
    const a=new Uint8Array(step*1048576)
    for(let i=0;i<a.length;i+=65536)a.set(noise,i)
    held.push(a)
  }
}
function textures(){
  const gl=document.createElement('canvas').getContext('webgl2');if(!gl)throw Error('refused')
  const frame=gl.createFramebuffer(),pixel=new Uint8Array(4);held.push(gl)
  return ()=>{
    const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA8,4096,4096)
    // Painted and read back, so that the graphics card really has it.
    gl.bindFramebuffer(gl.FRAMEBUFFER,frame);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0)
    gl.clearColor(Math.random(),.5,.5,1);gl.clear(gl.COLOR_BUFFER_BIT);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
    if(gl.isContextLost())throw Error('lost')
    if(gl.getError())throw Error('refused')
    held.push(t)
  }
}
async function run(test){
  $('page').disabled=$('card').disabled=true;$('results').innerText='';$('now').textContent='Alustan…'
  await wait(200)
  let mb=0;write(test,0,'running')
  try{
    const more=test==='page'?pages():textures()
    while(mb<most){
      more();mb+=step;write(test,mb,'running');$('now').textContent=`${names[test]}: ${mb} MB`
      await wait(120) // time for the level to reach the browser's own process
    }
    write(test,mb,'most')
  }catch(e){write(test,mb,e.message==='lost'?'lost':'refused')}
  held.length=0;$('now').textContent='Valmis. Teise proovi jaoks laadi leht uuesti.';show()
}
$('page').onclick=()=>run('page');$('card').onclick=()=>run('card')
show()
const gl=document.createElement('canvas').getContext('webgl2'),more=gl?.getExtension('WEBGL_debug_renderer_info')
const heap=performance.memory?.jsHeapSizeLimit
$('about').innerText=[`Ekraan ${innerWidth}×${innerHeight}, tihedus ${devicePixelRatio}`,`Tuumi ${navigator.hardwareConcurrency??'?'}, deviceMemory ${navigator.deviceMemory??'?'} GB`,
  `JavaScripti mälu piir ${heap?Math.round(heap/1048576)+' MB':'teadmata'}`,`Graafika: ${gl?gl.getParameter(more?more.UNMASKED_RENDERER_WEBGL:gl.RENDERER):'WebGL2 puudub'}`,navigator.userAgent].join('\n')
gl?.getExtension('WEBGL_lose_context')?.loseContext()
