// B1421: the body of a measured road deck (server/grades.json kind deck): a concrete beam under the road
// with piers where traffic fits under it, and a solid wall down to the ground on the low ramps (never over a
// road passing under, B1532).
// B1771: one body along the deck (deck-ribbon.js, bridge-strip.js) in place of a box for every piece, and a paved slope
// where a ramp wall ends and the open span begins, as long as the lanes below leave room for it.
import {blocks} from './piers.js'
import {deckPlan,drawnDecks} from './deck-ribbon.js'
import {strips} from './bridge-strip.js'
import {terrain} from './streets.js'
import {late} from './build-steps.js'
import {struts,lettering} from './bridge-style.js'
import {kaarsild} from './kaarsild-art.js' // B1782

export function* roadDecks(t,fitted){
  const decks=drawnDecks(t).filter(g=>!g.steps) // B1901: a stair (patkuli.js)
  if(!decks.length)return
  const ground=(x,z)=>terrain(t,x,z),mesh=strips(t,ground)
  // On the ground (no railing) a piece is as narrow as its narrower end: a pavement that begins there lies on the grass.
  const low=p=>{
    const e=[0,1].map(k=>Math.min(p.a0.sides[k].e,p.b0.sides[k].e)),cut=q=>({...q,sides:q.sides.map((s,k)=>s.e-e[k]>1?{...s,e:e[k],knee:Math.min(s.knee,e[k])}:s)})
    return p.gap>.4?{a0:p.a0,b0:p.b0}:{a0:cut(p.a0),b0:cut(p.b0)}
  }
  for(const g of decks){
    if(g.arch){kaarsild(t,mesh,ground);continue}
    const {pieces,roads}=yield* deckPlan(t,g),foot=g.width<5,style=g.style
    // How deep the beam is at a station: the shallower of the two pieces that meet there.
    const depth=(p,q)=>q&&!q.wall?Math.min(p.slab,q.slab):p.slab
    // B1927: where a street leaves the deck its ramp's slab lies over that deck and the next branch's, a little lower: it
    // stays under their asphalt, but for its open edge.
    const sunk=q=>!g.ramp?q:{...q,y:q.y-.25,sides:q.sides.map(s=>s.open?{...s,y:s.y-.25,ky:s.ky-.25}:s)}
    for(let i=0;i<pieces.length;i++){
      if(late())yield
      const p=pieces[i],ends=low(p),a=sunk(ends.a0),b=sunk(ends.b0),before=pieces[i-1]?.i===p.i-1?pieces[i-1]:null,after=pieces[i+1]?.i===p.i+1?pieces[i+1]:null
      // B1890: a bridge with a look of its own: one box girder from bank to bank, on its own legs (below).
      if(style){
        mesh.beam(a,b,{d0:style.deep,d1:style.deep,square:true,tint:style.girder,caps:[!before,!after]})
        mesh.rails(a,b,style.rail,fitted)
        continue
      }
      if(g.foot&&[a,b].every(q=>q.sides.every(s=>s.on)))continue // B1892: a path on a road's deck: that one carries it
      // B1534: keep a continuous slab over the model's girders.
      const girders=fitted?.has(p.a0),thin=girders?.34:foot?.4:1
      mesh.beam(a,b,{d0:depth(p,before)*thin,d1:depth(p,after)*thin,wall:p.wall,under:girders?p.slab:null,low:p.top-p.gap,caps:[!before||before.wall!==p.wall,!after||after.wall!==p.wall]})
      // B1539: the parapet with a steel rail on posts along its top, as on Tallinn's viaducts; not on a ramp's foot.
      if(p.gap>.4)mesh.rails(a,b,foot?'steel':'parapet',fitted,p.wall?p.top-p.gap-1:undefined)
      if(p.wall)for(const [q,at,dir] of [[before,a,-1],[after,b,1]])if(q&&!q.wall){
        const high=at.y-.1-q.slab-ground(at.x,at.z),wide=at.sides[0].e+at.sides[1].e
        let long=0
        if(high>1)while(long<high*1.4&&!blocks(roads,at.x+at.ux*dir*(long+.5),at.z+at.uz*dir*(long+.5),at.ux,at.uz,wide,.5,at.y))long+=.5
        if(long>=1)mesh.slope(at,dir,long,q.slab)
        if(high>.6)mesh.end(at,dir,long>=1?long:0,q.slab)
      }
      // A pier every so often under the middle, off the roads below (piers.js), its head as wide as the beam wants.
      if(p.pier&&!fitted?.has(p.a0.sides)){
        const ux=Math.sin(p.a),uz=Math.cos(p.a),top=p.top+.1-p.slab*(girders?.32:1),wide=a.sides[0].e+a.sides[1].e
        for(const o of wide>18?[-wide*.28,0,wide*.28]:[0]){
          const x=p.x+uz*o,z=p.z-ux*o,low=ground(x,z)-.3
          if(o&&blocks(roads,x,z,ux,uz,2.2,.7,p.top)||top-low<1.5)continue
          mesh.box(x,low,z,ux,uz,2.2,top-low-.9,1.4,'pier',{top:false,standing:true,stops:true})
          mesh.box(x,top-.9,z,ux,uz,2.2,.95,1.4,'pier',{top:false,flare:wide>18||foot?1:Math.min(2.4,(wide-2.4)/2.2)})
        }
      }
    }
    if(!style)continue
    for(const {at,legs,brace} of struts(g,ground))if(Math.round(at.x/300)*300===t.x&&Math.round(at.z/300)*300===t.z){
      for(const [p,q] of legs)mesh.strut(p,q,.42,at.uz,-at.ux,style.rail)
      mesh.strut(...brace,.24,at.ux,at.uz,style.rail)
    }
    lettering(t,g,[0,1].map(k=>pieces.flatMap(p=>[p.a0,p.b0]).map(q=>[q.sides[k].x,q.sides[k].z])))
  }
  yield
  mesh.finish()
}
