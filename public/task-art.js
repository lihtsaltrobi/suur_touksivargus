// The same little models recur at several points in a job. Keep labels and
// animated parts outside each baked mesh. Only the fixed chore types get keys.
import {group,box,orb,cyl,form,bake,ink,white} from './prims-art.js'
import {kinds} from './chores-rules.js'

const wood=0x875034,rim=0xffce73,leaf=0x5c9d43
const pickups={
  eggs(g,c){
    form(g,c,[[.008,.1,.1],[.05,.212,.212],[.146,.279,.279],[.25,.236,.236],[.321,.14,.14],[.343,.05,.05]])
    for(let i=0;i<5;i++)box(g,rim,0,.027,0,.387,.032,.066).rotation.y=i*.63
  },
  apples(g,c){
    orb(g,c,0,.151,0,.345,.317,.348)
    cyl(g,wood,0,.337,0,.031,.127,.031).rotation.z=-.18
    orb(g,leaf,-.063,.36,0,.18,.062,.105).rotation.z=-.42
    orb(g,0xffad6a,.068,.231,.111,.044,.061,.042)
  },
  mushrooms(g,c){
    form(g,0xffe6c1,[[0,.163,.16],[.09,.15,.15],[.252,.09,.09]])
    form(g,c,[[.206,.345,.345],[.252,.406,.406],[.341,.278,.278],[.372,.125,.125]])
    cyl(g,white,0,.205,0,.32,.017,.32)
    for(const x of [-.076,.046])orb(g,0xffc880,x,.34,x,.059,.03,.066)
  },
  hay(g,c){
    for(let i=-1;i<=1;i++)box(g,i?c:rim,0,.271+i*.18,0,.957,.178,.493)
    for(const d of [-1,1]){
      box(g,wood,d*.312,.271,0,.041,.545,.501)
      for(let j=0;j<5;j++)box(g,rim,d*.468,.069+j*.098,(j%3-1)*.142,.081,.028,.051)
    }
  },
  wood(g,c){
    for(const [x,y] of [[-.124,.121],[.124,.121],[0,.331]]){
      cyl(g,wood,x,y,0,.244,.63,.244).rotation.x=Math.PI/2
      for(const d of [-1,1]){
        cyl(g,rim,x,y,d*.316,.201,.01,.201).rotation.x=Math.PI/2
        cyl(g,c,x,y,d*.322,.105,.01,.105).rotation.x=Math.PI/2
      }
    }
  },
  backpack(g,c){
    form(g,c,[[.01,.473,.284],[.375,.5,.296],[.481,.415,.238],[.509,.308,.186]],-8)
    box(g,0x18448d,0,.18,.163,.379,.223,.126)
    box(g,rim,0,.241,.229,.33,.017,.012)
    box(g,white,.116,.221,.24,.028,.062,.012)
    box(g,white,0,.385,.151,.117,.077,.022)
    box(g,ink,0,.589,0,.163,.032,.043)
    for(const d of [-1,1]){
      box(g,ink,d*.066,.55,0,.032,.091,.043)
      box(g,ink,d*.162,.251,-.16,.071,.42,.074).rotation.x=.12
      box(g,0x18448d,d*.239,.154,0,.095,.193,.196)
    }
  },
  books(g,c){
    for(let i=0;i<3;i++){
      const b=group(g,0,.058+i*.122,0,(i-1)*.21),cover=[c,0x237178,0xc94438][i]
      box(b,white,0,0,0,.439,.09,.348)
      for(const d of [-1,1])box(b,cover,0,d*.052,0,.471,.016,.373)
      box(b,cover,-.224,0,0,.026,.117,.372)
      box(b,rim,0,.062,0,.22,.006,.104)
      box(b,0xe64642,.107,0,.185,.054,.01,.076)
    }
  },
  exhibits(g,c){
    box(g,ink,0,.047,0,.434,.093,.379)
    box(g,rim,0,.054,.192,.197,.048,.01)
    form(g,c,[[.093,.165,.165],[.142,.135,.135],[.288,.336,.336],[.382,.303,.303],[.465,.127,.127],[.55,.14,.14]])
    for(const [y,r] of [[.105,.206],[.315,.331],[.544,.192]])cyl(g,0x256379,0,y,0,r,.032,r)
    for(const d of [-1,1]){
      box(g,c,d*.154,.425,0,.159,.033,.059).rotation.z=-d*.35
      box(g,c,d*.195,.343,0,.045,.143,.06).rotation.z=-d*.56
    }
  },
  // B2433: the bell's rope, in a coil with its tassel on top.
  bell(g,c){
    const hemp=0xe8d3a0
    for(let j=0;j<4;j++)for(let i=0;i<12;i++){
      const a=i/12*Math.PI*2,r=.34-.03*(j%2)-j*.015
      box(g,(i+j)%2?hemp:0xc9ad74,Math.sin(a)*r,.05+j*.085,Math.cos(a)*r,.19,.085,.085).rotation.y=a
    }
    box(g,hemp,.12,.37,0,.5,.07,.07).rotation.y=.6
    orb(g,0xd13f35,.36,.37,-.17,.17,.17,.24);cyl(g,c,.27,.37,-.1,.11,.1,.11)
  },
  crates(g,c){
    box(g,wood,0,.044,0,.59,.071,.469)
    for(const d of [-1,1]){
      for(const h of [-1,1])box(g,wood,d*.25,.205,h*.192,.067,.41,.067)
      for(const y of [.128,.247,.366]){
        box(g,c,0,y,d*.242,.604,.097,.034)
        box(g,c,d*.294,y,0,.032,.097,.459)
      }
    }
    for(let i=0;i<6;i++)orb(g,i%2?leaf:0xd34239,(i%3-1)*.161,.352,i<3?-.081:.081,.164,.161,.164)
  }
}
export const draw=(g,kind)=>pickups[kind](g,parseInt(kinds[kind].color.slice(1),16)) // B2433: as it is where it was brought to
export function pickup(g,kind){
  const o=group(g)
  draw(o,kind)
  return bake(o,'chore:'+kind)
}

