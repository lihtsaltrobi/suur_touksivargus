// B1312: while the player stands and talks to somebody, or has a question of theirs open, the street behind goes softly out of
// focus (talk-focus-rules.js says when, focus.js draws it). A row in the settings (H): Teravussügavus. Kept in this
// browser; without a choice it is on, and off on the lower graphics settings and on phones. Off, or with nobody to talk to,
// nothing is drawn and no picture is held. The phone camera's „Hägune taust" has its own button and does not ask this one.
import {setting,noFloats} from './settings-list.js' // B2040
import {T} from './art.js'
import {modes,labels,known,active,storeKey,subject,threat,step,amount,street} from './talk-focus-rules.js'
import {soft,able,prepare} from './focus.js'
import {level} from './quality.js'
import {early} from './precompile.js'
import {aiming} from './weapons-play.js'
import {asked} from './question.js'
import {active as scene} from './cutscene.js'
import {distance as toLine} from './shapes.js'
import {G,onFrame,testApi,camera,talk,town,stats,down,w,p} from './game.js'

let choice=null
try{choice=known(localStorage.getItem(storeKey))}catch{}
const coarse=globalThis.matchMedia?.('(pointer:coarse)').matches||false
export const mode=()=>able()?active(choice,level(),coarse):'off'
export function choose(m){
  choice=known(m);if(mode()==='on')prepare()
  try{choice?localStorage.setItem(storeKey,choice):localStorage.removeItem(storeKey)}catch{}
}
// Its programs behind the loading screen, not in the first picture of a talk.
early(()=>{if(mode()==='on')prepare()})

const fight={health:0,at:null},v=new T.Vector3(),state={t:0,want:null}
// How far along the view somebody's chest is, 0 when they are not in the picture.
function ahead(q){
  if(!q)return 0
  v.set(q.x,(q.y||0)+1.2,q.z).applyMatrix4(camera.matrixWorldInverse)
  const d=-v.z;if(d<.3)return 0
  v.applyMatrix4(camera.projectionMatrix)
  return Math.abs(v.x)<.92&&Math.abs(v.y)<1.2?d:0
}
const onStreet=()=>p.room==='city'&&!w.game&&!G.indoor&&(town.current(p.x,p.z)?.ways||[]).some(q=>street(q)&&toLine(q.line,p.x,p.z,q.width/2+.5)<q.width/2+.3)
// After every camera (view.js 500 to cinema.js 590).
onFrame(598,dt=>{
  const inFight=threat(fight,{health:stats?.health??100,wanted:w.wanted,aiming:aiming()||G.fireHeld,down:!!down()||!!G.rescue},G.elapsed)
  if(mode()==='off'){state.t=soft.amount=0;state.want=null;return}
  const chat=talk?.chat,who=asked()||chat&&talk.held.get(chat.id)?.at
  state.want=null
  if(who){
    camera.updateMatrixWorld()
    state.want=subject({talk:ahead(who),self:ahead(p),threat:inFight,scene:scene(),road:onStreet(),
      moving:!!p.moving||!!G.passenger||!!p.ride&&Math.abs(p.speed||0)>1})
  }
  if(state.want){soft.near=state.want.near;soft.far=state.want.far}
  state.t=step(state.t,!!state.want,dt);soft.amount=amount(state.t)
})
setting({id:'dof',tab:'graafika',order:70,name:'Teravussügavus',help:'Tänav läheb häguseks, kui kellegagi räägid.',
  now:()=>mode()==='on',pick:v=>choose(v?'on':'off'),reset:()=>choose(null),off:()=>able()?'':noFloats})
testApi({talkFocus:{state,soft,choose,get mode(){return mode()},get choice(){return choice}}})
