// B2313: what somebody of a talking company has on them (chats-company.js looks, profile.with): made of the figure's own pieces before
// they are welded (person-art.js walkerSteps), so it is one draw with them and moves with the limb it hangs on. A figure faces -z.
export function carry(kind,{body,head,forearms},{box,cyl,orb,form}){
  if(kind==='kiiver'){ // a hard hat, and a safety vest over whatever is worn
    const g=head||body
    orb(g,0xf5c518,0,1.955,.015,.43,.33,.45);cyl(g,0xf5c518,0,1.9,-.03,.47,.028,.52);box(g,0xffffff,0,2.0,-.2,.09,.05,.02)
    form(body,0xff7a1a,[[.93,.63,.43],[1.1,.61,.41],[1.3,.62,.42],[1.42,.56,.4]],10)
    for(const y of [1.02,1.22])form(body,0xe9f2d0,[[y-.025,.632,.432],[y+.025,.632,.432]],10)
  }else if(kind==='kast'){ // the courier's square bag on the back
    box(body,0x2f8f83,0,1.24,.35,.46,.48,.32);box(body,0xeef3ea,0,1.24,.515,.3,.09,.01);box(body,0x235f58,0,1.485,.35,.47,.03,.33)
    for(const d of [-1,1])box(body,0x235f58,d*.17,1.3,-.185,.05,.34,.02)
  }else if(kind==='ranits'){ // a schoolbag
    box(body,0xd8504a,0,1.2,.27,.4,.44,.18);box(body,0xf2c14e,0,1.1,.37,.28,.17,.03)
  }else if(kind==='kepp'){ // a walking stick in the right hand, to the ground
    cyl(forearms[1],0x6b4630,.02,-.68,-.1,.035,.74,.035);cyl(forearms[1],0x4a2f20,.02,-.31,-.12,.045,.045,.15)
  }else if(kind==='kaart'){ // an open map, held in both hands (chats.js hold)
    const m=box(body,0xf4efdf,0,1.13,-.47,.56,.4,.012);m.rotation.x=-.75
    for(const [x,y,c] of [[-.15,.07,0x8fbf7f],[.12,.1,0x86b7d6],[.05,-.1,0xe0a45e]]){const q=box(body,c,x,1.13+y*.73,-.47-y*.68,.16,.12,.02);q.rotation.x=-.75}
  }
}
