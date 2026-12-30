// B1985: faults in the players' browsers (public/fault-report.js), one line each in the server's log:
//   {"level":"error","event":"page-fault","message":"policy is not defined","at":"police-play.js:359","stage":"play",
//    "version":"a4ea174","new":true,"count":3}
// "new":true (and the level error) when no earlier version had the same message in the same file; else a warning with
// "since", the version it was first seen in. That is remembered over restarts, as a deploy is one. A fault gets a line at
// once and then at most one in ten minutes, with the count of what came in between.
//
// Nothing a page says is written as it came. The file must be one of public/, the version a short hash. A message can
// quote anything, a chat line in "…" is not valid JSON or a name somebody was looked up by: only words of the game's own
// code and of the browsers' messages stay, all else is …, and every number #. No address is written or kept either.
import {DatabaseSync} from 'node:sqlite'
import {readdir,readFile} from 'node:fs/promises'
import {join} from 'node:path'
import {migrate} from './migrate.mjs'
import {bucket} from './upload-limit.mjs'
import {clientIp} from './conn-limit.mjs'
import {log as write} from './log.mjs'

export const body=4096,most=5,again=600000,keep=500
const stages=['start','door','loading','play']
// What Chrome, Firefox and Safari put round the names in their messages.
const plain=new Set(`a about access accessed accessor after already an and any apply are argument arguments array as assign assigned assignment
  async at await bad be because been before bigint bind boolean buffer by call called can cannot cant circular class closed code const
  constructor content context convert converting could create data deep defined delete derived descriptor destructure destructured did does doesnt dont
  duplicate during dynamically element empty end error exceeded execute executed expected export exported expression extensible failed fetch
  fetching field find first for frame from function generator get getter given global has have identifier import imported importing in
  incompatible index infinite initialization input instance instanceof internal invalid invoked is isnt it iterable iterator json key keys
  lacks length less literal load loaded long lost map maximum memory missing mix mixed module more must name named negative new no non not null
  number object of off on one only operation or out outside overflow own parameter parse parsing permission primitive private promise
  properties property prototype provide provided proxy range read reading readonly receiver recursion redeclaration reference regular
  required requested resolve resolved result return returned right script set setter setting side size specifier stack start state strict
  string structure such super supplied symbol syntax target than that the then this to token too type types undefined unexpected unhandled
  unknown unterminated use used valid value values variable was when which while with within without wont write yield you`.split(/\s+/))
// The words of the graphics drivers and of WebGPU's own messages (public/renderer-guard.js).
for(const w of `adapter adreno alignment amd apple arm attachment attribute bind binding bindings black our blend buffers bytes card color compilation compile
  compute d3d11 d3d12 depth destroyed device dimension driver drivers dxgi entry failed format fragment gen gpu graphics group hang hung instance intel
  layout limit lost mali memory metal nvidia offset picture pipeline program programs qualcomm queue removed render renderer reset resource sample sampler samples shader
  size stage start stencil storage stride submit surface suspended swiftshader texture textures timeout uniform usage validation vertex view vulkan wgsl workgroup`.split(/\s+/))plain.add(w)
const word=/[\p{L}_$][\p{L}\p{N}_$]*/gu

