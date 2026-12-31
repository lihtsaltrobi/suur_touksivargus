// B2344: Kopteriõu Vurr on the apron of Tallinn's airport (docs/salon.md): the three helicopters of craft-types.js on show; everything one does there is
// sale-yard.js. Here are the looks: the marked pads, the gate, the office, the windsock, the cabin round one who sits in, and the words.
import {box,cyl,spire,group,sign,lit,batch} from './art.js'
import {LAMP,ROOM} from './lit-rules.js'
import {heliModel} from './own-craft-art.js'
import {bodiesOf} from './craft-body-rules.js'
import {craftBy} from './autod-rules.js'
import {layouts} from './seats.js'
import {lift} from './road-layers.js'
import {stands} from './salon-rules.js'
import {heli as Y} from './sale-yard-rules.js'
import {yard} from './sale-yard.js'
import * as say from './heli-yard-lines.js'
import {G,onFrame,onPrompt,onKey,ask,testApi} from './game.js'

const dark=0x22262e,steel=0x8f959c,gold=0xf2b632,red=0xc0452f,cream=0xf4efe2
// A round field that lies on the slope as it is.
function field(g,high,u,v,r,letter){
  const o=group(g,u,high(u,v)+lift.surface+.02,v);o.rotation.set(-Math.atan2(high(u,v+r)-high(u,v-r),2*r),0,Math.atan2(high(u+r,v)-high(u-r,v),2*r))
  cyl(o,cream,0,0,0,r*2,.05,r*2);cyl(o,letter?0x3a4048:0x2f4a63,0,.012,0,r*2-.5,.05,r*2-.5)
  if(letter){for(const d of [-1,1])box(o,gold,d*1.1,.03,0,.5,.04,3.4);box(o,gold,0,.03,0,1.8,.04,.5)}
}
function decor(g,o,Y,{high,post,block}){
  for(const q of Y.shows)field(o,high,q.u,q.v,craftBy[q.type].size+.5)
  for(const q of stands(Y.site))field(o,high,Y.site.x-q.x,Y.site.z-q.z,5.4,true) // the site looks north: u and v are x and z turned round
  // The gate one walks in by.
  const G1=Y.gate,y=high(G1.u,G1.v)
  for(const d of [-1,1]){const u=G1.u+d*G1.wide/2;box(o,dark,u,y+2.1,G1.v,.34,4.2,.34);box(o,gold,u,y+.3,G1.v,.44,.6,.44);post(u,G1.v,.5,4.2)}
  box(o,dark,G1.u,y+4.3,G1.v,G1.wide+.8,1.1,.3);lit(o,0xffe2ae,LAMP,G1.u,y+3.7,G1.v,G1.wide-.6,.07,.16)
  for(const d of [0,1]){const s=group(g,G1.u,y,G1.v,d*Math.PI);sign(s,'KOPTERIÕU VURR',0,4.44,.17,7.6,.66,'#22262e','#f2b632');sign(s,'Istu sisse · proovilend tasuta',0,3.95,.17,7.6,.3,'#22262e','#ffffff')}
  // Low lamps along the front, and red ones round the pads from which one flies.
  for(const u of [-19,-14.5,-9.5,9.5,14.5,19]){const h=high(u,Y.gate.v);cyl(o,dark,u,h+.4,Y.gate.v,.2,.8,.2);lit(o,0xffe2ae,LAMP,u,h+.86,Y.gate.v,.26,.14,.26);post(u,Y.gate.v,.3,.9)}
  for(const u of [-7.5,7.5,-22.5,22.5])for(const v of [-15,-25]){const h=high(u,v);lit(o,0xff5a3c,LAMP,u,h+.1,v,.22,.2,.22)}
  // The office: a glass hut with a counter; on its roof a rotor for a sign.
  const F=Y.office,k=group(o,F.u,high(F.u,F.v),F.v,F.a)
  box(k,steel,0,.05,.4,7,.14,5.2);box(k,cream,0,1.6,-1.6,6,3,.16);for(const d of [-1,1]){box(k,cream,d*2.95,1.6,-.5,.16,3,2.2);lit(k,0x9fc4c9,ROOM,d*2.9,1.9,-.5,.24,1.5,1.5)}
  box(k,dark,0,3.25,-.1,7,.3,4.2);box(k,red,0,3.02,1.98,7,.7,.12);box(k,0xb4794a,0,.62,.8,4.8,1,.7);box(k,cream,0,1.15,.8,5,.08,.9)
  box(k,dark,-1.4,1.37,.8,.6,.4,.05);cyl(k,0xffffff,1.5,1.26,.8,.12,.15,.12);box(k,0x7a4a2b,0,2.05,-1.5,4.8,1.3,.06);for(let i=0;i<3;i++)box(k,[0x4f8fae,0x9fd0e8,0x5fb3cf][i],-1.5+i*1.5,2.05,-1.45,1.2,.9,.04)
  lit(k,0xffe2ae,LAMP,0,3.05,.6,4,.06,.4);cyl(k,dark,0,3.8,0,.14,.9,.14);for(const d of [.5,2.07])box(k,gold,0,4.25,0,3.4,.05,.24).rotation.y=d
  const s=group(g,F.u,high(F.u,F.v),F.v,F.a);sign(s,'KOPTERID',0,3.02,2.05,6.4,.56,'#c0452f','#ffffff');block(F.u,F.v,6.4,3.8,3.4,F.a)
  // The windsock.
  const m=20,n=8,h=high(m,n);cyl(o,cream,m,h+2.6,n,.14,5.2,.14);post(m,n,.3,5)
  const w=group(o,m,h+5,n,.9);for(let i=0;i<5;i++)cyl(w,i%2?cream:red,.45+i*.5,-.03*i*i,0,.62-i*.07,.5,.62-i*.07).rotation.z=Math.PI/2-.06*i
  // Cones and a tool trolley by the last one: somebody has just polished it.
  for(const [u,v] of [[19.4,-3.4],[18.6,3.6],[-19,-3]]){const y=high(u,v);box(o,dark,u,y+.03,v,.42,.06,.42);spire(o,0xf2662a,u,y+.36,v,.34,.66,.34)}
  {const y=high(18.4,-1);box(o,0xc8102e,18.4,y+.5,-1,.95,.7,.55);box(o,dark,18.4,y+.88,-1,1,.06,.6);for(const d of [-.35,.35])cyl(o,dark,18.4+d,y+.09,-1,.16,.12,.16).rotation.x=Math.PI/2;block(18.4,-1,1,.6,.9)}
}
// What one sees from the seat: the panel, two sticks, the posts of the windscreen and the edge of the roof. The model is a shell without an inside.
function cabin(o,type){
  const [x,z]=layouts[type].pilot,W={saask:.62,kiil5:.9,kotkas:1}[type],g=group(o,0,1.43,0),f=z-.86
  box(g,0x23262b,0,-.3,f-.12,W*1.7,.42,.4);box(g,0x15171b,0,-.62,f+.1,.4,.5,.34)
  const P=group(g,0,-.06,f+.02);P.rotation.x=.72;box(P,0x33373d,0,0,0,W*1.7,.06,.44);box(g,0x1a1c20,0,.1,f-.2,W*1.74,.05,.3)
  for(let i=0,n=type==='saask'?4:6;i<n;i++){const u=(i-(n-1)/2)*.235;cyl(P,0xb9bec4,u,.032,-.05,.2,.02,.2);cyl(P,0x0f1114,u,.038,-.05,.175,.02,.175);box(P,0xf2efe6,u+.018,.051,-.07,.012,.006,.07).rotation.y=.5-i*.5;box(P,0xff5a3c,u,.051,0,.05,.006,.012)}
  box(P,0x3f8fc9,0,.034,.135,.34,.012,.12)
  for(const d of [-1,1]){
    cyl(g,0x15171b,d*Math.abs(x),-.38,z-.42,.04,.5,.04).rotation.x=-.14;box(g,0x24272c,d*Math.abs(x),-.12,z-.46,.06,.16,.07)
    const a=box(g,0x2b2f38,d*W*.78,.34,f+.16,.05,.95,.05);a.rotation.set(.5,0,d*.22);box(g,0x2b2f38,d*W,-.28,z,.06,.1,1.5);box(g,0x3a3029,d*Math.abs(x),-.6,z+.1,.46,.14,.5)
  }
  if(type!=='saask')box(g,0x2b2f38,0,.5,f-.06,.04,1.1,.04).rotation.x=.5
  box(g,0x3a3e45,0,.84,z-.32,W*1.3,.05,.14);box(g,0x3a3e45,0,-.7,z,W*2,.04,2)
  batch(g);return g
}
const speed=n=>n+' m/s'
const vurr=yard(Y,{
  icon:'H',say,model:heliModel,decor,cabin,body:bodiesOf,seat:1.1,eye:()=>1.43+.42,eyeAt:()=>[1.5,14.5,3.4],
  keeper:{gear:0,bag:0,model:1,hair:3,hairColor:5,fit:[5,3,1,3,1,2]},
  short:t=>layouts[t].seats.length+1+' kohta · '+craftBy[t].fly.speed+' m/s',
  facts:t=>[['Kohti',String(layouts[t].seats.length+1)],['Kiirus',speed(craftBy[t].fly.speed)],['Lennuluba','pole vaja']],
  words:{place:'Kopteriõu',not:'ei lennata',pick:'Vali kopter',all:'Kopterid',yours:'Sinu kopter',show:'Tahan kopterit valida',trial:'Proovilend',
    police:'Politsei otsib sind: osta ja ära lennata saad, proovilendu nii kaua ei anta.',
    waits:'Ostetud kopter ootab siin platsil. Hiljem tood selle telefonist lähimale lagedale platsile.',
    full:'Platsid on praegu kinni: ostetud kopteri tood telefonist enda juurde.',
    harm:'Kui kukub, oled kohe siin tagasi, terve ja tasuta.',
    stands:'Kopter on sinu ja ootab platsil',phone:'Kopter on sinu · too see telefonist „Sõidukid“ alt'}
})
onFrame(343.8,vurr.frame)
onFrame(206.5,()=>{const k=vurr.keys();if(k)G.courtKeys=k})
onFrame(505.7,vurr.view)
onPrompt(159.6,()=>vurr.prompt(ask))
onKey(58.5,e=>vurr.key(e))
testApi({heliYard:vurr.test})
