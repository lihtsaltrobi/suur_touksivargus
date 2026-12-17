// B893: a concert in the Rapla night club and a roaming street singer, without Three.js or the DOM.
// Both artists, their songs, words and tunes are invented for the game. Times are server seconds.
import {stops} from './rail.js'

// The Rapla night club from the Maa- ja Ruumiamet places (ööklubi, Kauba tn 2, Rapla).
export const clubId=156864
export const club={id:clubId,x:3859,z:48169,kind:'ooklubi',name:'Ööklubi Madhouse Raplas',type:'ööklubi'}

// Helmi Neoon, a synth-pop balladeer: B minor and D major, a slow kick, pads, an arpeggio and her voice.
export const artist={name:'Helmi Neoon',song:'Raplamaa tuled',bpm:84,color:'#7fd6ff',light:0x7fd6ff}
// Every hour at :45 by the shared clock, three minutes; the screen counts down from lead seconds before.
export const every=3600,offset=2700,seconds=180,lead=20
const chords={Bm:[59,62,66],G:[55,59,62],D:[57,62,66],A:[57,61,64]},roots={Bm:35,G:31,D:38,A:33}
// Eight-bar verse and chorus; the tune is [step, note, length in steps] per bar.
const parts={
  verse:{chords:['Bm','G','D','A'],tune:[
    [[0,66,4],[4,69,4],[8,71,6],[14,69,2]],[[0,67,4],[4,66,4],[8,64,8]],
    [[0,66,4],[4,69,4],[8,74,6],[14,73,2]],[[0,71,8],[8,69,8]]],
    lines:['Rongi tuled kaovad metsa','Kaks torni valvavad und','Rapla öö on soe ja vaikne','Ma jään, kuni koidab']},
  chorus:{chords:['G','D','A','Bm'],tune:[
    [[0,74,6],[6,74,2],[8,76,4],[12,74,4]],[[0,73,4],[4,71,4],[8,69,8]],
    [[0,69,4],[4,71,4],[8,73,4],[12,76,4]],[[0,74,12],[12,71,4]]],
    lines:['Hõõgu, hõõgu, neoonvalgus','Tantsi minuga hommikuni','Raplamaa tuled, ära kustu','Üks lugu veel, üks veel']}
}
// Two bars of intro, then verse and chorus in turn; the last bars are an outro without the voice.
export const barSeconds=4*60/artist.bpm,stepSeconds=barSeconds/16
const bars=Math.floor(seconds/barSeconds)
export function section(bar){
  if(bar<2||bar>=bars-2)return {name:'intro',part:parts.verse,i:((bar%4)+4)%4,voice:false}
  const b=bar-2,part=Math.floor(b/8)%2?parts.chorus:parts.verse
  return {name:part===parts.chorus?'chorus':'verse',part,i:b%4,voice:true,line:part.lines[Math.floor(b%8/2)]}
}
export function concertBeat(step){
  if(step<0)return []
  const k=step%16,bar=Math.floor(step/16),s=section(bar),c=s.part.chords[s.i],chord=chords[c],out=[]
  if(k===0||k===10)out.push({v:'kick',g:.55})
  if(k===4||k===12)out.push({v:'snare',g:.28})
  if(k%2===0)out.push({v:'hat',g:k%4?.03:.05})
  if(k===0)out.push({v:'pad',n:chord,d:16,g:.09})
  if(k===0||k===6||k===8||k===14)out.push({v:'bass',n:roots[c],d:2,g:.3})
  if(k%2===0&&s.name!=='intro'||k%4===0)out.push({v:'pluck',n:chord[(k/2)%3]+12,d:2,g:.05})
  if(s.voice)for(const [at,n,d] of s.part.tune[s.i])if(at===k)out.push({v:'voice',n,d,g:.16})
  return out
}
export const nextConcert=now=>Math.ceil((now-offset+.001)/every)*every+offset
const lastConcert=now=>Math.floor((now-offset)/every)*every+offset
// The concert at time now, from lead seconds before it until it ends; forced is a test start.
export function concert(now,forced){
  for(const start of [forced,lastConcert(now),nextConcert(now)])if(start!=null&&now>=start-lead&&now<start+seconds){
    const t=now-start,bar=Math.floor(t/barSeconds)
    return {start,t,live:t>=0,left:start+seconds-now,bar,line:t>=0?section(bar).line||'':''}
  }
  return null
}

