// B1634: the server-clock offset for snapshot stamps (net.clock). Each pong gives an offset corrected by half
// its round trip; the one with the fastest round trip of the last `keep` pings is the best guess. Taking it
// outright made the offset jump by a few ms whenever a faster ping came (or the fastest one aged out), and every
// other player's rendered time with it. Now the offset moves toward that guess at most `slew` ms per ms (1 ms
// per 100 ms), so time runs at 0.99-1.01x and never steps back. The first `settle` pongs (the first 4 s, while a
// busy page load may slow the first ping), or a guess more than `snap` ms away (a server restart, the computer's
// clock set), are taken at once.
export function clockSync({keep=6,slew=.01,snap=1000,settle=3}={}){
  const pongs=[]
  let offset=null,at=0,guessed=null // guessed: best() of the pongs so far; the time is asked for a hundred times a frame (B1837)
  const best=()=>pongs.reduce((u,v)=>v.rtt<u.rtt?v:u).offset
  return {
    get target(){return pongs.length?best():null},
    // rtt: ms the ping took; guess: server time + rtt/2 - local time when the pong came; now: local ms.
    pong(rtt,guess,now){
      if(!Number.isFinite(rtt)||!Number.isFinite(guess)||rtt<0)return
      if(offset!==null)this.offset(now) // eased toward the old guess up to now first
      pongs.push({rtt,offset:guess});if(pongs.length>keep)pongs.shift()
      guessed=best()
      if(pongs.length<=settle||Math.abs(best()-offset)>snap){offset=best();at=now}
    },
    // The offset to use at local time now (ms), or null before the first pong.
    offset(now){
      if(offset===null)return null
      const want=guessed,most=slew*Math.max(0,now-at)
      offset+=Math.max(-most,Math.min(most,want-offset))
      at=Math.max(at,now)
      return offset
    },
  }
}
