// B1917: the bag a dead player leaves where they fell. Pure rules shared by the server (server/bags.mjs), the page
// (bags.js) and the tests. What is in a bag has already left its owner (the cash from the server's purse, the rounds
// from the gear record), so whoever opens it gets only what the owner lost; whatever is not taken goes back.
// Never in a bag: the bank account, the home, vehicles, guns, the drone, the starting cash and the starting rounds.
import {weapons,grenade,drone} from './weapons.js'

export const bag={
  share:.25,most:300,least:5, // of the cash in hand; the most and the least euros in one bag
  keep:250,                   // the starting cash (money.mjs start) stays, so new accounts bring no money to loot
  half:.5,again:3600e3,       // each bag of the same owner lost within the last hour halves the next one
  hour:600,                   // the most euros one looter gets out of others' bags in an hour
  life:240e3,open:3,          // ms a bag lies there; the most bags of one owner at a time
  rest:10e3,                  // ms after a death in which a second report of it is the same death (a reconnect)
  reach:2.4,slack:1.4,up:2.5, // metres to the bag, more on the server for lag; metres up or down
  rounds:90,grenades:2,bombs:2 // the starting pistol rounds that stay; the most grenades and drone bombs in one bag
}
export const none=()=>({rounds:weapons.map(()=>0),grenades:0,bombs:0})
export const empty=t=>!t||!t.grenades&&!t.bombs&&!t.rounds.some(n=>n>0)
// lost: how many of this owner's bags others have taken or may still take, from the last hour.
export const share=(lost,part)=>part*bag.half**Math.max(0,lost)
export function cashIn(cash,owed=0,lost=0){
  const c=Math.floor(Number(cash)),debt=Math.max(0,Math.ceil(Number(owed)||0))
  if(!Number.isFinite(c))return 0
  const n=Math.floor(Math.min(bag.most*bag.half**lost,c*share(lost,bag.share),c-bag.keep-debt))
  return n>=bag.least?n:0
}
// Half of the loose things, at most a pack of rounds a gun.
export function thingsIn(g,lost=0){
  const t=none(),part=share(lost,.5)
  if(!g)return t
  weapons.forEach((w,i)=>{const n=i?g.owned.includes(i)?g.rounds[i]:0:Math.max(0,g.ammo-bag.rounds);t.rounds[i]=Math.min(w.pack,Math.floor(n*part))})
  t.grenades=Math.min(bag.grenades,Math.round(g.grenades*part))
  t.bombs=Math.min(bag.bombs,Math.round(g.bombs*part))
  return t
}
const copy=g=>({...g,owned:[...g.owned],rounds:[...g.rounds]})
export function without(g,t){
  const o=copy(g)
  t.rounds.forEach((n,i)=>{if(i)o.rounds[i]=Math.max(0,o.rounds[i]-n);else o.ammo=Math.max(0,o.ammo-n)})
  o.grenades=Math.max(0,o.grenades-t.grenades);o.bombs=Math.max(0,o.bombs-t.bombs)
  return o
}
// {gear, got, left}: rounds only for guns one has, grenades and bombs up to what one may carry.
export function withThings(g,t){
  const o=copy(g),got=none(),left=none()
  t.rounds.forEach((n,i)=>{
    if(i&&!o.owned.includes(i)){left.rounds[i]=n;return}
    if(i)o.rounds[i]+=n;else o.ammo+=n
    got.rounds[i]=n
  })
  for(const [k,room] of [['grenades',grenade.max-o.grenades],['bombs',o.drone?drone.max-o.bombs:0]]){
    got[k]=Math.min(t[k],Math.max(0,room));left[k]=t[k]-got[k];o[k]+=got[k]
  }
  return {gear:o,got,left}
}
// A thing that comes over the wire, or none().
export function cleanThings(t){
  const n=v=>Number.isSafeInteger(v)&&v>0&&v<1000?v:0,o=none()
  if(!t||typeof t!=='object')return o
  if(Array.isArray(t.rounds))o.rounds=o.rounds.map((_,i)=>n(t.rounds[i]))
  o.grenades=n(t.grenades);o.bombs=n(t.bombs)
  return o
}
// Does this death leave a bag? Everywhere in the city where one can walk up to it: shot, beaten, run over or fallen.
// Not in peaceful mode, and not in the water, the air or a bus: nobody could reach it there, so nothing is lost.
export const leaves=p=>p.room==='city'&&!p.chill&&!p.swimming&&!p.ride&&!p.seat&&!p.bus&&!p.heli&&!p.boat&&!p.glide&&
  [p.x,p.y,p.z].every(Number.isFinite)
// Why p may not open bag b (mine: it is p's own), or 'ok'. A peaceful player may only take back what is theirs.
export function mayTake(p,b,mine,slack=bag.slack){
  if(p.room!=='city'||p.dead>0||p.health===0)return 'down'
  if(p.chill&&!mine)return 'calm'
  if(p.ride||p.seat||p.bus||p.heli||p.boat||p.glide||p.swimming||p.carry)return 'foot'
  if(!(Math.hypot(b.x-p.x,b.z-p.z)<=bag.reach+slack&&Math.abs(b.y-p.y)<=bag.up+slack))return 'far'
  return 'ok'
}
// ---- Words.
const many=(n,one,more)=>n+' '+(n===1?one:more)
export function listed(n,t){
  const out=[],shots=t?.rounds.reduce((a,b)=>a+b,0)||0
  if(n>0)out.push('€'+n)
  if(shots)out.push(many(shots,'padrun','padrunit'))
  if(t?.grenades)out.push(many(t.grenades,'granaat','granaati'))
  if(t?.bombs)out.push(many(t.bombs,'droonipomm','droonipommi'))
  return out.join(', ')
}
export const words={
  mine:'Võta oma kott',other:name=>'Võta kott · '+name,tag:name=>'Kott · '+name,own:'Sinu kott',
  left:list=>'Su kott jäi maha: '+list+' · '+Math.round(bag.life/60000)+' min',
  got:(name,list)=>'Kotis oli '+list+' · '+name,back:list=>'Kott käes: '+list,
  lost:(name,list)=>name+' võttis su kotist: '+list,home:list=>'Kotti ei leitud, asjad on tagasi: '+list,
  gone:'Kott on juba võetud',far:'Liiga kaugel',calm:'Rahulikus režiimis võõrast kotti ei võta · P',foot:'Kotti saab võtta jalgsi',
  down:'Praegu ei saa',full:'Rohkem sa praegu võtta ei saa',wait:'Oota hetk',purse:'Rahakott pole veel valmis'
}
