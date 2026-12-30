// B1916: the welcome screen as a photo booth (join-booth.js). Who sees what, the parts of the figure you change by
// clicking it, where they are on the body and on the screen, a random look and the licence's number. No DOM here.
import {B,mark} from './pad-buttons.js'
import {wear,cuts,dyes,tops,bottoms,shoes,shades,shapes,statures,masses,bodyDefaults,jewelFor} from './appearance.js'

// The tools (dev/, tests/, tools/) open the page with ?test and fill in the plain form (join-tabs.js), as before.
export function classic(search){try{return new URLSearchParams(search).has('test')}catch{return false}}
export const clean=name=>String(name??'').trim().replace(/\s+/g,' ').slice(0,16)
// 'back' for a browser that has played before (a name is kept), who only has to go on; 'new' gets the booth.
export const visitor=name=>clean(name)?'back':'new'

// Head to foot. field: what a click steps through; rows: the choices shown beside it. side: which side of the figure its
// round button stands on; at: the height it belongs to; zone: [from, to, half width] of its place on the figure.
// Heights and widths are the figure's own metres (person-art.js), before a player's height scales it.
const all=[0,2.04,.4]
export const parts=[
  {id:'model',name:'Tegelane',icon:'🧑',field:'model',rows:['model'],side:-1,at:2.05,zone:all},
  {id:'gear',name:'Peas',icon:'🧢',field:'gear',rows:['gear','character'],side:-1,at:1.96,zone:[1.93,2.16,.24]},
  {id:'hair',name:'Soeng',icon:'💇',field:'hair',rows:['hairColor'],side:1,at:1.87,zone:[1.8,1.93,.24]},
  {id:'skin',name:'Nahatoon',icon:'🙂',field:'skin',rows:['skin'],side:-1,at:1.7,zone:[1.59,1.8,.19]},
  {id:'jewel',name:'Ehted',icon:'📿',field:'jewel',rows:['jewel'],side:1,at:1.54,zone:[1.48,1.59,.17]},
  {id:'top',name:'Ülaosa',icon:'👕',field:'top',rows:['topColor','character'],side:-1,at:1.25,zone:[.93,1.48,.37]},
  {id:'preset',name:'Komplekt',icon:'🎽',field:'preset',rows:['preset'],from:1,side:1,at:1.2,zone:all},
  {id:'shape',name:'Kehakuju',icon:'💪',field:'shape',rows:['shape'],side:1,at:1,zone:all},
  {id:'bag',name:'Kott',icon:'🎒',field:'bag',rows:['bag'],side:-1,at:.85,zone:[.55,1,.47]},
  {id:'bottom',name:'Alaosa',icon:'👖',field:'bottom',rows:['bottomColor'],side:1,at:.55,zone:[.15,.93,.26]},
  {id:'shoes',name:'Jalanõud',icon:'👟',field:'shoes',rows:['shoeColor'],side:-1,at:.05,zone:[-.04,.15,.27]}
]
// Every look field the booth can change; the two knobs beside the figure do the height and the weight.
export const knobs=['tall','mass']
export const reach=()=>new Set([...parts.flatMap(q=>[q.field,...q.rows]),...knobs])
// The part under a point of the figure, x from its middle and y from its feet, or null beside it.
export function partAt(x,y){
  const w=Math.abs(x)
  if(y>=.55&&y<.98&&w>.27&&w<=.5)return 'bag' // the hands, where a bag hangs
  if(y>=1.48&&y<1.8&&w>.19&&w<=.27)return 'hair' // beside the face
  return ['gear','hair','skin','jewel','top','bottom','shoes'].find(id=>{
    const [lo,hi,half]=parts.find(q=>q.id===id).zone
    return y>=lo&&y<hi&&w<=half+.03
  })||null
}
// The next choice, round the ends; from: the first one that counts (a set of clothes has no "own choice" to step to).
export function cycle(at,n,by,from=0){
  if(n<=from)return at
  if(at<from)return by>0?from:n-1
  return from+(((at-from+by)%(n-from))+n-from)%(n-from)
}
// Heights on the screen for buttons that want to stand at ys (sorted), at least gap apart, within lo…hi if they fit.
export function spread(ys,gap,lo,hi){
  const out=[]
  for(const y of ys)out.push(Math.max(y,out.length?out.at(-1)+gap:lo))
  for(let i=out.length-1,most=hi;i>=0;i--,most-=gap)out[i]=Math.min(out[i],most)
  return out
}
// The camera for a figure whose feet stand on the bottom of box {left,top,width,height} (CSS pixels) with `high` metres
// up to its top: how far away (d, metres), how the picture is shifted (ox, oy, pixels) and the pixels per metre there.
export const eye=1.15,fov=59
export function framing(box,W,H,high=2.37){
  const scale=Math.max(20,box.height)/high,x=box.left+box.width/2,foot=box.top+box.height
  return {scale,x,foot,d:H/(2*Math.tan(fov*Math.PI/360)*scale),ox:W/2-x,oy:H/2+eye*scale-foot}
}
// The list index nearest to a value (a height in cm, a weight in kg).
export const nearest=(list,v)=>list.reduce((b,n,i)=>Math.abs(n-v)<Math.abs(list[b]-v)?i:b,0)
export const tallAt=metres=>nearest(statures,metres*100)
export const massAt=share=>Math.round(Math.min(1,Math.max(0,share))*(masses.length-1))