export function mask(message,words){
  const known=w=>plain.has(w.toLowerCase().replace('ʼ',''))||words.has(w),json=/json|unexpected token/i.test(message) // it quotes what it could not read
  return String(message).slice(0,300)
    .replace(/\b[a-z]+:\/*\S+/gi,m=>/^(\w+):$/.test(m)?m:'…')
    .replace(/\b(can|don|isn|doesn|won)['’]t\b/gi,'$1ʼt')
    // A quotation stays only when it is one known name. One that never ends takes the rest along.
    .replace(/(["'`“”„])([^"'`“”„]*)(["'`“”„]|$)/g,(m,a,q,b)=>b&&!json&&/^[\w$]+$/.test(q)&&words.has(q)?"'"+q+"'":"'…'")
    .replace(word,w=>known(w)?w:'…').replace(/(?<![\p{L}_$\d])\d[\d.,]*/gu,'#').replace(/[^\p{L}\p{N}_$#….,:;()[\]{}'=<>+*/!?&| -]/gu,' ')
    .replace(/…(?:[\s,.;:-]*…)+/g,'…').replace(/\s+/g,' ').replaceAll('ʼ',"'").trim().slice(0,160)
}

// The names in the game's own code, and the files: read once, when the first fault comes.
export async function vocabulary(dir='public'){
  const files=new Set(),words=new Set(),parts=new Set()
  for(const f of await readdir(dir,{recursive:true}))if(/\.m?js$/.test(f)){
    const name=f.replaceAll('\\','/'),text=await readFile(join(dir,f),'utf8');files.add(name)
    for(const m of text.matchAll(/(?<=[\w$\])]\??\.)[A-Za-z_$][\w$]*|(?<=\b(?:const|let|var|function|class) )[A-Za-z_$][\w$]*/g))words.add(m[0])
    for(const m of text.matchAll(/import ?\{([^}]*)\}/g))for(const w of m[1].match(/[A-Za-z_$][\w$]*/g)||[])words.add(w)
    for(const m of text.matchAll(/\bError\('([^'\n]*)'/g))for(const w of m[1].match(word)||[])words.add(w)
    for(const m of text.matchAll(/\b(?:part|steps)\(\w+,'([^'\n]{1,60})'/g))parts.add(m[1])
  }
  return {files,words,parts}
}

const whole=(v,max)=>Number.isInteger(v)&&v>=0&&v<=max?v:0
// What the log may say of one fault of a page, or null.
export function clean(f,build,{files,words,parts}){
  if(!f||typeof f!=='object'||typeof f.message!=='string'||!files.has(f.file))return null
  const message=mask(f.message,words);if(!message)return null
  const line=whole(f.line,1e6),out={message,at:f.file+':'+line+(line<2?':'+whole(f.col,1e7):''),file:f.file} // a packed file is one line
  if(typeof f.part==='string')out.part=parts.has(f.part)?f.part:'…'
  out.stage=stages.includes(f.stage)?f.stage:'?'
  out.version=/^[a-f0-9]{40}$/.test(build)?build.slice(0,7):build==='local'?'local':'?'
  out.count=Math.max(1,whole(f.count,9999));return out
}

export function pageFaults({path=':memory:',read=vocabulary,log=write,ipOf=clientIp}={}){
  const db=new DatabaseSync(path)
  db.exec('PRAGMA busy_timeout=1000')
  migrate(db,'page-faults',['CREATE TABLE IF NOT EXISTS page_faults(key TEXT PRIMARY KEY, first TEXT, at INTEGER)'])
  const get=db.prepare('SELECT first FROM page_faults WHERE key=?'),put=db.prepare('INSERT INTO page_faults(key,first,at) VALUES (?,?,?) ON CONFLICT(key) DO UPDATE SET at=excluded.at')
  const trim=db.prepare('DELETE FROM page_faults WHERE key NOT IN (SELECT key FROM page_faults ORDER BY at DESC LIMIT '+keep+')')
  // Ten sendings at once and one a minute from an address (an office behind one), 60 new lines at once and one a minute in all.
  const per=new Map(),lines=bucket(60,1/60000),open=new Map()
  let known=null
  function tell(q){
    const {message,at,part,stage,version,first}=q.f,fresh=first===version
    log(fresh?'error':'warn','page-fault',{message,at,part,stage,version,...fresh?{new:true}:{since:first},count:q.count});q.count=0
  }
  return {
    // Null when the sending may be read, else the seconds to wait.
    admit(req,now=Date.now()){
      const ip=ipOf(req);let b=per.get(ip);if(!b)per.set(ip,b=bucket(10,1/60000))
      const w=b.wait(1,now);if(w)return Math.ceil(w/1000)
      b.take(1,now);return null
    },
    async take(o,now=Date.now()){
      if(!o||!Array.isArray(o.faults))return 0
      const v=await (known??=read().catch(e=>{known=null;throw e}))
      let n=0
      for(const raw of o.faults.slice(0,most)){
        const f=clean(raw,o.build,v);if(!f)continue
        n++
        const key=f.file+'|'+(f.part||'')+'|'+f.message,run=key+'|'+f.version,was=open.get(run)
        if(was){was.count+=f.count;if(now>=was.until){was.until=now+again;tell(was)}continue}
        if(lines.wait(1,now))continue
        lines.take(1,now)
        f.first=get.get(key)?.first||f.version;put.run(key,f.first,now);trim.run()
        const q={f,count:f.count,until:now+again};open.set(run,q);tell(q)
      }
      return n
    },
    // What was counted but not written yet; quiet ones are forgotten.
    sweep(now=Date.now()){
      for(const [k,q] of open)if(now>=q.until){if(q.count){q.until=now+again;tell(q)}else open.delete(k)} // one entry a version and message
      for(const [ip,b] of per)if(b.full(now))per.delete(ip)
    },
    close(){for(const q of open.values())if(q.count)tell(q);db.close()}
  }
}
