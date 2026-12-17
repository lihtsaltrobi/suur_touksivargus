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
// Only the maker of the graphics card, or that there is none: then the processor draws, which is far too slow.
export function card(name){
  const s=String(name||'').toLowerCase()
  if(/swiftshader|llvmpipe|software|basic render/.test(s))return 'tarkvara'
  return ['nvidia','intel','apple','adreno','mali'].find(k=>s.includes(k))||(/amd|radeon/.test(s)?'amd':s?'muu':'teadmata')
}
const cards=['tarkvara','nvidia','intel','apple','adreno','mali','amd','muu','teadmata']
// Field: [smallest, largest]. Anything else in a report is dropped.
const limits={fps:[0,400],ms:[0,1000],slow:[0,1000],worst:[0,1000],long:[0,600],cpu:[0,1000],sharp:[0,4],w:[0,9000],h:[0,9000],dpr:[0,8],
  calls:[0,1e5],tri:[0,1e8],tex:[0,1e5],geo:[0,1e6],heap:[0,1e5],cores:[0,512],near:[0,64],x:[-3e5,3e5],z:[-3e5,3e5],lost:[0,1]}
export function clean(report){
  if(!report||typeof report!=='object')return null
  const out={}
  for(const [k,[min,max]] of Object.entries(limits)){const v=report[k];if(Number.isFinite(v)&&v>=min&&v<=max)out[k]=Math.round(v*10)/10}
  if(cards.includes(report.card))out.card=report.card
  return out.fps===undefined&&!out.lost?null:out
}
