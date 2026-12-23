// B1884: cars after those one sees in Estonia, with made-up names (parody-names.js): the big rear-driven saloon (Pemm), the
// square one of the eighties (Laada) and the moped car (Aiksamm); the long all-wheel-driven estate (Aukude), the angular hybrid (Toidujota) and the electric saloon (Tosla); the pickup (Hiiluks) and the great limousine (Fantoom). All are made in Blender (tools/blender/pemm.py,
// laada.py, aiksamm.py, aukude.py, toidujota.py, tosla.py, hiiluks.py, fantoom.py); the plain bodies here stand in, on the same wheels, when a file could not be loaded (sport-model.js).
import {ink,white,box,form} from './prims-art.js'
import {bodies,wheels,wipers,blenderBody} from './vehicles-art.js'
import {blender} from './sport-model.js'
import {wheelSpots as spots} from './tyres.js'
const pane=0x26384a,red=0xff3638,chrome=0xdce9f6
// The body, the glasshouse and the roof as rows [height, width, length, middle]; the lamps [x, y, z, width, height] in front
// and behind; the plastic or bright bar along the ends; the wheels' spokes; the foot and the top of the windscreen.
const plain={
  Pemm:{body:[[.2,1.7,4.4,.08],[.42,1.84,4.66,.08],[.8,1.82,4.56,.1],[.97,1.66,4.2,.12]],glass:[[.95,1.62,2.56,.52],[1.38,1.18,1.3,.5]],roof:[[1.36,1.2,1.36,.5],[1.445,1.08,1.14,.5]],
    front:[.6,.7,-2.22,.44,.13],rear:[.66,.82,2.4,.4,.16],bar:[.33,1.6,ink],spokes:5,screen:[[1.04,1.3,0,-.84],[1.375,0,0,-.19]]},
  Laada:{body:[[.24,1.56,3.86,.05],[.5,1.63,3.94,.05],[.86,1.62,3.92,.05],[.91,1.5,3.76,.05]],glass:[[.88,1.54,1.92,.34],[1.4,1.2,1.12,.42]],roof:[[1.37,1.24,1.18,.42],[1.45,1.14,1.02,.42]],
    front:[.43,.667,-1.93,.3,.17],rear:[.6,.7,2.03,.28,.24],bar:[.47,1.62,chrome],spokes:4,screen:[[.95,1.2,0,-.69],[1.4,0,0,-.17]]},
  Aiksamm:{body:[[.2,1.38,2.7,0],[.42,1.47,2.8,0],[.72,1.46,2.66,.03],[.92,1.38,2.3,.18]],glass:[[.9,1.36,2.26,.22],[1.42,1.04,1.44,.6]],roof:[[1.4,1.08,1.5,.6],[1.51,.96,1.3,.58]],
    front:[.5,.7,-1.33,.24,.19],rear:[.62,.81,1.4,.16,.22],bar:[.28,1.4,ink],spokes:3,screen:[[.96,1.0,0,-.98],[1.44,0,0,-.2]]},
  // Round 2.
  Aukude:{body:[[.2,1.72,4.5,.02],[.42,1.84,4.7,.02],[.82,1.82,4.6,.04],[.95,1.66,4.36,.08]],glass:[[.93,1.66,3.06,.72],[1.34,1.28,1.86,.8]],roof:[[1.32,1.3,1.92,.8],[1.415,1.2,1.7,.78]],
    front:[.64,.715,-2.25,.42,.12],rear:[.7,.83,2.34,.4,.14],bar:[.33,1.6,ink],spokes:5,screen:[[1.0,1.3,0,-.80],[1.37,0,0,-.02]]},
  Toidujota:{body:[[.28,1.72,4.3,.03],[.55,1.86,4.52,.03],[.92,1.84,4.42,.05],[1.08,1.7,4.16,.08]],glass:[[1.06,1.7,3.1,.62],[1.56,1.38,2.1,.8]],roof:[[1.54,1.4,2.2,.8],[1.67,1.28,1.96,.8]],
    front:[.64,.87,-2.16,.42,.1],rear:[.72,.99,2.22,.38,.12],bar:[.4,1.7,ink],spokes:5,screen:[[1.13,1.35,0,-.92],[1.6,0,0,-.24]]},
  Tosla:{body:[[.2,1.7,4.36,.05],[.42,1.83,4.6,.05],[.8,1.82,4.4,.14],[.97,1.66,3.9,.3]],glass:[[.95,1.66,2.7,.4],[1.42,1.2,.8,.28]],roof:[[1.4,1.22,.84,.28],[1.43,1.16,.7,.28]],
    front:[.64,.66,-2.1,.34,.11],rear:[.7,.83,2.31,.4,.15],bar:[.3,1.6,ink],spokes:5,screen:[[.95,1.33,0,-1.08],[1.25,0,0,-.47]]},
  // Round 3.
  Hiiluks:{body:[[.42,1.72,4.7,.02],[.6,1.87,4.94,.02],[1.0,1.86,4.86,.02],[1.16,1.7,4.7,.04]],glass:[[1.14,1.66,1.95,-.13],[1.7,1.36,1.15,.17]],roof:[[1.68,1.38,1.2,.17],[1.79,1.26,1.04,.17]],
    front:[.66,.95,-2.38,.42,.12],rear:[.78,.94,2.46,.14,.34],bar:[.55,1.72,ink],spokes:5,screen:[[1.2,1.4,0,-1.12],[1.72,0,0,-.38]]},
  Fantoom:{body:[[.24,1.76,4.8,.02],[.46,1.92,5.06,.02],[.95,1.9,4.98,.02],[1.1,1.74,4.6,-.02]],glass:[[1.08,1.72,2.6,.32],[1.55,1.34,1.36,.44]],roof:[[1.53,1.36,1.42,.44],[1.64,1.24,1.24,.44]],
    front:[.66,.83,-2.5,.42,.12],rear:[.74,.76,2.54,.24,.2],bar:[.38,1.7,chrome],spokes:5,screen:[[1.16,1.4,0,-1.0],[1.6,0,0,-.26]]}
}
export function plainBody(o,type,color,glass=pane,n=-12){
  const q=plain[type]
  form(o,color,q.body,n);form(o,glass,q.glass,n);form(o,color,q.roof,n)
}
function standIn(o,type,color){
  const q=plain[type],[track,,rear,size]=spots[type],[y,w,hue]=q.bar
  plainBody(o,type,color)
  const ends=[q.front[2]-.03,q.rear[2]+.03]
  for(const z of ends){box(o,hue,0,y,z,w,.11,.1);box(o,white,0,y+.02,z+Math.sign(z)*.055,.5,.1,.02)}
  for(const d of [-1,1])for(const [list,hue] of [[q.front,white],[q.rear,red]]){const [x,h,z,wide,tall]=list;box(o,hue,d*x,h,z,wide,tall,.1)}
  wheels(o,track,rear,size,q.spokes);wipers(o,...q.screen)
}
for(const type of Object.keys(plain))bodies[type]=(o,color)=>blender[type]?blenderBody(o,type,color,plain[type].screen):standIn(o,type,color)
