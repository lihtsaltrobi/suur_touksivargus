// B2122: what the police know of whom they chase, and by that whether they know one again. Whoever saw it tells only what could be seen
// from where they stood: clothes and a car's colour from afar, the face from near and from the front, the number plate from behind.
// One set of rules for the page (known.js, police-sight.js) and the server, which keeps it (server/wanted.mjs).
import {appearance} from './appearance.js'
export const traits={
  face:{name:'Nägu',w:3,change:'Kata nägu. Pärast tegu ette pandud mask tuntud nägu ei kustuta.'},
  plate:{name:'Numbrimärk',w:3,change:'Jäta see auto maha.'},
  clothes:{name:'Riided',w:2,change:'Vaheta riided nurga taga, mitte politsei ees.'},
  car:{name:'Auto',w:2,change:'Võta teine auto või värvi see üle.'},
  weapon:{name:'Relv',w:1,change:'Pane relv ära.'},
  company:{name:'Kaaslased',w:1,change:'Mine kaaslastest lahku.'}
}
export const keys=Object.keys(traits)
export const sources={patrull:'politseinik nägi ise',tunnistaja:'tunnistaja rääkis',kaamera:'jäi kaamerasse',ohver:'ohver rääkis',toimik:'on sinu toimikus'}
export const MEMORY=10*60e3    // ms the police remember it after the chase is over
export const cameras=['robbery','shoplifting','burglary'] // crimes done where a camera hangs (chase.js crimes)
export const masked=q=>q?.profile?.mask===1
const shaded=q=>q?.profile?.gear===2
// How a player looks now: {trait: value}, '' for what is not there. o.plate: the car's own id, o.mates: friends of the brigade beside them.
export function looks(q,o={}){
  const a=appearance(q.profile,q.look)
  return {face:'mina',clothes:[a.model,a.fit.join('.'),a.fit.some((v,i)=>i%2&&v===0)?q.look&3:'',a.kit||0].join('/'),
    car:q.ride?q.ride+'/'+(q.color??''):'',plate:q.ride&&o.plate?String(o.plate):'',weapon:q.aim===true?'relv':'',company:o.mates>0?'koos':''}
}
// Metres from which a trait can be made out. front: how much one faces the one who looks, 1 straight at them, −1 the back; shut: in a closed car.
export function reach(k,q,front,shut){
  if(k==='face')return front<-.1||masked(q)?0:(shaded(q)?5:14)*(shut?.6:1)
  if(k==='clothes')return shut?9:55
  if(k==='plate')return Math.abs(front)>.45?20:0
  return k==='car'?55:35
}
// The traits one can see now from d metres.
export const visible=(q,now,{d,front=1,shut=false})=>keys.filter(k=>now[k]&&d<=reach(k,q,front,shut))
// What is known after somebody told the traits ks of one who looks like now.
export function learn(known,now,ks,by,at){
  let out=known
  for(const k of ks)if(Object.hasOwn(traits,k)&&now[k]&&Object.hasOwn(sources,by)&&known[k]?.v!==now[k])out={...out===known?{...known}:out,[k]:{v:now[k],by,at}}
  return out
}
export const any=known=>keys.some(k=>known[k])
export const fresh=(known,at)=>Object.fromEntries(Object.entries(known).filter(([k,e])=>Object.hasOwn(traits,k)&&at-e.at<MEMORY))
// Whether one who looks from there knows them again: what is seen and fits weighs against what is seen and does not. A mask and running
// away make anybody look twice. While nothing is known, whoever is there is taken for the one.
export function recognised(known,q,now,o){
  if(!any(known))return true
  let fits=0,not=0
  for(const k of visible(q,now,o))if(known[k]){if(known[k].v===now[k])fits+=traits[k].w;else not+=traits[k].w}
  if(o.d<=25&&!o.shut&&masked(q))fits+=2
  if(o.d<=25&&!o.shut&&o.run)fits+=2
  return fits>0&&fits>=not
}
// How much of what they know is still true, 0–1; a covered face is not seen, though they still know it.
export function share(known,q,now){
  let n=0,of=0
  for(const k of keys)if(known[k]){of+=traits[k].w;if(known[k].v===now[k]&&!(k==='face'&&(masked(q)||shaded(q))))n+=traits[k].w}
  return of?n/of:1
}
// The search runs down quicker for each thing that is no longer true, and ends in a moment when nothing is.
export const quicker=s=>s<=0?5:1+2*(1-s)
// While they know nothing at all there is hardly anybody to look for.
export const haste=(known,q,now)=>any(known)?quicker(share(known,q,now)):2