export function mailbox(g){
  const o=group(g)
  cyl(o,ink,0,.5,0,.064,1,.064)
  cyl(o,ink,0,.045,0,.21,.09,.21)
  box(o,0x2f6fd0,0,1.1,0,.45,.35,.3)
  box(o,0x18448d,0,1.287,0,.492,.044,.337)
  for(const d of [-1,1]){
    box(o,ink,0,1.181,d*.154,.356,.049,.016)
    box(o,white,0,1.055,d*.155,.201,.069,.016)
    box(o,ink,0,1.056,d*.166,.127,.013,.009)
  }
  box(o,ink,.236,1.214,0,.027,.29,.031)
  box(o,0xe44932,.236,1.362,.058,.032,.091,.146)
  bake(o,'leaflet-mailbox')
}
// B1945: look 0 whole, 1 dented, 2 in pieces (courier-rules.js stage); fragile: red bands and a glass on its side.
export function parcel(g,look=0,fragile=false){
  const o=group(g,0,2.95,0,.36),card=[0xe6a953,0xc98f45,0xa8743a][look],tape=fragile?0xd8322c:rim
  if(look<2)box(o,card,0,0,0,.692,.52,.52)
  else{
    // Burst open: the lower half, two flaps hanging and what was inside sticking out.
    box(o,card,0,-.1,0,.7,.32,.54);box(o,ink,0,.065,0,.6,.02,.44)
    box(o,card,-.4,.13,0,.26,.02,.5).rotation.z=.9;box(o,card,.42,.08,.03,.26,.02,.5).rotation.z=-.5
    for(const [x,z,a] of [[-.14,.05,.5],[.1,-.1,-.4],[.2,.12,.8]])box(o,white,x,.13,z,.16,.2,.03).rotation.set(a,a*2,a)
  }
  if(look===1){
    // A corner pushed in, a bulge and the tape come loose.
    box(o,0x8f6430,.27,.2,.2,.2,.18,.18).rotation.set(.5,.4,.3);box(o,0xb37c3b,-.3,-.12,.08,.2,.3,.44).rotation.z=.2
    box(o,tape,-.05,.32,0,.122,.02,.5).rotation.z=.35
  }
  if(look<2){box(o,tape,0,0,0,.122,.529,.534);if(!look)box(o,tape,0,0,0,.704,.531,.079)}
  else box(o,tape,0,-.1,0,.122,.33,.55)
  for(const d of [-1,1]){
    const y=look===2?-.1:.045
    box(o,white,.189,y,d*.265,.204,.155,.014)
    if(fragile){box(o,tape,.189,y+.035,d*.275,.09,.06,.01);box(o,tape,.189,y-.015,d*.275,.018,.06,.01);box(o,tape,.189,y-.05,d*.275,.07,.014,.01)}
    else for(let i=0;i<4;i++)box(o,ink,.129+i*.037,y,d*.275,.012,.097,.01)
  }
  bake(o,'courier-parcel'+(look||'')+(fragile?'-fragile':''))
  return o
}
