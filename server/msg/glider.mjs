// B1944: {glider:{go:true}}: a points flight from Patkuli (server/glider-course.mjs). The answers: {glider:{go|error|out|
// done}}. A page sends no score, time or place: all are the server's.
export const glider={
  glider(m,{p,now,c,w}){
    const o=m.glider
    if(!o||typeof o!=='object'||!w.gliders||now<(c.nextGlider||0))return
    c.nextGlider=now+400
    if(o.go===true)w.gliders.go(p,now,spot=>{(c.leap??={}).lift=spot})
    else if(o.leave===true)w.gliders.leave(p)
  }
}
