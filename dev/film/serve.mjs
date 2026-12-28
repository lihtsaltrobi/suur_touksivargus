// B1999: what dev/trailer.mjs serves when it is the film's camera (serve --film): the chapter asked for with --ptk, its
// scenes, its voices and its own folder. A chapter is two files: ptk/<nr>.js, plain data that Node reads too, and
// ptk/<nr>-kaadrid.js, what stands and moves in each shot. --ptk may also be a path without its .js (a scratch chapter).
import {existsSync,readFileSync} from 'node:fs'
import {basename,isAbsolute,join} from 'node:path'

export const base=(here,ptk)=>isAbsolute(ptk)?ptk:join(here,'film','ptk',ptk)
export function reel({here,files,out,ptk='01'}){
  const dir=()=>join(out,'ptk'+basename(ptk))
  const point=()=>{const b=base(here,ptk);Object.assign(files,{'data.js':b+'.js','scenes.js':b+'-kaadrid.js'})}
  Object.assign(files,{'shots.js':'film/shots.js','stage.js':'film/stage.js','sets.js':'film/sets.js','cast.js':'film/cast.js','sound.js':'film/sound.js','score.js':'film/score.js','time.js':'film/time.js'});point()
  return {
    take(l){const i=l.indexOf('--ptk');if(i>=0)ptk=l[i+1];point()},
    dir,
    // voices.json: how long each clip is; voice-<id>.wav: the clip itself.
    voice(n){
      const m=n.match(/voice-([\w]+)\.wav$/),f=m&&join(dir(),'voices',m[1]+'.wav')
      if(m)return existsSync(f)?{contentType:'audio/wav',body:readFileSync(f)}:{status:404,body:''}
      const j=join(dir(),'voices.json');if(n.endsWith('voices.json'))return {contentType:'application/json',body:existsSync(j)?readFileSync(j,'utf8'):'{}'}
      return null
    }
  }
}
