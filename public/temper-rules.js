// B1182 (M114): each passer-by has a temper of its own, by its id, and short feelings that show. Calm ones just go
// on; timid ones run from further off and cry out; bold ones run only when it is close and shout back instead;
// grumpy ones grumble at a noise and at a player standing in their way, whom the others pass with a word too; cheerful ones wave and greet the player whose
// eye they meet. A feeling lasts a few seconds and shows as a pose: hands to the chest in fear, a fist shaken in
// anger, a wave in joy. Pure rules for temper.js and startle.js.
import {kinds} from './startle-rules.js'
import {toward,linearRate} from './frame-rules.js'

// share: of the passers-by; run, look: how far it hears a shot or blast, times startle-rules.js kinds.
export const tempers={
  calm:{share:.4,run:1,look:1},
  timid:{share:.2,run:1.4,look:1.2},
  bold:{share:.15,run:.45,look:1},
  grumpy:{share:.15,run:.9,look:1},
  cheerful:{share:.1,run:1,look:1}}
// FNV-1a, then mixed, so ids that differ only at the end still spread evenly.
const hash=s=>{
  let n=2166136261
  for(const c of String(s))n=Math.imul(n^c.charCodeAt(0),16777619)>>>0
  n=Math.imul(n^n>>>16,0x85ebca6b);n=Math.imul(n^n>>>13,0xc2b2ae35);return ((n^n>>>16)>>>0)/4294967296
}
// Whether walker state o is meeting the player's eye now (eye-contact-rules.js contact, kept by eyes.js).
export const meeting=c=>!!c&&c.at!=null&&!c.done
export function temper(id){
  let r=hash('temper:'+id)
  for(const [k,t] of Object.entries(tempers)){if(r<t.share)return k;r-=t.share}
  return 'calm'
}
// What a walker of temper t does at d metres from a noise of kind: 'run', 'look' or null (startle-rules.js heed).
export function heedBy(kind,d,t){
  const k=kinds[kind],m=tempers[t]||tempers.calm
  return !k||!(d>=0)?null:d<k.run*m.run?'run':d<k.look*m.look?'look':null
}
// The feeling a startle (act on kind) stirs: fear in the timid ones who run, anger in bold and grumpy ones who look.
export function stirred(t,act,kind){
  if(act==='run')return t==='timid'||t==='cheerful'?'fear':null
  if(act==='look')return t==='bold'||t==='grumpy'&&kind!=='fight'?'anger':null
  return null
}
// Seconds a feeling shows, and what it says when it starts (one of them, by the walker's id).
export const last={fear:3.5,anger:2.4,joy:1.8}
export const lines={
  fear:['Appi!','Oi ei!'],
  anger:{bold:['Hei, lõpeta ära!','Mis sa teed?'],grumpy:['Mis lärm see on?','Rahu siin!']},
  fight:['Lõpetage ära!'],
  joy:['Tere!','Tervist!','Head päeva!'],
  way:{grumpy:'Vaata ette!',timid:'Vabandust…',cheerful:'Lubage mööda!',bold:'Tee teed!',calm:null}}
export function line(feel,t,id,kind){
  const l=feel==='anger'&&kind==='fight'?lines.fight:feel==='anger'?lines.anger[t]:lines[feel]
  return l?.length?l[Math.floor(hash('line:'+id)*l.length)]:null
}
// How a feeling at seconds since its start shows on joints j (person-art: arms[0] left, arms[1] right; + x is
// forward for a limb, - for the torso, - z lifts the left arm out to the side). The left arm, as the right one
// often carries something (B1197 roles).
export function pose(feel,j,since){
  if(!j?.arms)return
  if(feel==='fear'){
    for(let i=0;i<2;i++){j.arms[i]?.rotation.set(1.05,0,i?-.3:.3);j.forearms[i]?.rotation.set(1.9,0,0)}
    if(j.body)j.body.rotation.x-=.12
  }else if(feel==='anger'){
    j.arms[0]?.rotation.set(2.4+.22*Math.sin(since*17),0,-.15);j.forearms[0]?.rotation.set(1,0,0)
  }else if(feel==='joy'){
    j.arms[0]?.rotation.set(0,0,-2.55-.3*Math.sin(since*11));j.forearms[0]?.rotation.set(0,0,0)
  }
}
// When a walker may greet the player again, or speak to one in its way again (seconds); squeeze: how close it
// passes a player standing still (under still m/s), for crowd seconds, before it says so.
export const greetAgain=120,wayAgain=30,greetNear=7,squeeze=1,still=.5,crowd=.4
// The player's speed, eased over about a third of a second, from its moves (m/s); a jump faster than warp m/s is a
// teleport (a respawn, a door), not a run.
// B1636: at the rate of the old min(1,dt*3) at 60 Hz, alike at any frame rate.
export const warp=12
const easing=linearRate(3)
export const paced=(was,moved,dt)=>!(dt>0)?was:moved/dt>warp?0:was+(moved/dt-was)*toward(easing,dt)
