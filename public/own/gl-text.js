// own/gl-text.js (B2307, docs/own-gl.md): a program's WGSL as GLSL ES 3.00, for own/gl-device.js. The work is naga's (tuum-gl/, public/tuum/tuum-gl.wasm), loaded only
// where the picture is drawn with WebGL2. The page's own thread and the worker beside it (gl-text-worker.js) use the same one, compiled once.
const url=()=>new URL('../tuum/tuum-gl.wasm',import.meta.url)
export async function compiled(){
  const r=await fetch(url());if(!r.ok)throw new Error('tuum-gl.wasm: '+r.status)
  return WebAssembly.compile(await r.arrayBuffer())
}
// module: a WebAssembly.Module. Answers translate(code,vertex,entry,strict) → {glsl, blocks:[{group,binding,name}], pictures:[{group,binding,sampler,name}]}, sampler: its binding or
// -1; throws with naga's words. strict: all of naga's checks (the tests).
export async function translator(module){
  const e=(await WebAssembly.instantiate(module,{})).exports,to=new TextEncoder(),from=new TextDecoder()
  return (code,vertex,entry='main',strict=false)=>{
    const text=to.encode(entry+'\n'+code),at=e.gl_room(text.length);new Uint8Array(e.memory.buffer,at,text.length).set(text)
    const ok=e.gl_translate(at,text.length,(vertex?1:0)|(strict?2:0)),answer=from.decode(new Uint8Array(e.memory.buffer,e.gl_answer(),e.gl_answer_length()))
    if(!ok)throw new Error(answer.trim())
    return parted(answer)
  }
}
export function parted(answer){
  const end=answer.startsWith('\n')?0:answer.indexOf('\n\n')+1,out={glsl:answer.slice(end+1),blocks:[],pictures:[]}
  for(const line of answer.slice(0,end).split('\n')){
    const w=line.split(' ')
    if(w[0]==='u')out.blocks.push({group:+w[1],binding:+w[2],name:w[3]})
    else if(w[0]==='t')out.pictures.push({group:+w[1],binding:+w[2],sampler:w[3]==='-'?-1:+w[3],name:w[4]})
  }
  return out
}
// Texts made beside the picture: ask(code,vertex,entry) → a promise. Without a worker (or when it dies) the page's own thread does it.
export function beside(module,translate,make=()=>new Worker(new URL('./gl-text-worker.js',import.meta.url),{type:'module'})){
  const waiting=new Map();let worker=null,ids=0
  const here=({code,vertex,entry,yes,no})=>{try{yes(translate(code,vertex,entry))}catch(e){no(e)}}
  const gone=()=>{if(!worker)return;worker.terminate();worker=null;for(const q of waiting.values())here(q);waiting.clear()}
  try{
    worker=make();worker.onerror=gone
    worker.onmessage=({data:{id,answer,wrong}})=>{const q=waiting.get(id);if(!q)return;waiting.delete(id);if(wrong)q.no(new Error(wrong));else q.yes(answer)}
    worker.postMessage({module})
  }catch{worker=null}
  return {
    ask:(code,vertex,entry='main')=>new Promise((yes,no)=>{const q={code,vertex,entry,yes,no};if(!worker)return here(q);const id=++ids;waiting.set(id,q);worker.postMessage({id,code,vertex,entry})}),
    get busy(){return waiting.size},end:gone
  }
}
