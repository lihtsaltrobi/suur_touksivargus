import {frame} from '../../venues.js'
// B934: Elva hiphopifestival. Its stage, clock, acts, beats and the shared hype, without Three.js.

// The stage stands on the grass of the station square west of the Elva station house (OSM ways
// 1070841626, 1070841634 and 1070841641, landuse=grass with paved paths between them, inside the
// station's service loop; © OpenStreetMap contributors, ODbL 1.0, retrieved 2026-12-17). Its back is
// to the loop road, its front (+z) faces north over the round bed in the middle of the square.
export const stage=frame(100570.5,132909.5,Math.PI)
export const marker=stage.world(0,8)
export const deck={wide:10,deep:5,high:1.2}
// The crowd stands in front of the stage; past this distance from it a player has walked away.
export const crowdZone={x:0,z:8,r:9},away=22

// Original acts written for the game; names, words and beats are invented.
export const acts=[
  {name:'MC Rabarber',bpm:88,color:'#ff3d7f',light:0xff3d7f,crew:1,
    kick:'x.....x...x.....',snare:'....x.......x...',hat:'x.x.x.x.x.x.x.x.',roots:[36,36,39,34],chord:[0,3,7],
    lines:['Elva, käed üles!','Rong tõi mu siia','Männid kõiguvad bassi peal','Rabarber on hapu, beat on magus']},
  {name:'Verevi Vennad',bpm:94,color:'#3fd0ff',light:0x3fd0ff,crew:2,
    kick:'x..x......x..x..',snare:'....x..x....x...',hat:'xxx.xxx.xxx.xxx.',roots:[38,41,36,33],chord:[0,4,7],
    lines:['Järve ääres, jalad liivas','Kaks venda, üks mikker','Vasak, parem, hüppa!','Verevi vesi keeb']},
  {name:'Kõrkjas & Kaarna',bpm:100,color:'#ffd23f',light:0xffd23f,crew:2,
    kick:'x.......x.x.....',snare:'........x.......',hat:'xxxxxxxxxxxxxxxx',roots:[33,33,31,29],chord:[0,3,7,10],
    lines:['Kaarnad laulavad katusel','Öö on noor ja Elva ärkab','Kõik koos, kõrkjad kõrgel','Viimane lugu, viimane hüpe']},
]
// B968: every quarter of an hour by the clock all players share, at :08, :23, :38 and :53, so clear of the song festivals
// (:00 and :30), Kevadtuli's burning (:31–:37) and the Rapla club (:45): three acts of 80 s each.
export const every=900,offset=480,actSeconds=80,showSeconds=acts.length*actSeconds,lead=10
export const nextShow=now=>Math.ceil((now-offset+.001)/every)*every+offset
const lastShow=now=>Math.floor((now-offset)/every)*every+offset
// The show at time now (s), from a few seconds before its start until it ends; forced is a test start.
export function show(now,forced){
  for(const start of [forced,lastShow(now),nextShow(now)])if(start!=null&&now>=start-lead&&now<start+showSeconds)return at(now,start)
  return null
}
export function at(now,start){
  const t=now-start,i=Math.max(0,Math.min(acts.length-1,Math.floor(t/actSeconds))),from=start+i*actSeconds
  return {start,t,i,act:acts[i],from,into:now-from,left:start+showSeconds-now,live:t>=0}
}
// Beats since the act began, and the words on the screen: a line every two bars.
export const beatOf=(s)=>Math.max(0,s.into)*s.act.bpm/60
export const line=s=>s.live?s.act.lines[Math.floor(beatOf(s)/8)%s.act.lines.length]:''

// Sixteenth steps: kick, snare, hats, a sub bass on the kicks and a chord stab once a bar.
export const stepSeconds=act=>15/act.bpm
export function beat(act,step){
  const k=step%16,bar=Math.floor(step/16)%4,out=[],root=act.roots[bar]
  if(act.kick[k]==='x')out.push({v:'kick',g:.9},{v:'bass',n:root,g:.32})
  if(act.snare[k]==='x')out.push({v:'snare',g:.5})
  if(act.hat[k]==='x')out.push({v:'hat',g:k%4?.07:.12})
  if(k===0||k===10&&bar%2)out.push({v:'keys',n:act.chord.map(c=>root+24+c),g:.08})
  return out
}

// Hands up on the beat: within a fifth of a beat, once a beat. Returns true for a good one. B968: a row of good beats
// counts double from the eighth on; a miss breaks the row and takes hype, so hammering F brings the hype down.
export const slack=.2,streak=8,costs=3,most=70
export function tap(s,into,bpm){
  const b=into*bpm/60,n=Math.round(b),ok=into>=0&&Math.abs(b-n)<slack&&n!==s.beat
  if(ok){s.beat=n;s.row++;s.points=Math.min(most,s.points+(s.row>=streak?2:1))}
  else{s.miss++;s.row=0;s.points=Math.max(0,s.points-costs)}
  return ok
}
export const fresh=()=>({beat:-1,points:0,miss:0,row:0})
// The hype everyone in the crowd shares: all good beats of the show against a goal that grows with the crowd.
export const hype=(points,crowd)=>Math.max(0,Math.min(100,Math.round(100*points/(40+30*Math.max(1,crowd)))))
export const verdict=h=>h>=80?'Elva põleb!':h>=50?'Elva kõigub':h>=25?'Pead nõksuvad':'Vaikne publik'
export const resultText=(h,crowd)=>'Elva hiphopifestival läbi · hype '+h+' % · '+verdict(h)+' · rahvast '+crowd

// When players in Elva or at a station hear about it, in seconds before the start.
export const calls=[180,30]
// At a station elsewhere only the first show of the hour is called; in Elva and at the stage every one.
export const calledAfar=start=>start%3600===offset
export const callText=s=>'Elva hiphopifestival algab '+(s>=60?Math.round(s/60)+' min':s+' s')+' pärast Elva jaama ees · rong viib kohale · kaardil ♬ (M)'
// Hours and minutes in Tallinn for the screen between shows.
export const clock=seconds=>new Date(seconds*1000).toLocaleTimeString('et-EE',{timeZone:'Europe/Tallinn',hour:'2-digit',minute:'2-digit'})
