// B1042: Treener Välk (powers-rules.js) stands in Otepää and on Elva street in Tartu. E at him sells the Tähetolm
// drink and its superpower: a higher jump, a faster run or a tougher skin, for a minute. The jump is lifted after
// movement.js starts it, the pace multiplies G.pace after uphill.js sets it, the skin is G.toughness for wounds.js.
import {figure,sign,group,dispose} from './art.js'
import {lift} from './jump-rules.js'
import {toast} from './hud.js'
import {folk,isDown} from './folk.js'
import * as sound from './sound.js'
import {coach,spots,kinds,power,on,left} from './powers-rules.js'
import {G,onFrame,onPrompt,testApi,ask,p,w,stats,ui,outside,distance,floor,afar} from './game.js'
import {purse} from './purse.js'

const built=new Map()
let mine=null,lastJump=null,warned=false
const now=()=>performance.now()
function build(s){
  const g=group(outside),o=figure(g,0,{model:0,skin:1,hair:0,gear:2,fit:[6,6,1,6,0,4],bag:3})
  sign(g,coach.name+' · ⚡ '+coach.drink,0,2.55,0,2.6,.5,'#ffd23f','#1a1a2e',true)
  g.position.set(s.x,floor(s.x,s.z),s.z);g.rotation.y=s.a
  folk(g,{name:coach.name,model:o,role:true}) // B1920
  return {g,o}
}
onFrame(224,()=>{
  // Build the coach near the player, take him away far off.
  let least=Infinity
  for(const s of spots){
    const d=Math.hypot(p.x-s.x,p.z-s.z),b=built.get(s.id);least=Math.min(least,d)
    if(d<coach.near&&!b&&p.room==='city')built.set(s.id,build(s))
    else if(b&&(d>coach.near+30||p.room!=='city')){dispose(b.g);built.delete(s.id)}
    else if(b)b.g.position.y=floor(s.x,s.z)
  }
  const t=now()
  if(mine&&t>=mine.until){toast('⚡ '+kinds[mine.kind].name+' sai otsa');mine=null;G.toughness=undefined}
  if(!mine||w.game){G.toughness=undefined;return mine||built.size?undefined:afar(least,coach.near)}
  if(!warned&&left(mine,t)<=10){warned=true;toast('⚡ '+kinds[mine.kind].name+' · veel 10 s')}
  if(on(mine,'jump',t)&&p.jump&&p.jump!==lastJump&&G.vy>0){lastJump=p.jump;G.vy+=lift*(kinds.jump.jump-1)}
  if(on(mine,'speed',t))G.pace=(G.pace??1)*kinds.speed.pace
  G.toughness=on(mine,'shield',t)?kinds.shield.take:undefined
})
const nearSpot=()=>spots.find(s=>built.has(s.id)&&!isDown(built.get(s.id).g)&&distance(s)<coach.reach)
function sell(kind){
  if(stats.money<coach.price)return toast(coach.drink+' maksab €'+coach.price)
  // B1627: paid with its own reason, so the server knows Kilbinahk is on when it works out damage (server/health.mjs).
  purse.change(-coach.price,'power-'+kind);mine=power(kind,now());warned=false;lastJump=p.jump
  sound.ping?.();toast('⚡ '+kinds[kind].name+' · '+coach.seconds+' s · '+kinds[kind].text)
}
onPrompt(154,()=>{
  if(w.game||p.ride||p.seat||p.room!=='city')return false
  const s=nearSpot()
  return !!s&&ask('E',coach.name+' · '+coach.drink+' €'+coach.price,()=>ui.choose(coach.name,
    'Tähetolm on minu enda segu, mis annab minutiks ühe supervõime. Vali, mida tahad.',
    Object.entries(kinds).map(([k,o])=>[o.name+' · '+o.text+' · €'+coach.price,()=>sell(k),stats.money<coach.price])))
})
testApi({powers:{get mine(){return mine},sell,built:()=>[...built.keys()],end:()=>{if(mine)mine.until=now()}}})
