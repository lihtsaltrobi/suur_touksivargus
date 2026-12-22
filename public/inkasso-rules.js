// B1596: Võlakotkas OÜ, a made-up debt collection firm, and its man Inkasso-Ilmar (inkasso.js). Polite, patient and a
// little menacing; he never hits anyone. When a loan from the phone's Pank is overdue (bank-rules.js lending, the
// server's account record), he turns up near the debtor and walks after them; reaching them, he asks the server for a
// visit (server/money.mjs dun), which decides what he takes. Pure rules, so node tests import them.
import {headingOf} from './facing.js'
export const collector={name:'Inkasso-Ilmar',firm:'Võlakotkas OÜ'}
export const lines={
  hello:'Tere, ma olen Ilmar Võlakotkast. Meil on väike jutt.',
  chase:['Ära jookse, see teeb asja ainult kallimaks.','Ma ei kiirusta. Mul on terve päev aega.','Laen on nagu bumerang. Ta tuleb alati tagasi.',
    'Võlakotkas lendab kõrgelt ja näeb kaugele.','Ma tahan ainult rääkida. Rahulikult.','Tähtaeg oli eile. Või täna. Igal juhul enne praegust.'],
  took:['Aitäh, väga mõistlik. Ma võtan selle kaasa.','Näed, nii lihtne see oligi.','Kviitung tuleb e-postiga. Või ei tule.','Kõik on ametlik. Peaaegu.'],
  car:'Raha pole? Siis võtan auto pandiks.',
  empty:'Taskud tühjad? Ma tulen varsti tagasi.',
  wait:'Ma jään siia lähedale. Mul on aega.',
  drive:'Ilmar parkis oma musta Põdramobiili ja tuleb jala järele.',
  bye:'Meeldiv koostööd teha.'
}
// Voiced with a man's voice (tools/voice-lines.mjs).
export const voiced=[lines.hello,...lines.chase,...lines.took,lines.car,lines.empty,lines.wait,lines.bye]
export const lineAt=(list,n)=>list[((n%list.length)+list.length)%list.length]
// Metres a second on foot (a walker is slower, a runner gets away for a while), how close counts as caught, where he
// turns up, and how far away he gives up walking and comes round in his car instead.
export const pace={walk:5.6,slow:1.6,reach:1.7,appear:28,lost:90,back:30,keep:3.5}
// One step of the chase: me {x,z} moves toward the target at speed for dt seconds, stopping `stop` metres short.
// Returns the distance left and the way he faces (a figure faces its -z).
export function chase(me,to,dt,speed,stop=0){
  const dx=to.x-me.x,dz=to.z-me.z,d=Math.hypot(dx,dz)
  if(d>stop&&d>1e-6){
    const k=Math.min(d-stop,speed*dt)/d
    me.x+=dx*k;me.z+=dz*k
    me.a=headingOf(dx,dz)
  }else if(d>1e-6)me.a=headingOf(dx,dz)
  return Math.hypot(to.x-me.x,to.z-me.z)
}
// Where he turns up: `metres` behind the player's facing (p.a is the way the player looks, a figure faces -z).
export function behind(q,metres){
  const a=Number.isFinite(q.a)?q.a:0
  return {x:q.x+Math.sin(a)*metres,z:q.z+Math.cos(a)*metres,a}
}
// What the toast says about a visit (dun: {cash, account, owed, done, car}).
export function told(d){
  const got=[d.cash?'€'+d.cash+' sularaha':'',d.account?'€'+d.account+' kontolt':''].filter(Boolean).join(' ja ')
  if(d.done)return collector.name+' võttis '+got+' · laen on tasutud'
  if(!got)return collector.name+': „'+(d.car?lines.car:lines.empty)+'“ · võlg €'+d.owed
  return collector.name+' võttis '+got+' · võlg veel €'+d.owed
}
// The phone's notes before and at the due time, once each per loan (from: the loan's start).
export function notice(l,now,seen){
  if(!l)return null
  const left=l.due-now
  if(left<=0&&seen.late!==l.from){seen.late=l.from;seen.warn=l.from;return '📱 Pank: laenu tähtaeg on möödas · €'+l.owed+' · '+collector.firm+' on teel'}
  if(left>0&&left<=30*60e3&&seen.warn!==l.from){seen.warn=l.from;return '📱 Pank: laenu tähtaeg '+Math.ceil(left/60e3)+' min pärast · võlg €'+l.owed}
  return null
}
