// B2065: where the photographer of dev/home-photos.mjs stands. Pure.
import {catalog,bounds} from '../public/plugins/home/layout.js'
import {plan,starter} from '../public/plugins/maakler/rules.js'
import {sunDisc} from '../public/clock.js'
export const FOV=56,WALL=2.8,ASPECT=1.6
const tall=Math.tan(FOV*Math.PI/360),EYE=1.62
// Where a point is in the picture: x and y are -1..1 inside it, d the metres straight ahead (0 or less: behind the lens).
export function framed(v,px,py,pz){
  let fx=v[3]-v[0],fy=v[4]-v[1],fz=v[5]-v[2];const n=Math.hypot(fx,fy,fz);fx/=n;fy/=n;fz/=n
  const r=Math.hypot(fx,fz),rx=-fz/r,rz=fx/r,x=px-v[0],y=py-v[1],z=pz-v[2],d=x*fx+y*fy+z*fz
  return {x:(x*rx+z*rz)/(d*tall*ASPECT),y:(y*r-(x*fx+z*fz)*fy/r)/(d*tall),d}
}
// What one looks for in a room, and what only fills it.
// B2076: the furniture of the styles counts as the plain piece it is made of.
const worthOf=t=>worth[t]||worth[catalog[t].piece]||({canopybed:2.2,rocker:1.4,taxibed:2.2,bunk:2.2,singlebed:2,fireplace:1.6,goldtub:1.6,bathtub:1.4,piano:1.4,hottub:2,fountain:1.8,grill:1.6,swingbench:1.8,firepit:1.6,lounger:1.5,parasoltable:1.6})[t]||1
const worth={bed:2.2,sofa:1.9,armchair:1.9,dining:1.6,table:1.1,rug:.8,wardrobe:.4,fridge:.7,shelf:.7,low:.5,desk:.8,plant:1.2,lamp:1.2}
const inBox=(x,z,b,by)=>Math.abs(x-b.x)<b.w/2+by&&Math.abs(z-b.z)<b.d/2+by
const crosses=(x0,z0,x1,z1,b,by)=>{for(let k=.02;k<.97;k+=.03)if(inBox(x0+(x1-x0)*k,z0+(z1-z0)*k,b,by))return true;return false}

// In a room: at eye height by its walls, a corner first, where the most furniture is in the picture, each piece as large as it
// gets, nothing right before the lens, and a strip of the ceiling with its lamps at the top of the picture (B2147).
export function roomCams(l,layout=starter(l)){
  const p=plan(l),items=layout.items.filter(o=>['floor','top'].includes(catalog[o.t].at)).map(o=>({t:o.t,x:o.x,z:o.z,...bounds(o),h:catalog[o.t].h||.02}))
  const hut=p.zones.find(z=>z.kind==='saun'),solid=[...p.walls.filter(w=>!w.glass),...items.filter(o=>o.h>1.3)]
  const cams=(zone,room)=>{
    const {x,z,w,d,kind}=zone,out=[],here=items.filter(o=>inBox(o.x,o.z,zone,0)&&!(kind!=='saun'&&hut&&inBox(o.x,o.z,hut,0))),near=.32
    const stands=[];for(let i=0;i<=8;i++)for(let j=0;j<=8;j++)if(i%8===0||j%8===0||kind==='elutuba'&&i%2===0&&j%2===0)stands.push([i,j])
    for(const [i,j] of stands){
      const cx=x+(i/8-.5)*(w-2*near),cz=z+(j/8-.5)*(d-2*near)
      if(kind!=='saun'&&hut&&inBox(cx,cz,hut,.3)||items.some(o=>inBox(cx,cz,o,o.h>1?.3:.05)))continue
      const corner=(i%8===0)+(j%8===0)
      for(let turn=0;turn<24;turn++){
        const a=turn*Math.PI/12,ux=Math.sin(a),uz=Math.cos(a)
        // Not at a wall right before the lens: the room goes on for some metres to both sides of the middle.
        let far=0,deep=0
        for(const s of [-.5,0,.5]){
          const vx=Math.sin(a+s),vz=Math.cos(a+s);let q=.2;while(q<14&&inBox(cx+vx*q,cz+vz*q,room,0)&&!p.walls.some(b=>inBox(cx+vx*q,cz+vz*q,b,.06)))q+=.2
          far=Math.max(far,q*Math.cos(s));deep+=Math.min(q,5)
        }
        if(far<1.4)continue
        const pitch=Math.max(.07,FOV*Math.PI/360-Math.atan((WALL-EYE)/far)-.1),v=[cx,EYE,cz,cx+ux,EYE-Math.tan(pitch),cz+uz]
        let score=deep*.12+corner*.35+(kind==='saun'&&i===8&&j===8?6:0)
        for(const o of here){
          let x0=9,x1=-9,y0=9,y1=-9,close=9
          for(const sx of [-1,1])for(const sz of [-1,1])for(const y of [0,o.h]){
            const f=framed(v,o.x+sx*o.w/2,y,o.z+sz*o.d/2);close=Math.min(close,f.d);if(f.d<.1)continue
            x0=Math.min(x0,f.x);x1=Math.max(x1,f.x);y0=Math.min(y0,f.y);y1=Math.max(y1,f.y)
          }
          const whole=(x1-x0)*(y1-y0),part=Math.max(0,Math.min(1,x1)-Math.max(-1,x0))*Math.max(0,Math.min(1,y1)-Math.max(-1,y0))
          if(!(whole>0)||part<=0)continue
          if(close<.7){score-=part*3;continue}
          if(solid.some(b=>!(b.x===o.x&&b.z===o.z)&&crosses(cx,cz,o.x,o.z,b,.05)))continue
          score+=(part/whole)**2*(.5+Math.min(.45,part/4)*4)*worthOf(o.t)
          if(o.h>1.3&&part>.9)score-=(part-.9)*3
        }
        for(const b of p.walls)if(!b.glass&&kind!=='saun')for(const s of [-.45,-.2,0,.2,.45])if(crosses(cx,cz,cx+Math.sin(a+s)*1.7,cz+Math.cos(a+s)*1.7,b,.05))score-=.5
        out.push({score,cam:v,a})
      }
    }
    return out.sort((q,r)=>r.score-q.score)
  }
  const at={},whole={x:0,z:0,w:l.w,d:l.d}
  for(const q of p.zones)if(q.kind!=='köögiNurk'){
    const c=cams(q,whole);if(!c.length)continue
    at[q.kind]=c[0].cam
    // The second picture of a home with one room: the other way.
    if(q.kind==='tuba'||p.zones.length<3&&q.kind==='elutuba')at.nurk=(c.find(o=>Math.cos(o.a-c[0].a)<-.2)||c.find(o=>Math.cos(o.a-c[0].a)<.4)||c[1]).cam
  }
  return at
}

// The hour at which the sun stands on a wall that faces (sin a, cos a): the highest share of its light, the day's middle first.
// shaded(way) tells how much of the wall lies in the shadow of other houses then.
export function sunHour(a,shaded=()=>0){
  let best=null
  for(let m=420;m<=1140;m+=30){
    const s=sunDisc(m),on=s.x*Math.sin(a)+s.z*Math.cos(a),score=Math.min(.75,on)*(on>0?1-shaded(s):1)-Math.abs(m-780)/2600
    if(!best||score>best.score)best={score,minutes:m,on}
  }
  return best
}
