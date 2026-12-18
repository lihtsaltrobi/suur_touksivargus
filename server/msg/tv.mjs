// B1514: {tv:{aired:true}} after the interview at the Tervisekassa door (server/tv.mjs). The server checks its own copy
// of the player's position and the identity's last time; only then Tõuksi Tõde writes about it, with the name the
// server already shows. The answer goes to the sender only.
export const tv={
  tv(m,{s,p,now,c,w}){
    const o=m.tv,{studio}=w
    if(!o||typeof o!=='object'||o.aired!==true||!studio)return
    if(now<(c.nextTv||0))return
    c.nextTv=now+2000
    const error=studio.air(p,now)
    if(error)return w.send(s,{tv:{error}})
    w.news?.('tv',{key:p.uid,by:p.name})
    w.send(s,{tv:{aired:true}})
  }
}
