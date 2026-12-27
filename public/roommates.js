// B1982: the other players in the same room or minigame (w.others, main.js). It is asked for some hundred times in a picture
// and changes only when the server's word brings new rows (net.js puts a new list in place of the old one), so the list
// made once serves until then: nobody may change it. A minigame that hides players is asked about each of them every time.
export function roommates(){
  let from,count=-1,me,where,what,list=[]
  return (players,id,room,game)=>{
    const here=q=>q.id!==id&&q.room===room
    if(game?.hidden)return players.filter(q=>here(q)&&!game.hidden(q))
    if(from!==players||count!==players.length||me!==id||where!==room||what!==game){
      from=players;count=players.length;me=id;where=room;what=game;list=players.filter(here)
    }
    return list
  }
}
