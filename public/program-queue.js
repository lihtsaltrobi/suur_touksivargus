// B1982: only so many shader programs at the graphics driver at once. The browser draws the page itself, the buttons and
// the texts over the game, in the same graphics process, and for that it now and then needs a small program of its own. It
// waits for that one, and with it everything that is drawn, the game too; but it came after all of the game's that were
// asked for before it. At the start of play those are nearly two hundred: 0.8 s of standstill on a computer, and on an Xbox,
// it seems, the ten seconds after which the browser takes the graphics process for hung and ends it.
// So the rest wait here for their turn and some of the threads stay free. three.js asks a program whether it is built (KHR_
// parallel_shader_compile) and is told no meanwhile; any other question, or a drawing, sends it off at once as before.
const COMPLETION=0x91B1
export const room=threads=>Math.max(2,Math.floor((threads||4)/2))
export function queue(gl,most=room(globalThis.navigator?.hardwareConcurrency),later=f=>setTimeout(f,40)){
  if(!gl?.linkProgram||!gl.getExtension?.('KHR_parallel_shader_compile'))return null
  const waiting=new Set(),busy=new Set(),stats={most,held:0,longest:0,hurried:0}
  const link=gl.linkProgram,ask=gl.getProgramParameter
  let due=false
  const send=p=>{waiting.delete(p);busy.add(p);link.call(gl,p)}
  // Asks the oldest first and no further than the first that is not built: each question waits for its answer.
  const turn=()=>{
    if(gl.isContextLost()){waiting.clear();busy.clear();return}
    for(const p of busy){if(!ask.call(gl,p,COMPLETION))break;busy.delete(p)}
    for(const p of waiting){if(busy.size>=most)break;send(p)}
  }
  const wake=()=>{if(due||!waiting.size)return;due=true;later(()=>{due=false;turn();wake()})}
  gl.linkProgram=p=>{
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
