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
  }else if(kind==='hark'){ // B2433: what those of the chores have on them (chores-folk.js): a hayfork
    cyl(forearms[1],0xc99a63,.02,-.34,-.1,.045,1.7,.045);box(forearms[1],0x8b9299,.02,.52,-.1,.3,.04,.04)
    for(const x of [-.12,.02,.16])box(forearms[1],0x8b9299,x,.68,-.1,.025,.32,.025)
  }else if(kind==='poll'||kind==='kokk'){ // an apron; the cook's tall hat and his scarf
    form(body,kind==='kokk'?0xffffff:0xe9dcc0,[[.62,.5,.1,-.2],[.98,.5,.12,-.17],[1.3,.34,.08,-.175]],-8)
    if(kind==='kokk'){const g=head||body;cyl(g,0xffffff,0,1.98,.01,.4,.22,.42);for(let i=0;i<6;i++)orb(g,0xffffff,Math.sin(i*1.047)*.13,2.14,.01+Math.cos(i*1.047)*.13,.27,.24,.27);form(body,0xd13f35,[[1.47,.34,.3],[1.53,.3,.27]],8)}
  }else if(kind==='vile'){ // a coach's whistle on a ribbon
    for(const d of [-1,1])box(body,0xffd34d,d*.07,1.36,-.2,.02,.28,.015).rotation.z=-d*.4
    orb(body,0xd6dde3,0,1.2,-.215,.09,.08,.07);box(body,0xd6dde3,.05,1.225,-.215,.08,.035,.05)
  }else if(kind==='pintsel'){ // a broad paste brush
    cyl(forearms[1],0xc99a63,.02,-.38,-.2,.04,.04,.34).rotation.x=0;box(forearms[1],0xc99a63,.02,-.38,-.2,.045,.045,.36);box(forearms[1],0x8b9299,.02,-.38,-.4,.2,.05,.06);box(forearms[1],0xf4f0e0,.02,-.38,-.49,.2,.04,.14)
  }else if(kind==='kahvel'){ // a knife and a fork, and a napkin at the neck
    for(const i of [0,1]){box(forearms[i],0xd6dde3,0,-.38,-.2,.025,.025,.3);box(forearms[i],0xd6dde3,0,-.38,-.38,i?.05:.09,.02,.12)}
    form(body,0xffffff,[[1.12,.1,.05,-.19],[1.46,.34,.08,-.17],[1.52,.3,.1,-.13]],-8)
  }else if(kind==='voti'){ // the big key of a guest house
    box(forearms[1],0xd9a520,.02,-.4,-.25,.04,.04,.36);for(const z of [-.38,-.31])box(forearms[1],0xd9a520,.02,-.46,z,.03,.1,.04);cyl(forearms[1],0xd9a520,.02,-.4,-.04,.2,.04,.2).rotation.z=Math.PI/2
  }else if(kind==='kaart'){ // an open map, held in both hands (chats.js hold)
    const m=box(body,0xf4efdf,0,1.13,-.47,.56,.4,.012);m.rotation.x=-.75
    for(const [x,y,c] of [[-.15,.07,0x8fbf7f],[.12,.1,0x86b7d6],[.05,-.1,0xe0a45e]]){const q=box(body,c,x,1.13+y*.73,-.47-y*.68,.16,.12,.02);q.rotation.x=-.75}
  }
}
