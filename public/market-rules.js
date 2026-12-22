// B887: the Christmas market on Raekoja plats. Pure rules: when it is open, where
// the stalls stand, what they sell and what happens to someone who does not pay.

// Open from 20 November to 7 January, by the date in Estonia.
// The calendar is slow to ask and this is asked in every frame, so once a minute is enough.
// B1735: for the last two minutes asked: one caller goes by the server's clock and another by the device's own, and
// where those differ each threw out the other's answer every frame.
let last={minute:NaN,answer:false},other={minute:NaN,answer:false}
export function open(now){
  const minute=Math.floor(now/60000)
  if(minute!==last.minute){
    [last,other]=[other,last]
    if(minute!==last.minute){last.minute=minute;last.answer=season(now)}
  }
  return last.answer
}
function season(now){
  const [month,day]=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Tallinn',month:'numeric',day:'numeric'})
    .formatToParts(now).filter(q=>q.type!=='literal').reduce((o,q)=>(o[q.type==='month'?0:1]=+q.value,o),[])
  return month===12||month===11&&day>=20||month===1&&day<=7
}

// The tree stands between the three footpaths of the square (59.4373 N, 24.7453 E).
// The stalls form a ring around it and open towards it.
export const square={x:623.5,z:126.6,r:10}
// B1008: prices as at the real market in Tallinn, where a mug of glögi costs about €6 to €8.
export const goods=[
  {name:'Glögi',sign:'GLÖGI',price:7,heal:20,line:'Ettevaatust, kuum!'},
  {name:'Piparkook',sign:'PIPARKOOGID',price:5,heal:10,line:'Täna hommikul küpsetatud.'},
  {name:'Verivorst kapsaga',sign:'VERIVORST',price:14,heal:30,line:'Pohlamoos käib asja juurde.'},
  {name:'Röstitud mandlid',sign:'MANDLID',price:7,heal:12,line:'Kaneeli ja suhkruga.'},
  {name:'Mandariinid',sign:'MANDARIINID',price:4,heal:8,line:'Magusad ja ilma kivideta.'},
  {name:'Ahjuõun',sign:'AHJUÕUNAD',price:5,heal:10,line:'Kohe ahjust, mee ja pähklitega.'},
]
// A stall faces the tree: a is its rotation, front the spot where a customer stands.
export const stalls=goods.map((good,i)=>{
  const a=(i+.5)*Math.PI*2/goods.length,u=Math.sin(a),v=Math.cos(a)
  return {i,x:square.x+u*square.r,z:square.z+v*square.r,a,front:{x:square.x+u*(square.r-2),z:square.z+v*(square.r-2)}}
})
export const reach=1.7
export const nearest=p=>stalls.find(s=>Math.hypot(p.x-s.front.x,p.z-s.front.z)<reach)

// Goods that were not paid for cost twice the price, and nobody on the market
// serves the player before that is settled.
export const fine=good=>good.price*2
// The goods go into the hand and are eaten there (snack.js), one at a time.
const full={ok:false,text:'Söö enne ära, mis käes on · F'}
export function buy(stats,good){
  if(stats.debt)return {ok:false,text:'Enne maksa turule võlg €'+stats.debt}
  if(!(stats.money>=good.price))return {ok:false,text:good.name+' maksab €'+good.price}
  if(stats.snack)return full
  stats.money-=good.price
  return {ok:true,text:good.name+' · €'+good.price+' · '+good.line}
}
export function take(stats,good){
  if(stats.debt)return {ok:false,text:'Müüjad valvavad nüüd sinu järele'}
  if(stats.snack)return full
  stats.debt=fine(good)
  return {ok:true,text:'„Varas!“ Turul sind ei teenindata, kuni maksad €'+stats.debt}
}
export function settle(stats){
  if(!stats.debt)return {ok:false,text:'Sul ei ole turul võlga'}
  if(!(stats.money>=stats.debt))return {ok:false,text:'Võla maksmiseks on vaja €'+stats.debt}
  const paid=stats.debt
  stats.money-=paid;stats.debt=0
  return {ok:true,text:'Võlg €'+paid+' on makstud. Häid pühi!'}
}
// The largest possible debt, for checking a saved game.
export const mostDebt=Math.max(...goods.map(fine))
