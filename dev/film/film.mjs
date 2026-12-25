// B1999: the film „Viimane laeng“, chapter by chapter (docs/film.md). The camera is the trailer's (dev/trailer.mjs serve --film);
// this file does what needs no browser.
//   node dev/film/film.mjs lines <chapter>     lines.json for the voices, voices.json with how long each clip is, and the plan
//   dev/film/voices <chapter>                  speaks the lines that have no clip yet
//   node dev/trailer.mjs serve --film          the browser; then still|film <shots|all> --ptk <chapter>, sound --ptk <chapter>, close
//   node dev/film/film.mjs cut <chapter> [--draft]     picture, sound and subtitles into <out>/ptk<chapter>/
//   node dev/film/film.mjs sheet <chapter> [--every 2]  a picture of every shot (kaadrid.jpg), or one each so many seconds (iga.jpg)
// --out <folder>, or FILM_OUT, else .debug/film.
import {existsSync,mkdirSync,openSync,readFileSync,readSync,closeSync,statSync,writeFileSync} from 'node:fs'
import {basename,dirname,join,resolve} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {base} from './serve.mjs'
import {plan,spoken} from './time.js'

const here=dirname(fileURLToPath(import.meta.url)),argv=process.argv.slice(2),[cmd,ptk='01']=argv
const opt=(n,d)=>{const i=argv.indexOf('--'+n);return i<0?d:argv[i+1]===undefined||argv[i+1].startsWith('--')?true:argv[i+1]}
const out=resolve(opt('out',process.env.FILM_OUT||join(here,'..','..','.debug','film'))),dir=join(out,'ptk'+basename(ptk))
export const load=async ptk=>(await import(pathToFileURL(base(join(here,'..'),ptk)+'.js').href)).chapter
// How long a wav is, from its head.
export function seconds(file){
  const f=openSync(file,'r'),b=Buffer.alloc(4096);readSync(f,b,0,4096,0);closeSync(f)
  let rate=0;for(let i=12;i<4000;){const id=b.toString('latin1',i,i+4),n=b.readUInt32LE(i+4);if(id==='fmt ')rate=b.readUInt32LE(i+16);if(id==='data')return Math.min(n,statSync(file).size-i-8)/rate;i+=8+n+n%2}
  throw Error('no wav '+file)
}
if(cmd==='lines'){
  const c=await load(ptk),voices={};mkdirSync(dir,{recursive:true})
  for(const id in c.lines){const f=join(dir,'voices',id+'.wav');if(existsSync(f)){const m=join(dir,'voices',id+'.json');voices[id]={secs:+seconds(f).toFixed(3),...existsSync(m)?{mouth:(({hz,open,wide})=>({hz,open,wide}))(JSON.parse(readFileSync(m,'utf8')))}:{}}}}
  writeFileSync(join(dir,'voices.json'),JSON.stringify(voices))
  const {shots,total}=plan(c),said=spoken(c,voices)
  const when=Object.fromEntries(said.filter(l=>l.first).map(l=>[l.id,[+l.at.toFixed(3),+(l.at+l.dur).toFixed(3)]]))
  writeFileSync(join(dir,'lines.json'),JSON.stringify(Object.entries(c.lines).map(([id,l])=>({id,...l,when:when[id]})),null,1)) // when: for voice.py mix
  for(const q of shots)console.log(q.at.toFixed(1).padStart(6),String(q.secs).padStart(5),q.name.padEnd(12),said.filter(l=>l.first&&l.shot===q.name).map(l=>`${l.id} ${l.from}–${(l.from+l.dur).toFixed(1)}`).join(', '))
  console.log(`${Object.keys(c.lines).length} lines, ${Object.keys(voices).length} spoken, ${Object.values(voices).reduce((n,v)=>n+v.secs,0).toFixed(0)} s; ${shots.length} shots, ${total.toFixed(1)} s`)
}else if(cmd==='cut'||cmd==='sheet'){
  const m=await import('./cut.mjs');console.log(await m[cmd]({chapter:await load(ptk),dir,draft:!!opt('draft'),every:+opt('every',0)}))
}else console.log(readFileSync(fileURLToPath(import.meta.url),'utf8').split('\n').filter(l=>l.startsWith('//')).join('\n'))
