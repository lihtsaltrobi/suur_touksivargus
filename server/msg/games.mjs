// B1633: the money minigames by the server's rules (server/minigames.mjs). A page that takes the server's prizes says games:1
// in its who and is told {games:{on:[...]}} (the games whose mode is on); a prize the server paid comes as
// {games:{paid:{game,n}}} with the purse. A test server also takes {games:{test:true}} -> {gamesTest:{counts}}.
export const gamesField={
  games(m,{s,c,w}){
    const o=m.games
    if(!o||typeof o!=='object')return
    c.credits-=1
    if(o.test&&w.testClock)w.send(s,{gamesTest:w.games?w.games.test():null})
  }
}
