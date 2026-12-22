// The pure parts of dev/live.mjs (the browser that stays open) for node tests: its command line, the camera's way
// along a path, and how a piece of page code is wrapped. See docs/screenshots.md.
import {parseArgs} from './shots-rules.mjs'

export const commands={open:0,go:0,shot:1,eval:1,drive:1,reload:0,status:0,close:0,serve:0} // how many loose words each takes
const own={url:1,path:1,speed:1,every:1,eye:1,file:1,player:1,side:1,timeout:1,idle:1}
export const idleMinutes=20
const positive=(v,k,max)=>{const n=Number(v);if(!(n>0&&n<=max))throw Error(`--${k}: a number over 0, at most ${max}`);return n}

// argv (without node and the script) to {cmd,word,...own flags,given,...the flags of dev/shots.mjs}. `given` names the
// flags really written, so a command keeps the open page's time and weather unless it is told otherwise.
export function parseLive(argv){
  const [cmd,...rest]=argv
  if(!(cmd in commands))throw Error('first a command: '+Object.keys(commands).filter(c=>c!=='serve').join(', '))
  const mine={},pass=[],given=[];let word=null
  for(let i=0;i<rest.length;i++){
    const a=rest[i]
    if(!a.startsWith('--')){
      if(word!==null||!commands[cmd])throw Error('unexpected argument '+a)
      word=a;continue
    }
    const eq=a.indexOf('='),k=a.slice(2,eq<0?undefined:eq);given.push(k)
    if(own[k]){const v=eq<0?rest[++i]:a.slice(eq+1);if(v===undefined)throw Error('--'+k+' needs a value');mine[k]=v;continue}
    pass.push(a)
    // A value of a shots flag goes along with it; a switch has none.
    if(eq<0&&i+1<rest.length&&!['hud','no-freeze','swiftshader'].includes(k))pass.push(rest[++i])
  }
  const o={...parseArgs(pass),...mine,cmd,word,given}
  if(cmd==='eval'&&(word===null)===(o.file==null))throw Error('eval "code", or eval --file code.js')
  if((cmd==='open'||cmd==='serve')&&!o.url)throw Error(cmd+' --url http://127.0.0.1:PORT (your DEBUG=1 server)')
  if(cmd==='shot'&&word!==null&&!/^[\w.-]{1,40}$/.test(word))throw Error('shot name: letters, digits, . _ - only')
  if(cmd==='drive'&&word!==null&&!/^[\w.-]{1,40}$/.test(word))throw Error('drive name: letters, digits, . _ - only')
  if(cmd==='drive'){
    if(!o.path)throw Error('drive --path "x,z x,z ..." [--speed 14] [--every 0.5]')
    o.path=parsePath(o.path)
  }
  o.speed=positive(o.speed??14,'speed',100);o.every=positive(o.every??.5,'every',60);o.eye=positive(o.eye??3,'eye',500)
  o.timeout=positive(o.timeout??180,'timeout',280);o.idle=positive(o.idle??idleMinutes,'idle',240)
  if(o.player!=null){const v=String(o.player).split(',').map(Number);if(v.length<2||v.length>3||!v.every(Number.isFinite))throw Error('--player x,z[,heading]');o.player=v}
  if(o.side!=null&&!['before','after'].includes(o.side))throw Error('--side before|after')
  const places=[o.spots.length>0,o.at!=null,o.cam!=null,o.player!=null].filter(Boolean).length
  if(places>1)throw Error('one place: --spots, --at, --cam or --player')
  if(cmd==='go'&&!places)throw Error('go needs --spots name, --at, --cam or --player')
  return {...o,place:places===1}
}
export function parsePath(text){
  const pts=String(text).trim().split(/[\s;]+/).map(p=>p.split(',').map(Number))
  if(pts.length<2||pts.some(p=>p.length!==2||!p.every(Number.isFinite)))throw Error('--path: at least two points, "x,z x,z ..."')
  return pts
}
export const pathLength=pts=>pts.slice(1).reduce((s,[x,z],i)=>s+Math.hypot(x-pts[i][0],z-pts[i][1]),0)
// The page code of eval: an expression gives its value, anything else is the body of an async function.
export function wrap(code,isExpression){
  const src=String(code).trim().replace(/;+\s*$/,'')
  return isExpression(`(async()=>(\n${src}\n))`)?`(async()=>(\n${src}\n))()`:`(async()=>{\n${code}\n})()`
}
