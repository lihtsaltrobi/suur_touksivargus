// B1385: how smoothly the game runs for the people who play it. Numbers only: no name, no address, no computer
// name. Rules shared by the browser (pace.js) and the server (server/msg/pace.mjs).
export const every=60000,kept=300
// times: how long each frame of the last minute took, in milliseconds. Frames over a second are a tab left
// alone or a computer put to sleep, not a slow game.
export function summary(times){
  const list=Float32Array.from([...times].filter(ms=>ms>0&&ms<1000)).sort(),n=list.length
  if(n<30)return null
  const at=f=>Math.round(list[Math.min(n-1,Math.floor(n*f))]*10)/10
  let sum=0,long=0
  for(const ms of list){sum+=ms;if(ms>100)long++}
  return {fps:Math.round(n*1000/sum),ms:at(.5),slow:at(.95),worst:Math.round(list[n-1]),long}
}
// B1837: the frames the game itself worked on for over a second: froze (how many), lag (the longest of all, ms) and made (how
// many shader programs were made in that one). summary() leaves them out, as it cannot tell them from a tab left alone; the
// time spent inside the frame can.
export function freezes(){
  let froze=0,lag=0,made=0
  return {
    add(ms,programs){if(ms>1000)froze++;if(ms>lag){lag=ms;made=Math.max(0,programs)}},
    take(){const out={froze,lag:Math.min(60000,Math.round(lag)),made};froze=lag=made=0;return out},
  }
}
// Only the maker of the graphics card, or that there is none: then the processor draws, which is far too slow.
export function card(name){
  const s=String(name||'').toLowerCase()
  if(/swiftshader|llvmpipe|software|basic render/.test(s))return 'tarkvara'
  return ['nvidia','intel','apple','adreno','mali'].find(k=>s.includes(k))||(/amd|radeon/.test(s)?'amd':s?'muu':'teadmata')
}
const cards=['tarkvara','nvidia','intel','apple','adreno','mali','amd','muu','teadmata']
// Field: [smallest, largest]. Anything else in a report is dropped.
const limits={fps:[0,400],ms:[0,1000],slow:[0,1000],worst:[0,1000],long:[0,600],cpu:[0,1000],sharp:[0,4],w:[0,9000],h:[0,9000],dpr:[0,8],
  froze:[0,600],lag:[0,60000],made:[0,1000],calls:[0,1e5],tri:[0,1e8],tex:[0,1e5],geo:[0,1e6],heap:[0,1e5],cores:[0,512],near:[0,64],x:[-3e5,3e5],z:[-3e5,3e5],room:[0,1],gpu:[0,3],bad:[0,1e4],plain:[0,36000],passed:[0,7200],lost:[0,1]} // gpu: 3 drawn by our own renderer on WebGL2, 2 on WebGPU, 1 by three.js's on WebGPU, 0 with WebGL; bad: how many of our own renderer's programs the card refused
export function clean(report){
  if(!report||typeof report!=='object')return null
  const out={}
  for(const [k,[min,max]] of Object.entries(limits)){const v=report[k];if(Number.isFinite(v)&&v>=min&&v<=max)out[k]=Math.round(v*10)/10}
  if(cards.includes(report.card))out.card=report.card
  if(typeof report.build==='string'&&/^[\w.-]{1,40}$/.test(report.build))out.build=report.build.slice(0,7) // the page's own version
  return out.fps===undefined&&!out.lost?null:out
}
