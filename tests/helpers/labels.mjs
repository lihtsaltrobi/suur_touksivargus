// B2433: the floating labels of the game: every call of sign(…) whose tenth argument makes it a sprite that turns to the camera
// (prims-art.js). {file: [the words, as the code has them]}. Used by labels.test.mjs; run by itself it prints them.
import {readFileSync,readdirSync} from 'node:fs'
const dir=new URL('../../public/',import.meta.url)
// The arguments of the call that opens at text[i]==='('.
export function argsAt(text,i){
  const out=[];let depth=0,from=i+1,quote=''
  for(let k=i;k<text.length;k++){
    const c=text[k]
    if(quote){if(c==='\\')k++;else if(c===quote)quote='';continue}
    if(c==='\''||c==='"'||c==='`'){quote=c;continue}
    if('([{'.includes(c))depth++
    else if(')]}'.includes(c)){if(!--depth){out.push(text.slice(from,k).trim());return out}}
    else if(c===','&&depth===1){out.push(text.slice(from,k).trim());from=k+1}
  }
  return out
}
export function floating(text){
  const out=[]
  for(const m of text.matchAll(/(?<![\w.$])(?<!function )sign\(/g)){const a=argsAt(text,m.index+m[0].length-1);if(a.length>9&&a[9]!=='false')out.push(a[1])}
  return out
}
export function all(){
  const out={}
  for(const f of readdirSync(dir,{recursive:true}).map(f=>f.replaceAll('\\','/')).filter(f=>f.endsWith('.js')&&!f.includes('vendor')).sort()){const l=floating(readFileSync(new URL(f,dir),'utf8'));if(l.length)out[f]=l}
  return out
}
if(process.argv[1]?.replaceAll('\\','/').endsWith('/labels.mjs')){const l=all();for(const [f,w] of Object.entries(l))console.log(f,w.length,'·',w.map(s=>s.slice(0,48)).join(' | '));console.log(Object.values(l).flat().length,'in',Object.keys(l).length)}
