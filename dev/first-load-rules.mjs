// B1984: the numbers of dev/first-load.mjs from what its page wrote down. Pure, so node tests can ask.
const s=ms=>Math.round(ms/100)/10,median=list=>{const a=list.filter(Number.isFinite).sort((p,q)=>p-q);return a.length?a.length%2?a[a.length>>1]:(a[a.length/2-1]+a[a.length/2])/2:NaN}
export {median}
// Where the time from opening the page to the lift goes, in seconds, one after another:
//   form   the page, its modules and fonts, until the welcome screen can be used
//   think  at the welcome screen
//   data   from joining until the last of the nine tiles has its map and ground
//   build  from there until all nine stand
//   programs  all stand, nothing is drawn yet: the screen waits for the first picture's shader programs
//   first  from there, the first pictures under the screen, until it lifts
export function phases(L){
  const nine=Object.values(L.tiles).filter(t=>t.built),core=Math.max(L.join,...nine.map(t=>t.core)),stood=Math.min(L.lift,Math.max(core,...nine.map(t=>t.built)))
  // The game's own note of the wait: ready is when all was there, counted from when the screen came.
  const log=L.log?.[0],ready=Math.max(stood,log?.ready?L.lift-log.ms+log.ready:L.lift)
  return {form:s(L.form),think:s(L.join-L.form),data:s(core-L.join),build:s(stood-core),programs:s(ready-stood),first:s(L.lift-ready),wait:s(L.lift-L.join),total:s(L.lift),tiles:nine.length,links:L.linksAtLift}
}
// The play after the lift: the longest frame, the time lost in frames of over 50 ms and how many of over 100 ms, for the
// first span ms. Also how often a thing was left out of a picture for want of its program (late, patient.js).
export function frames(L,span=20000){
  const list=L.gaps.filter(([t,d])=>t+d>L.lift&&t<L.lift+span).map(([,d])=>d)
  return {worst:Math.round(Math.max(0,...list)),lost:Math.round(list.reduce((a,d)=>a+Math.max(0,d-50),0)),over100:list.filter(d=>d>100).length,fps:Math.round((L.after||0)/(span/1000)),late:L.late||0}
}
const columns=['form','data','build','programs','first','wait','total','tiles','links','worst','lost','over100','fps','late','heap','page','gpu','errors']
// One line per row, or per copy, place and cache the median and the spread of its runs.
export function table(rows,sum=false){
  const key=r=>[r.root,r.place,r.cache].join(' '),head=['',...columns].map((c,i)=>i?c.padStart(sum?16:9):c.padEnd(36)).join('')
  const round=v=>Math.abs(v)>=100?Math.round(v):Math.round(v*10)/10
  const line=(name,f)=>name.padEnd(36)+columns.map(c=>f(c).padStart(sum?16:9)).join('')
  if(!sum)return head+'\n'+rows.map(r=>line(key(r)+' '+r.run,c=>String(round(r[c])))).join('\n')
  return head+'\n'+[...new Set(rows.map(key))].map(k=>{const own=rows.filter(r=>key(r)===k);return line(k+' ×'+own.length,c=>{const v=own.map(r=>r[c]);return round(median(v))+' ('+round(Math.min(...v))+'–'+round(Math.max(...v))+')'})}).join('\n')
}
