import {readdir,lstat} from 'node:fs/promises'
import {join} from 'node:path'

// Inspect the entry file without executing browser code on the host.
export async function pluginIds(root){
  const dirs=await readdir(root,{withFileTypes:true}),ids=[]
  for(const d of dirs){
    if(!d.isDirectory()||!/^[-\w]+$/.test(d.name)||d.name==='city')continue
    try{
      if((await lstat(join(root,d.name,'index.js'))).isFile())ids.push(d.name)
    }catch(error){
      if(error.code!=='ENOENT')console.warn('Skipping game',d.name,error.code)
    }
  }
  return ids
}
