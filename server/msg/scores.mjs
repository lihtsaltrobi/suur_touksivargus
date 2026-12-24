// B966: {scores:{put:{game,value}}} records a minigame result of this identity, {scores:{get:game}} a board,
// {scores:{firsts:true}} the leaders of all games. A new leader is told to everyone, for the doors' labels.
import {games} from '../../public/scores-rules.js'

export const scoresField={
  scores(m,{s,p,now,c,w}){
    const o=m.scores,book=w.scores
    if(!o||typeof o!=='object'||!book||!p.uid)return
    const write=o.put!==undefined,gate=write?'nextScore':'nextScoreLook'
    if(now<(c[gate]||0))return
    c[gate]=now+(write?1000:150)
    if(write){
      const {game,value}=o.put||{}
      if(typeof game!=='string')return
      if(Object.hasOwn(games,game)&&games[game].server)return void w.send(s,{scores:{error:'Selle mängu tulemuse annab server'}}) // B1942
      // B1631: a race lap is the server's own (server/laps.mjs): with LAPS_SERVER=on its value replaces the page's, and a lap
      // the server did not see is refused; in shadow the page's lap is compared and logged.
      let v=Number(value)
      if(w.laps){
        const got=w.laps.guard(()=>w.laps.put(p,game,v,now),v)
        if(got===null)return void w.send(s,{scores:{error:'Serveri ringiaeg puudub'}})
        v=got
      }
      const r=book.put(game,p.uid,p.name,v,now)
      w.send(s,{scores:r})
      if(r.first)w.all({scores:{firsts:book.firsts()}})
      return
    }
    if(typeof o.get==='string'){const r=book.view(o.get,p.uid);if(r.game)w.send(s,{scores:r});return}
    if(o.firsts===true)w.send(s,{scores:{firsts:book.firsts()}})
  }
}
