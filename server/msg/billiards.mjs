// B2184: billiards at home (server/billiards.mjs).
export const billiardField={
  billiard(m,{s,p,now,c,w}){
    const o=m.billiard
    if(!o||typeof o!=='object'||!w.billiards||!p.home)return
    c.credits-=o.aim?.1:1
    if(o.hello===true)return w.billiards.hello(p,s,o.was)
    w.billiards.ask(p,s,o,now)
  }
}