// A whole look by chance: any clothes and colours, but a hat only now and then and a build near the usual one.
export function randomLook(rand=Math.random){
  const n=k=>Math.min(k-1,Math.floor(rand()*k)),model=n(2),usual=bodyDefaults[model],near=(at,by,most)=>Math.min(most-1,Math.max(0,at+n(2*by+1)-by))
  const look={model,character:n(4),skin:n(4),hair:n(cuts.length),hairColor:n(dyes.length),
    gear:rand()<.5?0:n(wear.gear.length),bag:n(wear.bag.length),jewel:rand()<.5?jewelFor(model):n(wear.jewel.length),
    top:n(tops.length),topColor:rand()<.5?0:n(shades.length),bottom:n(bottoms.length),bottomColor:1+n(shades.length-1),shoes:n(shoes.length),shoeColor:1+n(shades.length-1),
    tall:near(usual.tall,2,statures.length),mass:near(usual.mass,3,masses.length),shape:n(shapes.length)}
  // Trousers of the top's own colour read as pyjamas.
  if(look.bottomColor===look.topColor)look.bottomColor=look.bottomColor%(shades.length-1)+1
  return look
}
// The made-up scooter licence's number: always the same for a name, and nobody's real one.
export function licence(name){
  let h=62;for(const c of clean(name).toLowerCase())h=(h*31+c.codePointAt(0))%9973
  return 'TV-'+String(h).padStart(4,'0')
}
// B1982: a name for a player with only a game controller, no longer than the field takes.
export const padName=(roll=Math.random)=>'Tõuksija '+(1000+Math.floor(roll()*9000))
// B1982: what a game controller's buttons do on the welcome screen, for the line at the bottom (keys) and on the buttons they
// press (on, by selector). colours: the part picked has colours to choose from.
export function padKeys(where,xbox,colours){
  const [a,b,x,y,l,r,menu,view]=[B.cross,B.circle,B.square,B.triangle,B.l1,B.r1,B.options,B.create].map(i=>mark(i,xbox)),spin=['Parem pulk','keera']
  if(where==='booth')return {keys:[['▲▼','vali koht'],['◀▶','muuda'],...(colours?[[l+' '+r,'värv']]:[]),spin,[y,'pikkus ja kaal'],[view,'mul on juba mängija'],[mark(B.l2,xbox),'seaded']],on:{'.shelf .go':a,'.pair .second':x,'.pair .second+.second':menu}}
  if(where==='size')return {keys:[['▲▼','pikkus'],['◀▶','kaal'],spin,[y,'valmis']],on:{'.shelf .go':a,'.pair .second':x,'.pair .second+.second':menu}}
  if(where==='card')return {keys:[['▲▼','liigu'],[a,'vali'],[y,'kirjuta nimi'],[x,'juhuslik nimi'],[b,'tagasi']],on:{'.desk>.go':menu}}
  if(where==='places')return {keys:[['◀▶','muuda kohta'],[a,'vali'],['Parem pulk','liigutab kaarti'],[mark(B.l2,xbox)+' '+mark(B.r2,xbox),'suumib'],[y,'alusta ristilt'],[b,'tagasi']],on:{}}
  return {keys:[['▲▼','liigu'],[a,'vali'],spin],on:{}}
}
// B2311: whether a small copy of the licence's photo (RGBA bytes) has nothing on it: one colour all over. Then the next frame is taken, TRIES at most.
export const TRIES=60
export function blank(d){for(let i=4;i<d.length;i++)if(Math.abs(d[i]-d[i%4])>3)return false;return true}
