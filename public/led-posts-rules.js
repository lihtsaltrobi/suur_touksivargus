// B2202: the LED posts of Vabaduse väljak: the five northern light masts of the square's east side (vabaduse-column-rules.js) have rings
// of light round them from the foot to the arm. What they show, when, and how fast it moves: from the server's clock alone, so
// every player sees the same at the same moment. Pure; led-posts.js draws it.
import {masts} from './vabaduse-column-rules.js'

// How many of them (from the photograph), the rings' lowest and highest point over the foot, metres between two, half the band's width.
export const COUNT=5,LOW=.5,HIGH=17.3,RING=.19,HALF=.2
export const lit=masts.slice(0,COUNT)
// One round of the show in seconds: the colours and how long each stays. The colours fade into each other over FADE.
export const show=[['white',80],['mixed',60],['white',60],['ukraine',40]],PERIOD=show.reduce((s,q)=>s+q[1],0),FADE=6
// A wave passes a place once in WAVE seconds, the mixed colours go round in HUES; both whole times in a round. LONG: metres of
// post a wave takes; BESIDE: how far (of a wave) the next post is behind.
export const WAVE=8,HUES=60,LONG=11,BESIDE=.16
const kinds={white:0,mixed:1,ukraine:2}

// The days on which the Estonian flag is flown (Flag Act; list as in Wikipedia's "Flag of Estonia", 2026-12): [month, day] or the
// nth weekday (0 Sunday) of a month. Election days are not known here.
const fixed=['1-3','2-2','2-24','3-14','4-23','5-9','6-1','6-4','6-14','6-23','6-24','8-20','9-1'],moving=[[5,0,2],[9,0,2],[10,6,3],[11,0,2]]
export function flagDate(month,day,weekday){
  return fixed.includes(month+'-'+day)||moving.some(([m,w,n])=>m===month&&w===weekday&&Math.ceil(day/7)===n)
}
const parts=new Intl.DateTimeFormat('en-US',{timeZone:'Europe/Tallinn',year:'numeric',month:'numeric',day:'numeric'})
// By the real date in Tallinn, as the Christmas market goes.
export function flagDay(now){
  const q={};for(const {type,value} of parts.formatToParts(now))q[type]=+value
  return flagDate(q.month,q.day,new Date(Date.UTC(q.year,q.month-1,q.day)).getUTCDay())
}
// out: [blue-white, mixed, Ukraine, Estonia], how much of each, together 1; filled in place. t: seconds into the round.
export function mix(t,flag,still,out){
  out[0]=out[1]=out[2]=out[3]=0
  if(flag){out[3]=1;return out}
  if(still){out[0]=1;return out}
  for(let i=0,from=0;i<show.length;i++){
    const to=from+show[i][1]
    if(t<to){
      const k=Math.min(1,(to-t)/FADE),s=k*k*(3-2*k)
      out[kinds[show[i][0]]]+=s;out[kinds[show[(i+1)%show.length][0]]]+=1-s
      break
    }
    from=to
  }
  return out
}
export const roundAt=now=>(now/1000)%PERIOD

const f=v=>v.toFixed(4)
// h metres up a post, i its number; ledMix as mix() gives, ledTurn: x the wave's, y the hues' angle and share.
export const glsl=`
vec3 ledColour(float h,float i){
  float a=6.2832*(h/${f(LONG)}-i*${f(BESIDE)})-ledTurn.x,w=.5+.5*sin(a),live=.72+.28*w;
  vec3 c=ledMix.x*mix(vec3(.03,.045,.95),vec3(.42,.47,1.),w*w);
  c+=ledMix.y*(.1+.9*(.5+.5*cos(6.2832*(h/26.+i*.13-ledTurn.y+vec3(0.,.33,.67)))))*live;
  c+=ledMix.z*mix(vec3(1.,.62,.02),vec3(.02,.2,1.),smoothstep(-.3,.3,h-${f((LOW+HIGH)/2)}))*live;
  float part=(h-${f(LOW)})/${f((HIGH-LOW)/3)};
  c+=ledMix.w*mix(mix(vec3(.85,.9,1.),vec3(.006),smoothstep(.96,1.04,part)),vec3(.01,.24,1.),smoothstep(1.96,2.04,part))*live;
  return c;
}`