// Rasmus Rändpill, a street singer with a guitar: a G major waltz, strummed, sung and whistled.
export const roamer={name:'Rasmus Rändpill',song:'Raudtee viib',bpm:108,color:'#ffb35c'}
export const roamSlot=1200,roamSeconds=120,hearing=30,tipRange=5
// Towns with a station square where he plays, beside the platform.
export const towns=['Tallinn','Tartu','Rapla','Elva','Narva','Viljandi','Rakvere','Valga']
export function spot(town){
  const s=stops.find(o=>o.name===town),d=8
  return s&&{x:s.x+d*Math.cos(s.a),z:s.z-d*Math.sin(s.a),town,label:s.label}
}
// Integer hash of a slot number, the same on every client.
export function mix(n){
  let h=Math.imul(n^0x5bd1e995,0x9e3779b1)>>>0
  h=Math.imul(h^h>>>15,0x85ebca6b)>>>0;h=Math.imul(h^h>>>13,0xc2b2ae35)>>>0
  return (h^h>>>16)>>>0
}
// Each round of slots visits every town once in a shuffled order; a round never starts where the last ended.
function shuffled(c){
  const a=towns.map((_,i)=>i)
  for(let i=a.length-1;i>0;i--){const j=mix(c*31+i)%(i+1);[a[i],a[j]]=[a[j],a[i]]}
  return a
}
export function townOf(k){
  const n=towns.length,c=Math.floor(k/n),a=shuffled(c)
  if(a[0]===shuffled(c-1)[n-1])[a[0],a[1]]=[a[1],a[0]]
  return a[k-c*n]
}
// Three times an hour, at a time in the slot that the hash picks, for two minutes.
export const roamStart=k=>k*roamSlot+60+mix(k*7+3)%(roamSlot-roamSeconds-120)
// Where and when the singer is at time now, or null; forced {town,start} is a test show.
export function roaming(now,forced){
  const k=Math.floor(now/roamSlot)
  const list=forced?[{...forced}]:[k-1,k].map(k=>({town:towns[townOf(k)],start:roamStart(k)}))
  for(const r of list)if(now>=r.start&&now<r.start+roamSeconds)return {...r,...spot(r.town),into:now-r.start,left:r.start+roamSeconds-now}
  return null
}
export function nextRoam(now){
  for(let k=Math.floor(now/roamSlot);;k++)if(roamStart(k)>now)return {town:towns[townOf(k)],start:roamStart(k)}
}
// Three beats to the bar: bass on one, a strum on two and three; the tune sung, then whistled.
const prog=['G','C','G','D','Em','C','D','G'],strums={G:[43,50,55,59,62,67],C:[48,52,55,60,64],D:[50,57,62,66],Em:[40,47,52,55,59,64]}
const waltz=[[[0,67,4],[4,71,4],[8,74,4]],[[0,76,8],[8,74,4]],[[0,71,4],[4,67,4],[8,71,4]],[[0,69,12]],
  [[0,71,4],[4,74,4],[8,76,4]],[[0,79,6],[6,76,2],[8,72,4]],[[0,74,4],[4,72,4],[8,69,4]],[[0,67,12]]]
export const roamLines=['Raudtee viib ja raudtee toob','Kübar maas ja kitarr käes','Iga jaam on mulle kodu','Viska münt ja laula kaasa']
export const roamStep=15/roamer.bpm,roamBar=12*roamStep
export function roamBeat(step){
  if(step<0)return []
  const k=step%12,bar=Math.floor(step/12),c=prog[bar%8],out=[],pass=Math.floor(bar/8)%3
  if(k===0)out.push({v:'pluck',n:strums[c][0],d:8,g:.22})
  if(k===4||k===8)out.push({v:'pluck',n:strums[c].slice(1),d:4,g:.1,strum:.014})
  if(bar>=2&&pass<2)for(const [at,n,d] of waltz[bar%8])if(at===k)out.push(pass?{v:'whistle',n:n+12,d,g:.07}:{v:'voice',n:n-12,d,g:.2})
  return out
}
export const roamLine=into=>{const bar=Math.floor(into/roamBar);return bar>=2&&Math.floor(bar/8)%3===0?roamLines[Math.floor(bar%8/2)]:'♪'}
// Loudness by distance: full beside him, gone at hearing metres.
export const roamLevel=d=>d>=hearing?0:Math.min(1,(1-d/hearing)**1.5*1.3)

// A tip from €1 to €5 goes into his hat (to nobody) and lifts the mood: a short sprint boost.
export const moodSeconds=20
export function tip(money,amount){
  const a=Math.max(1,Math.min(5,Math.floor(amount)))
  if(!(money>=a))return {ok:false,money,text:'Pole €'+a+' kübarasse visata'}
  return {ok:true,money:money-a,amount:a,text:'€'+a+' kübarasse · '+roamer.name+' noogutab · hea tuju (kiirem jooks '+moodSeconds+' s)'}
}
