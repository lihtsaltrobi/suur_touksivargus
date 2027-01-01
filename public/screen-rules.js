// B2272: what may stand on the game screen, and which of it when there is more than fits (docs/ui/hud.md). Everything drawn over
// the game goes through show() of screen.js under one of these names; a name that is not here throws. The touch controls and what
// belongs to a thing in the world (the crosshair, frames, speech bubbles, flashes) are not counted.
// Pure: screen.js asks grant() eleven times a second, so it makes no garbage.
export const MOST=4
// name: [importance (the least number first), family]. Of a family one is shown at a time.
export const things={
  alert:[0,'notice'],     // an emergency alert of a player
  moment:[1],             // knocked out, KO, arrested
  window:[2,'window'],    // a dialog, the phone, answers to choose from, a table of cards
  map:[10],
  wanted:[12],            // the stars and what the police do
  low:[14,'vital'],       // health that is nearly gone (vital, when it is)
  talking:[16],           // one's own microphone is on
  panel:[18,'panel'],     // the instrument of what one does: a fishing line, a score, a lock
  card:[17,'panel'],      // its result
  aim:[19,'shots'],       // the rounds, while one aims
  prompt:[20],            // the yellow hint: on a phone it is a button
  notice:[22,'notice'],   // one message at a time (hud-rules.js notices)
  hint:[23],              // the yellow hint while a weapon is in the hand: it gives way to a message for its few seconds, not the weapon
  speech:[24,'speech'],   // what somebody says to the player: a mission, the co-driver, the captain
  vital:[21,'vital'],     // health and the vest, when they change: before any message
  shots:[22.5,'shots'],   // B2289: the weapon in the hand and its rounds: all the time on foot and in a shooting game, at the wheel when they change
  // One line of what one is doing; the others wait in the menu.
  mission:[30,'task'],crew:[31,'task'],event:[32,'task'],ride:[33,'task'],goal:[34,'task'],favour:[35,'task'],care:[36,'task'],pet:[37,'task'],plates:[37.5,'task'],
  way:[37.7,'task'],      // B2429: the place chosen on the map: its sign, an arrow, how far
  speed:[21.5],           // while one moves
  kept:[38,'shots'],      // B2289: the same at the wheel or in a seat: under the speed and what one is doing
  purse:[42],             // the money, when it changes or something costs
  breath:[44],
  offer:[46,'task'],      // work nobody asked for
  menu:[50],              // ☰ while the mouse is free or something waits; on a phone it is a button
  update:[52]             // the game has a new version
}
export const LOW=35 // health
// Under a window that stops the player only this comes through.
export const over=new Set(['alert','moment','window','talking','notice','vital','low','purse'])
// list: [{name,rank,family,want}]. Fills `out` with what is shown, the most important first.
export function grant(list,out,{most=MOST,modal=false}={}){
  out.length=0
  for(let i=0;i<list.length;i++){
    const t=list[i];if(!t.want||modal&&!over.has(t.name))continue
    let at=-1;for(let j=0;j<out.length;j++)if(out[j].family===t.family){at=j;break}
    if(at>=0){if(out[at].rank<=t.rank)continue;for(let j=at;j<out.length-1;j++)out[j]=out[j+1];out.length--}
    let j=out.length;out.length++
    for(;j>0&&out[j-1].rank>t.rank;j--)out[j]=out[j-1]
    out[j]=t
  }
  if(out.length>most)out.length=most
  return out
}
// Whether one more of this importance would be shown beside those.
export function fits(out,rank,family,most=MOST){
  let before=0
  for(let i=0;i<out.length;i++){if(out[i].family===family)return out[i].rank>=rank;if(out[i].rank<rank)before++}
  return before<most
}
// Something that is worth a look for a while after it changed: moved(value, now) → whether it still is. by: how much of a
// change counts (a slow healing does not, a blow does); the first value is no change.
export function fresh(seconds=5,by=null){
  let last,until=-1
  return (v,now)=>{
    if(last===undefined){last=v;return false}
    if(by?by(v,last):v!==last){until=now+seconds;last=v}
    else if(by&&v>last)last=v
    return now<until
  }
}
export const blow=(v,last)=>v<last-.5||v>last+4.5
// The size of the letters: a television is looked at from three metres.
export const sizes=[['auto','Automaatne'],['small','Tavaline'],['tv','Suur · teler']]
export const big=(choice,{pad=false,xbox=false,touch=false}={})=>choice==='tv'||choice!=='small'&&!touch&&(pad||xbox)
// What a player must see in each situation (the table of docs/ui/hud.md), for the tests: all of it fits when all else asks too.
export const must={
  foot:['map'],drive:['map','speed'],seat:['map','ride'],fight:['map','low','aim'],armed:['map','shots'],armedDrive:['map','speed','kept'],wanted:['map','wanted'],
  mission:['map','speech','mission'],game:['goal'],indoors:['prompt'],window:['window']
}
