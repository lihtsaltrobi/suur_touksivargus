// B1514: the "Mullijaht" interview at the Tervisekassa door (public/tv-rules.js). The interview itself is the
// browser's; the server only decides whether it airs, from its own copy of the player: in the city within 10 m of
// the crew, and once in 30 minutes per identity. Nothing is stored; a restart forgets the times.
import {aired,gap} from '../public/tv-rules.js'

export function tvStudio(){
  const last=new Map() // identity -> when its interview last aired
  return {
    // p: the server's player ({uid,room,x,z}). Returns an error text, or null when it airs (and remembers it).
    air(p,t){
      const error=aired(p,last.get(p?.uid),t)
      if(error)return error
      last.set(p.uid,t)
      if(last.size>500)for(const [k,at] of last)if(t-at>=gap)last.delete(k)
      return null
    },
    get size(){return last.size}
  }
}
