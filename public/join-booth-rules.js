// B1916, B2164: the welcome screen (join-booth.js): who sees what, the steps, what a press on the figure changes, where the
// figure stands on the screen, a random look and the licence's number. No DOM here.
import {B,mark} from './pad-buttons.js'
import {wear,cuts,dyes,tops,bottoms,shoes,shades,shapes,statures,masses,bodyDefaults,jewelFor} from './appearance.js'

// The tools (dev/, tests/, tools/) open the page with ?test and fill in the plain form (join-tabs.js), as before.
export function classic(search){try{return new URLSearchParams(search).has('test')}catch{return false}}
export const clean=name=>String(name??'').trim().replace(/\s+/g,' ').slice(0,16)
// 'back' for a browser that has played before (a name is kept), who only has to go on; 'new' gets the booth.
export const visitor=name=>clean(name)?'back':'new'

// B2164: the ways through the screen. A new player goes one step at a time, name, look, start; one who has played before
// begins at 'back', where one press goes on and every line opens the step it names.
export const steps=[['name','1 Nimi'],['look','2 Välimus'],['place','3 Algus']]
export const after=(at,kind)=>kind==='back'?at==='back'?null:'back':steps[steps.findIndex(s=>s[0]===at)+1]?.[0]??null // null: into the game
export const before=(at,kind)=>kind==='back'?'back':steps[Math.max(0,steps.findIndex(s=>s[0]===at)-1)][0]
// The choices of the look by the names of the form's fields; their groups are in join-tabs-rules.js.
export const fields={model:'Tegelane',skin:'Nahatoon',tall:'Pikkus',mass:'Kaal',shape:'Kehakuju',hair:'Soeng',hairColor:'Juuksevärv',character:'Jaki värv',preset:'Komplekt',
  top:'Ülaosa',topColor:'Ülaosa värv',bottom:'Alaosa',bottomColor:'Alaosa värv',shoes:'Jalanõud',shoeColor:'Jalanõude värv',gear:'Peas',bag:'Kott',jewel:'Ehted'}

// What a press on the figure changes, head to foot: the field and its place there, [from, to, half width], in the figure's
// own metres (person-art.js), before a player's height scales it.
const zones=[['gear',1.93,2.16,.24],['hair',1.8,1.93,.24],['skin',1.59,1.8,.19],['jewel',1.48,1.59,.17],['top',.93,1.48,.37],['bottom',.15,.93,.26],['shoes',-.04,.15,.27]]
// The field under a point of the figure, x from its middle and y from its feet, or null beside it.
export function partAt(x,y){
  const w=Math.abs(x)
  if(y>=.55&&y<.98&&w>.27&&w<=.5)return 'bag' // the hands, where a bag hangs
  if(y>=1.48&&y<1.8&&w>.19&&w<=.27)return 'hair' // beside the face
  return zones.find(([,lo,hi,half])=>y>=lo&&y<hi&&w<=half+.03)?.[0]??null
}
// The camera for a figure whose feet stand on the bottom of box {left,top,width,height} (CSS pixels) with `high` metres
// up to its top: how far away (d, metres), how the picture is shifted (ox, oy, pixels) and the pixels per metre there.
export const eye=1.15,fov=59
export function framing(box,W,H,high=2.37){
  const scale=Math.max(20,box.height)/high,x=box.left+box.width/2,foot=box.top+box.height
  return {scale,x,foot,d:H/(2*Math.tan(fov*Math.PI/360)*scale),ox:W/2-x,oy:H/2+eye*scale-foot}
}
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
// B1982: what a game controller's buttons do on the welcome screen, for the line at the bottom. The keys go through the lines as
// in every window (join-pad.js); the rest is the step's own.
export function padKeys(where,xbox){
  const [a,b,x,y,l,r,menu]=[B.cross,B.circle,B.square,B.triangle,B.l1,B.r1,B.options].map(i=>mark(i,xbox)),lt=mark(B.l2,xbox),spin=['Parem pulk','keera']
  if(where==='name')return [['▲▼','liigu'],[a,'vali'],[y,'kirjuta nimi'],[x,'juhuslik nimi'],[menu,'edasi'],[lt,'seaded']]
  if(where==='look')return [['▲▼','liigu'],['◀▶','muuda'],[l+' '+r,'rühm'],spin,[x,'juhuslik'],[b,'tagasi'],[menu,'edasi']]
  if(where==='place')return [['◀▶','muuda kohta'],['Parem pulk','liigutab kaarti'],[lt+' '+mark(B.r2,xbox),'suumib'],[y,'alusta ristilt'],[b,'tagasi'],[menu,'alusta mängu']]
  return [['▲▼','liigu'],[a,'vali'],spin,[menu,'mängi']]
}
// B2311: whether a small copy of the licence's photo (RGBA bytes) has nothing on it: one colour all over. Then the next frame is taken, TRIES at most.
export const TRIES=60
export function blank(d){for(let i=4;i<d.length;i++)if(Math.abs(d[i]-d[i%4])>3)return false;return true}
