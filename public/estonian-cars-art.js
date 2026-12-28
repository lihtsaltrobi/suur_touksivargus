// B1884: cars after those one sees in Estonia, with made-up names (parody-names.js): the big rear-driven saloon (Pemm), the
// square one of the eighties (Laada) and the moped car (Aiksamm); the long all-wheel-driven estate (Aukude), the angular hybrid (Toidujota) and the electric saloon (Tosla); the pickup (Hiiluks) and the great limousine (Fantoom). All are made in Blender (tools/blender/pemm.py,
// laada.py, aiksamm.py, aukude.py, toidujota.py, tosla.py, hiiluks.py, fantoom.py); the plain bodies here stand in, on the same wheels, when a file could not be loaded (sport-model.js).
import {ink,white,box,form} from './prims-art.js'
import {bodies,wheels,wipers,blenderBody} from './vehicles-art.js'
import {blender} from './sport-model.js'
import {wheelSpots as spots} from './tyres.js'
import {cars} from './car-types.js'
const pane=0x26384a,red=0xff3638,chrome=0xdce9f6
// The body, the glasshouse and the roof as rows [height, width, length, middle]; the lamps [x, y, z, width, height] in front
// and behind; the plastic or bright bar along the ends; the wheels' spokes; the foot and the top of the windscreen.
const plain={
  Pemm:{body:[[.2,1.7,4.4,.08],[.42,1.84,4.66,.08],[.8,1.82,4.56,.1],[.97,1.66,4.2,.12]],glass:[[.95,1.62,2.56,.52],[1.38,1.18,1.3,.5]],roof:[[1.36,1.2,1.36,.5],[1.445,1.08,1.14,.5]],
    front:[.6,.7,-2.22,.44,.13],rear:[.66,.82,2.4,.4,.16],bar:[.33,1.6,ink],spokes:5,screen:[[1.04,1.3,0,-.84],[1.375,0,0,-.19]]},
  Laada:{body:[[.27,1.5,3.86,.13],[.5,1.58,4,.13],[.88,1.55,3.98,.13],[.95,1.42,3.82,.13]],glass:[[.9,1.46,2.16,.33],[1.4,1.18,1.38,.32]],roof:[[1.37,1.22,1.44,.32],[1.445,1.12,1.28,.32]],
    front:[.49,.71,-1.86,.26,.2],rear:[.52,.72,2.13,.4,.2],bar:[.47,1.6,chrome],spokes:4,screen:[[1.0,1.2,0,-.81],[1.4,0,0,-.43]]},
  Aiksamm:{body:[[.2,1.38,2.7,0],[.42,1.47,2.8,0],[.72,1.46,2.66,.03],[.92,1.38,2.3,.18]],glass:[[.9,1.36,2.26,.22],[1.42,1.04,1.44,.6]],roof:[[1.4,1.08,1.5,.6],[1.51,.96,1.3,.58]],
    front:[.5,.7,-1.33,.24,.19],rear:[.62,.81,1.4,.16,.22],bar:[.28,1.4,ink],spokes:3,screen:[[.995,1.1,0,-.8],[1.44,0,0,-.29]]},
  // Round 2.
  Aukude:{body:[[.2,1.72,4.6,.02],[.42,1.82,4.8,.02],[.82,1.8,4.7,.04],[.97,1.6,4.4,.06]],glass:[[.95,1.6,3.2,.64],[1.36,1.1,2.1,.78]],roof:[[1.34,1.14,2.14,.78],[1.42,1.02,1.9,.76]],
    front:[.64,.7,-2.25,.38,.14],rear:[.64,.83,2.36,.46,.14],bar:[.33,1.6,ink],spokes:5,screen:[[1.02,1.34,0,-1.0],[1.365,0,0,-.3]]},
  Toidujota:{body:[[.28,1.72,4.36,.03],[.55,1.84,4.56,.03],[1.0,1.82,4.46,.05],[1.18,1.62,4.1,.06]],glass:[[1.16,1.62,3.06,.62],[1.6,1.2,2.1,.8]],roof:[[1.57,1.24,2.2,.8],[1.66,1.1,1.96,.8]],
    front:[.64,.98,-2.18,.42,.12],rear:[.64,1.14,2.22,.46,.12],bar:[.4,1.7,ink],spokes:5,screen:[[1.22,1.38,0,-.96],[1.59,0,0,-.27]]},
  Tosla:{body:[[.2,1.7,4.36,.05],[.42,1.83,4.6,.05],[.8,1.82,4.4,.14],[.97,1.66,3.9,.3]],glass:[[.95,1.66,2.7,.4],[1.42,1.2,.8,.28]],roof:[[1.4,1.22,.84,.28],[1.43,1.16,.7,.28]],
    front:[.64,.66,-2.1,.34,.11],rear:[.7,.83,2.31,.4,.15],bar:[.3,1.6,ink],spokes:5,screen:[[.95,1.33,0,-1.08],[1.25,0,0,-.47]]},
  // Round 3.
  Hiiluks:{body:[[.46,1.72,4.84,.05],[.62,1.85,5.02,.05],[1.12,1.84,4.94,.05],[1.31,1.6,4.6,.2]],glass:[[1.29,1.58,2.02,.03],[1.7,1.16,1.34,.29]],roof:[[1.69,1.18,1.38,.29],[1.79,1.04,1.2,.29]],
    front:[.68,1.1,-2.36,.38,.13],rear:[.78,1.07,2.52,.14,.34],bar:[.62,1.72,ink],spokes:5,screen:[[1.365,1.3,0,-1.05],[1.72,0,0,-.46]]},
  Fantoom:{body:[[.2,1.76,5.1,.06],[.46,1.88,5.24,.06],[.95,1.84,5.16,.06],[1.1,1.56,4.9,.1]],glass:[[1.08,1.56,2.8,.52],[1.47,1.2,1.86,.6]],roof:[[1.46,1.22,1.9,.6],[1.56,1.06,1.64,.55]],
    front:[.61,.84,-2.5,.31,.13],rear:[.73,.8,2.64,.15,.28],bar:[.45,1.6,chrome],spokes:5,screen:[[1.165,1.35,0,-.88],[1.5,0,0,-.36]]}
}
// B2127: a car of a row alone (car-types.js) gets its stand-in and the place of its wipers from the row's own numbers. These have a
// hand-built one elsewhere (vehicles-art.js, porsas-art.js, varbola-cars-art.js).
const elsewhere=new Set(['Car','Sport','Coupe','Crossover','SUV','Estate','Wagon','Saloon'])
export function plainOf({hull:{size:[w,l],high},wheels:[,,,tyre],top:[belt,g0,r0,r1,g1],lamps:{front:f,rear:b}}){
  const low=tyre*.3,mid=(g0+g1)/2,over=(r0+r1)/2
  return {body:[[low,w-.16,l-.44,0],[low+.22,w-.02,l-.22,0],[belt-.17,w-.04,l-.3,.02],[belt-.03,w-.22,l-.66,.05]],
    glass:[[belt-.05,w-.24,g1-g0,mid],[high-.07,w*.64,r1-r0+.1,over]],roof:[[high-.09,w*.65,r1-r0+.15,over],[high,w*.58,r1-r0-.05,over]],
    front:[f[0]-.04,f[1],f[2]-.02,.38,.13],rear:[b[0]-.04,b[1],b[2]+.01,.38,.15],bar:[low+.13,w-.26,ink],spokes:5,screen:[[belt+.045,w*.7,0,g0-.02],[high-.075,0,0,r0-.06]]}
}
for(const c of cars)if(!plain[c.type]&&!elsewhere.has(c.type))plain[c.type]=plainOf(c)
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
