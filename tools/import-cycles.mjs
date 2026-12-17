// Prints the static import cycles among public/**/*.js (B984): each strongly connected group of modules and one
// shortest loop through it. Dynamic import() is left out, since it does not tie the modules together at load time.
// node tools/import-cycles.mjs [dir]   exits 1 when a cycle exists
import {readFileSync,readdirSync} from 'node:fs'
import {join,dirname,relative,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'

const IMPORT=/^[ \t]*(?:import|export)\b[^'"`;]*?(?:from\s*)?['"]([^'"]+)['"]/gm

const files=dir=>readdirSync(dir,{withFileTypes:true}).flatMap(e=>
  e.isDirectory()?(e.name=='vendor'?[]:files(join(dir,e.name))):e.name.endsWith('.js')?[join(dir,e.name)]:[])

// module (path relative to dir) → the local modules it imports statically
export function graph(dir){
  const g=new Map
  for(const f of files(dir)){
    const src=readFileSync(f,'utf8').replace(/\/\*[\s\S]*?\*\//g,'')
    const deps=new Set
    for(const [,spec] of src.matchAll(IMPORT)) if(spec.startsWith('.')) deps.add(relative(dir,resolve(dirname(f),spec)))
    g.set(relative(dir,f),[...deps].filter(d=>d.endsWith('.js')))
  }
  return g
}

// Tarjan: the groups of two or more modules that reach each other
export function cycles(g){
  let n=0;const idx=new Map,low=new Map,stack=[],on=new Set,out=[]
  const visit=v=>{
    idx.set(v,n);low.set(v,n++);stack.push(v);on.add(v)
    for(const w of g.get(v)||[]){
      if(!g.has(w)) continue
      if(!idx.has(w)){visit(w);low.set(v,Math.min(low.get(v),low.get(w)))}
      else if(on.has(w)) low.set(v,Math.min(low.get(v),idx.get(w)))
    }
    if(low.get(v)==idx.get(v)){
      const c=[];let w
      do{w=stack.pop();on.delete(w);c.push(w)}while(w!=v)
      if(c.length>1||(g.get(v)||[]).includes(v)) out.push(c.sort())
    }
  }
  for(const v of g.keys()) if(!idx.has(v)) visit(v)
  return out
}

// shortest loop from the group's first module back to itself, staying inside the group (BFS)
export function loop(g,group){
  const inG=new Set(group),start=group[0],prev=new Map([[start,null]]),q=[start]
  for(const v of q) for(const w of g.get(v)||[]){
    if(w==start){const path=[start];for(let u=v;u!=start;u=prev.get(u)) path.splice(1,0,u);return [...path,start]}
    if(inG.has(w)&&!prev.has(w)){prev.set(w,v);q.push(w)}
  }
  return [start]
}

if(process.argv[1]&&resolve(process.argv[1])==fileURLToPath(import.meta.url)){
  const dir=resolve(process.argv[2]||join(dirname(fileURLToPath(import.meta.url)),'../public'))
  const g=graph(dir),found=cycles(g)
  for(const c of found) console.log(`${c.length} modules: ${c.join(' ')}\n  e.g. ${loop(g,c).join(' → ')}`)
  console.log(found.length?`${found.length} import cycle group(s) in ${g.size} modules`:`no import cycles in ${g.size} modules`)
  process.exitCode=found.length?1:0
}
