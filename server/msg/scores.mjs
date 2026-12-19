// B966: {scores:{put:{game,value}}} records a minigame result of this identity, {scores:{get:game}} a board,
// {scores:{firsts:true}} the leaders of all games. A new leader is told to everyone, for the doors' labels.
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
      const r=book.put(game,p.uid,p.name,Number(value),now)
      w.send(s,{scores:r})
      if(r.first)w.all({scores:{firsts:book.firsts()}})
      return
    }
    if(typeof o.get==='string'){const r=book.view(o.get,p.uid);if(r.game)w.send(s,{scores:r});return}
    if(o.firsts===true)w.send(s,{scores:{firsts:book.firsts()}})
  }
}
