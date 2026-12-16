// Typed cheat codes. The letters double as game keys (H opens the controls, E
// leaves the car, M opens the map), so the code holds them back while it is typed.
export const WORD='hesoyam'
const PAUSE=500

// take(letter, replay) returns true when the key belongs to the code and the game
// must ignore it. A lone H is replayed once the pause shows it was not the code.
export function watchCheat(onCheat,later=setTimeout,cancel=clearTimeout){
  let typed=0,timer=null,first=null
  const reset=()=>{cancel(timer);typed=0;first=null}
  function replayFirst(){
    const replay=typed===1&&first
    reset()
    if(replay)replay()
  }
  return function take(letter,replay){
    if(letter!==WORD[typed]){
      replayFirst()
      if(letter!==WORD[0])return false
    }
    cancel(timer)
    if(!typed)first=replay
    typed++
    if(typed===WORD.length){reset();onCheat()}
    else timer=later(typed===1?replayFirst:reset,typed===1?PAUSE:PAUSE*3)
    return true
  }
}
// Full health, 250 000 € and a repaired vehicle when the player sits in one.
export function applyCheat(stats,p){
  stats.health=100
  stats.money+=250000
  if(p.ride)p.wear=0
}
