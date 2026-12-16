// Typed cheat codes. Their letters double as game keys (H opens the controls, E
// leaves the car, M opens the map, O the phone), so a code holds them back while it is typed.
export const HESOYAM='hesoyam',MOTHERLODE='motherlode'
const PAUSE=500

// codes maps each word to what it does. take(letter, replay) returns true when the key
// belongs to a code being typed and the game must ignore it. Every prefix of every word
// is known, so letters are held for as long as some code can still follow. A lone first
// letter is replayed once the pause or the next key shows it was not a code.
export function watchCheats(codes,later=setTimeout,cancel=clearTimeout){
  const words=Object.keys(codes),prefixes=new Set(words.flatMap(w=>[...w].map((_,i)=>w.slice(0,i+1))))
  let typed='',timer=null,first=null
  const reset=()=>{cancel(timer);typed='';first=null}
  function replayFirst(){
    const replay=typed.length===1&&first
    reset()
    if(replay)replay()
  }
  return function take(letter,replay){
    if(!prefixes.has(typed+letter)){
      replayFirst()
      if(!prefixes.has(letter))return false
    }
    cancel(timer)
    if(!typed)first=replay
    typed+=letter
    if(codes[typed]){const word=typed;reset();codes[word]();return true}
    timer=typed.length===1?later(replayFirst,PAUSE):later(reset,PAUSE*3)
    return true
  }
}
// HESOYAM: full health, 250 000 € and a repaired vehicle when the player sits in one.
export function applyCheat(stats,p){
  stats.health=100
  stats.money+=250000
  // B872: the repair also pumps up shot tyres.
  if(p.ride)p.wear=p.tyres=0
}
// MOTHERLODE: money only.
export function applyMotherlode(stats){stats.money+=100000}
