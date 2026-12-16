// Typed cheat codes. Their letters double as game keys (H opens the controls, E
// leaves the car, M opens the map, O the phone), so a code holds them back while it is typed.
export const HESOYAM='hesoyam',MOTHERLODE='motherlode'
const PAUSE=500
// B930: letters closer together than this are typing, not hotkeys.
const GAP=300
// Walking and driving keys always reach the game, even mid-word.
const MOVE=new Set('wasd')

// codes maps each word to what it does. take(letter, replay, at) returns true when the key
// belongs to a code being typed and the game must ignore it. Every prefix of every word
// is known, so letters are held for as long as some code can still follow. A lone first
// letter is replayed once the pause or a movement key shows it was not a code.
// B930: a letter that follows another within GAP is typing (HESBURGER after HES, any word):
// it is swallowed with whatever was held, so E, J, M … in a word start nothing.
export function watchCheats(codes,later=setTimeout,cancel=clearTimeout){
  const words=Object.keys(codes),prefixes=new Set(words.flatMap(w=>[...w].map((_,i)=>w.slice(0,i+1))))
  let typed='',timer=null,first=null,last=-Infinity
  const reset=()=>{cancel(timer);typed='';first=null}
  function replayFirst(){
    const replay=typed.length===1&&first
    reset()
    if(replay)replay()
  }
  // at is the key's own time (event.timeStamp): a slow frame must not spread a word out.
  return function take(letter,replay,at=performance.now()){
    if(!/^\p{L}$/u.test(letter)){replayFirst();return false}
    // A movement key neither counts as typing nor starts it: W then E stays a hotkey.
    const move=MOVE.has(letter),word=!move&&at-last<GAP
    if(!move)last=at
    if(!prefixes.has(typed+letter)){
      if(word)reset()
      else replayFirst()
      if(!prefixes.has(letter))return word
    }
    cancel(timer)
    // A code letter typed mid-word is not a lone hotkey: nothing to replay.
    if(!typed)first=word?null:replay
    typed+=letter
    if(codes[typed]){const code=typed;reset();codes[code]();return true}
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
