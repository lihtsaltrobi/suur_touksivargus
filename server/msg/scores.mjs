// B966: {scores:{put:{game,value}}} records a minigame result of this identity, {scores:{get:game}} a board,
// {scores:{firsts:true}} the leaders of all games. A game with seasons also wants the season the page plays: put:{game,value,season}. A new leader is told to everyone, for the doors' labels.
import {games,seasonOf} from '../../public/scores-rules.js'
import {other,glance,known} from '../other-boards.mjs' // B2439

const LOOKS=8
export const scoresField={
  scores(m,{s,p,now,c,w}){
    const o=m.scores,book=w.scores
    if(!o||typeof o!=='object'||!book||!p.uid)return
    const write=o.put!==undefined
    // B2437: looks come in twos and threes (the doors' labels, the view opened, a game chosen). One dropped for coming within 150 ms of
    // another was never answered, and the view said "Laen…" for good: so many in a second are answered instead.
    if(write){if(now<(c.nextScore||0))return;c.nextScore=now+1000}
    else{if(now>=(c.scoreLooks?.till||0))c.scoreLooks={till:now+1000,n:0};if(++c.scoreLooks.n>LOOKS)return}
    if(write){
      const {game,value,season}=o.put||{}
      if(typeof game!=='string')return
      if(Object.hasOwn(games,game)&&games[game].server)return void w.send(s,{scores:{error:'Selle mängu tulemuse annab server'}}) // B1942
      // B2000: a page opened before the season changed still drives by the old rules: its result belongs to neither season.
      if(Object.hasOwn(games,game)&&seasonOf(game)>1&&season!==seasonOf(game))return void w.send(s,{scores:{error:'Algas uus hooaeg. Laadi leht uuesti, siis lähevad tulemused kirja'}})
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
    if(typeof o.get==='string'){const r=Object.hasOwn(games,o.get)?book.view(o.get,p.uid,known(w,p)):other(w,o.get,p.uid,now);if(r.game)w.send(s,{scores:r});return}
    if(o.all===true)return void w.send(s,{scores:{all:{...book.all(p.uid),...glance(w,p.uid,now)}}})
    if(o.firsts===true)w.send(s,{scores:{firsts:book.firsts()}})
  }
}
