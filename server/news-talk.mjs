// B1834: /news-talk answers with the newest edition that is alive and whole (public/news-talk/<date>.json), else with
// null. The folder is read again once a minute, so a new edition needs no restart.
import {readdir,readFile,stat} from 'node:fs/promises'
import {join} from 'node:path'
import {problems,alive} from '../public/news-talk-rules.js'
export function newsEdition(dir='public/news-talk',keep=60000){
  let text='null',at=-Infinity
  return async(now=Date.now())=>{
    if(now-at<keep&&now>=at)return text
    at=now;let found='null'
    const names=(await readdir(dir).catch(()=>[])).filter(n=>/^\d{4}-\d\d-\d\d\.json$/.test(n)&&alive(n.slice(0,-5),now)).sort().reverse()
    for(const n of names)try{
      const file=join(dir,n)
      if((await stat(file)).size>20000)continue
      const e=JSON.parse(await readFile(file,'utf8'))
      if(problems(e).length||e.date!==n.slice(0,-5))continue
      found=JSON.stringify(e);break
    }catch{} // broken: the one before it, if that is still alive
    return text=found
  }
}
