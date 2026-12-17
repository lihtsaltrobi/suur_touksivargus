import {playerRow} from '../public/player-rows.js'

const ready=s=>s.readyState===1&&s.bufferedAmount<100000

export function send(s,obj){
  if(ready(s))s.send(JSON.stringify(obj))
}

// B1426: encode a snapshot once per negotiated format, only if
// someone can receive it. Never reuse the text beyond this broadcast.
export function broadcast(sockets,obj){
  let text,packed
  for(const s of sockets)if(ready(s)){
    if(s.playerRows&&obj.players){
      packed??=JSON.stringify({...obj,players:obj.players.map(playerRow)})
      s.send(packed)
    }else{
      text??=JSON.stringify(obj)
      s.send(text)
    }
  }
}
