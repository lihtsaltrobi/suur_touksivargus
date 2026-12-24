// B1982: the game's own files in the order a browser comes upon them: what main.js, updates.js and the plugins import, and
// what those do. public/few-at-once.js loads them a few at a time where a thousand at once is too much (an Xbox).
import {readFile} from 'node:fs/promises'
import {posix} from 'node:path'

const from=/(?:^|[;}\n])[ \t]*(?:import|export)\b[^'"();]*?\bfrom\s*['"](\.{0,2}\/[^'"]+\.js)['"]|(?:^|[;}\n])[ \t]*import\s*['"](\.{0,2}\/[^'"]+\.js)['"]/g
export function imports(text,file){
  return [...text.matchAll(from)].map(m=>posix.join(posix.dirname(file),m[1]||m[2]))
}
export async function moduleList(first,read=f=>readFile('public/'+f,'utf8')){
  const seen=new Set(first),out=[]
  for(let now=[...seen];now.length;){
    const next=[]
    // A name that is no file (in a comment, say) is left out: the browser finds what is really missing.
    const texts=await Promise.all(now.map(f=>read(f).catch(()=>null)))
    now.forEach((f,i)=>{
      if(texts[i]===null)return
      out.push(f)
      for(const q of imports(texts[i],f))if(!q.startsWith('..')&&!seen.has(q)){seen.add(q);next.push(q)}
    })
    now=next
  }
  return out
}
// Whether a page asked for with this address and browser gets public/few-at-once.js. ?few: the Xbox app, whose browser does not say what it is.
export const few=(query,agent)=>/(^|[?&])few(&|=|$)/.test(query||'')||/\bXbox\b/.test(agent||'')
