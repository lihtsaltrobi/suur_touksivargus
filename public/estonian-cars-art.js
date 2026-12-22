// B1884: cars after those one sees in Estonia, with made-up names (parody-names.js): the big rear-driven saloon (Pemm), the
// square one of the eighties (Laada) and the moped car (Aiksamm). All three are made in Blender (tools/blender/pemm.py,
// laada.py, aiksamm.py); the plain bodies here stand in, on the same wheels, when a file could not be loaded (sport-model.js).
import {ink,white,box,form} from './prims-art.js'
import {bodies,wheels,wipers,blenderBody} from './vehicles-art.js'
import {blender} from './sport-model.js'
import {wheelSpots as spots} from './tyres.js'
const pane=0x26384a,red=0xff3638,chrome=0xdce9f6
// The body, the glasshouse and the roof as rows [height, width, length, middle]; the lamps [x, y, z, width, height] in front
// and behind; the plastic or bright bar along the ends; the wheels' spokes; the foot and the top of the windscreen.
const plain={
  Pemm:{body:[[.2,1.7,4.4,.08],[.42,1.84,4.66,.08],[.8,1.82,4.56,.1],[.97,1.66,4.2,.12]],glass:[[.95,1.66,2.5,.46],[1.36,1.28,1.1,.5]],roof:[[1.34,1.3,1.16,.5],[1.42,1.2,.98,.5]],
    front:[.6,.7,-2.22,.44,.13],rear:[.66,.82,2.4,.4,.16],bar:[.33,1.6,ink],spokes:5,screen:[[1.0,1.3,0,-.86],[1.38,0,0,.03]]},
  Laada:{body:[[.24,1.56,3.86,.05],[.5,1.63,3.94,.05],[.86,1.62,3.92,.05],[.91,1.5,3.76,.05]],glass:[[.88,1.54,1.92,.34],[1.4,1.2,1.12,.42]],roof:[[1.37,1.24,1.18,.42],[1.45,1.14,1.02,.42]],
    front:[.43,.667,-1.93,.3,.17],rear:[.6,.7,2.03,.28,.24],bar:[.47,1.62,chrome],spokes:4,screen:[[.95,1.2,0,-.69],[1.4,0,0,-.17]]},
  Aiksamm:{body:[[.2,1.38,2.7,0],[.42,1.47,2.8,0],[.72,1.46,2.66,.03],[.92,1.38,2.3,.18]],glass:[[.9,1.36,2.26,.22],[1.42,1.04,1.44,.6]],roof:[[1.4,1.08,1.5,.6],[1.51,.96,1.3,.58]],
    front:[.5,.7,-1.33,.24,.19],rear:[.62,.81,1.4,.16,.22],bar:[.28,1.4,ink],spokes:3,screen:[[.96,1.0,0,-.98],[1.44,0,0,-.2]]}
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
