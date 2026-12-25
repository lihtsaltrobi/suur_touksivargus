// B1982: only so many shader programs at the graphics driver at once. The browser draws the page itself, the buttons and
// the texts over the game, in the same graphics process, and for that it now and then needs a small program of its own. It
// waits for that one, and with it everything that is drawn, the game too; but it came after all of the game's that were
// asked for before it. At the start of play those are nearly two hundred: 0.8 s of standstill on a computer, and on an Xbox,
// it seems, the ten seconds after which the browser takes the graphics process for hung and ends it.
// So the large ones (the lit materials, up to 5 s of a thread each) wait here for their turn and some of the threads stay
// free; the small ones are soon done and go straight on: kept back too, they made the loading a third longer. three.js asks a program whether it is built (KHR_
// parallel_shader_compile) and is told no meanwhile; any other question, or a drawing, sends it off at once as before.
// Only on an Xbox (main.js): elsewhere that standstill passes unseen behind the loading screen, and with fewer threads at
// it the first start at full graphics takes 15 -> 21 s.
const COMPLETION=0x91B1
export const large=25000 // letters of its two shaders
export const room=threads=>Math.max(2,(threads||4)-3)
export function queue(gl,most=room(globalThis.navigator?.hardwareConcurrency),later=f=>setTimeout(f,40)){
  if(!gl?.linkProgram||!gl.getExtension?.('KHR_parallel_shader_compile'))return null
  const waiting=new Set(),busy=new Set(),stats={most,held:0,longest:0,hurried:0}
  const link=gl.linkProgram,ask=gl.getProgramParameter,source=gl.shaderSource,attach=gl.attachShader
  const letters=new WeakMap(),size=new WeakMap()
  gl.shaderSource=(shader,text)=>{letters.set(shader,text.length);source.call(gl,shader,text)}
  gl.attachShader=(p,shader)=>{size.set(p,(size.get(p)||0)+(letters.get(shader)||0));attach.call(gl,p,shader)}
  let due=false
  const send=p=>{waiting.delete(p);busy.add(p);link.call(gl,p)}
  // All that are there are asked: a slow one in front must not keep the free places from the rest.
  const turn=()=>{
    if(gl.isContextLost()){waiting.clear();busy.clear();return}
    for(const p of busy)if(ask.call(gl,p,COMPLETION))busy.delete(p)
    for(const p of waiting){if(busy.size>=most)break;send(p)}
  }
  const wake=()=>{if(due||!waiting.size)return;due=true;later(()=>{due=false;turn();wake()})}
  gl.linkProgram=p=>{
    if((size.get(p)||0)<large)return link.call(gl,p)
    if(busy.size<most&&!waiting.size)return send(p)
    waiting.add(p);stats.held++;stats.longest=Math.max(stats.longest,waiting.size);wake()
  }
  gl.getProgramParameter=(p,name)=>{
    if(waiting.has(p)){if(name===COMPLETION)return false;stats.hurried++;send(p)}
    const v=ask.call(gl,p,name)
    if(name===COMPLETION&&v)busy.delete(p)
    return v
  }
  // Whatever needs the program itself.
  for(const f of ['useProgram','getProgramInfoLog','getUniformLocation','getAttribLocation','getActiveUniform','getActiveAttrib','getUniformBlockIndex','validateProgram']){
    const own=gl[f];if(!own)continue
    gl[f]=function(p,...a){if(waiting.size&&waiting.has(p)){stats.hurried++;send(p)}return own.call(gl,p,...a)}
  }
  const drop=gl.deleteProgram
  gl.deleteProgram=p=>{waiting.delete(p);busy.delete(p);return drop.call(gl,p)}
  return stats
}
