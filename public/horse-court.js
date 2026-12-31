// B1570, B1595: "viis miinust" against a bot on an outdoor court, on the rules and keys of the Vana-Kalamaja court
// (plugins/horse/rules.js): E takes the ball, F held gathers power, letting go throws; a basket makes the other match it
// from the gold spot, a missed match is a minus, five minuses lose. In its turn the bot walks to its spot (or the gold
// one) and throws. Each court (Andrus at Varbola, the band at Võsu) is one horseCourt({…}) with its own rim and spots.
import {group,box,orb} from './art.js'
import {reach as ballReach,power,toHoop,offSpot,arc,flightMs,prize,outAt} from './plugins/horse/rules.js'
import {toast} from './hud.js'
import * as sound from './sound.js'
import {G,onKey,onSetup,onFrame,ask,p,w,ui,stats,outside,distance,floor,down} from './game.js'
import {earn} from './earn.js'

const courts=[]
function ballModel(){
  const g=group(outside);orb(g,0xd8621f,0,0,0,.24,.24,.24)
  box(g,0x1a1a1a,0,0,0,.245,.012,.012);box(g,0x1a1a1a,0,0,0,.012,.245,.012);box(g,0x1a1a1a,0,0,0,.012,.012,.245)
  return g
}
function spotRing(){const g=group(outside);for(let i=0;i<16;i++){const a=i/16*Math.PI*2;box(g,0xffce36,Math.cos(a)*.7,.05,Math.sin(a)*.7,.28,.04,.1).rotation.y=-a}return g}
// The hand: beside the shooter, a little ahead.
export const hand=(x,z,a)=>({x:x+Math.cos(a)*.45-Math.sin(a)*.2,z:z-Math.sin(a)*.45-Math.cos(a)*.2})

// rules: court() of plugins/horse/rules.js; name: the bot's name in the texts; bot(): its person {at,to,face,mode} or
// null; wait: where it waits off the court; end(winner): the game is over ('player' or the bot); home(q): the bot
// back where it was before the game; far: metres from the rim that call the game off.
export function horseCourt({rules,name,bot,wait,end,home=q=>{q.mode='';q.to=null},far=40}){
  const {rim,startGame,shoot,ballSpot,spotFor,botThrow,botChance}=rules,id=rules.bot
  let game=null,ball=null,ring=null,charging=null
  const minus=s=>'sina −'+(s.scores.player||0)+' : −'+(s.scores[id]||0)+' '+name
  const flying=()=>!!game?.shot&&!game.shot.landed
  function start(){
    game={s:startGame(),t:0,shot:null};charging=null
    ball??=ballModel();ring??=spotRing()
    const q=bot();if(q){q.mode='play';q.to=wait;q.face=rim}
    toast('Viis miinust · sina alustad · E võtab palli, hoia F ja lase lahti · '+outAt+' miinust kaotab')
  }
  function stop(text){
    if(text)toast(text)
    game=null;charging=null;if(ball)ball.visible=false;if(ring)ring.visible=false
    const q=bot();if(q&&q.mode==='play')home(q)
  }
  function take(){
    if(!game||game.s.turn!=='player'||game.s.owner||flying())return
    const b=ballSpot(game.s)
    if(Math.hypot(p.x-b.x,p.z-b.z)>ballReach)return toast('Mine pallile lähemale')
    game.s={...game.s,owner:'player'}
  }
  function throwBy(who,from,pw){
    const s=shoot(game.s,who,from,pw)
    if(s===game.s)return
    game.s=s;game.shot={...s.attempt,t:performance.now()};game.t=0
    sound.blip()
    if(who==='player'&&s.attempt.hit)earn(stats,prize,'horse')
    toast((who==='player'?'Sina':name)+(s.attempt.out?' · viis miinust!':s.attempt.hit?' · korv!':' · mööda')+' · '+minus(s))
  }
  const holding=()=>!!game&&game.s.turn==='player'&&game.s.owner==='player'&&!flying()&&!p.ride&&!ui.modal
  function letGo(){
    if(!charging||!game)return
    const pw=power(performance.now()-charging);charging=null
    if(!holding())return
    if(game.s.challenge&&offSpot(p,game.s.attempt))return toast('Mine tagasi kuldsesse ringi')
    throwBy('player',{x:p.x,z:p.z,a:p.a},pw)
  }
  function play(dt){
    if(!game)return
    if(p.room!=='city'||w.game||p.ride||down()||distance(rim)>far)return stop('Viis miinust jäi pooleli')
    game.t+=dt
    const s=game.s,q=bot(),base=floor(rim.x,rim.z)
    ring.visible=!!s.challenge
    if(s.challenge)ring.position.set(s.attempt.x,floor(s.attempt.x,s.attempt.z),s.attempt.z)
    ball.visible=true
    if(game.shot&&!game.shot.landed){
      const u=(performance.now()-game.shot.t)/flightMs
      if(u<1){const b=arc(game.shot,Math.max(0,u));ball.position.set(b.x,base+b.y,b.z);ball.rotation.x+=dt*8;return}
      game.shot.landed=true;game.t=0
      if(game.shot.hit)sound.clang()
      if(s.done){const who=s.done;stop();return end(who)}
      if(q)q.to=s.turn===id?spotFor(s,p):wait
    }
    if(s.turn==='player'){
      if(s.owner==='player'){const h=hand(p.x,p.z,p.a);ball.position.set(h.x,p.y+1.22,h.z)}
      else{const b=ballSpot(s);ball.position.set(b.x,floor(b.x,b.z)+.24,b.z)}
      return
    }
    // The bot's turn: it takes the ball, walks to its spot and throws; it makes about half.
    const at=q?q.at:spotFor(s,p),h=hand(at.x,at.z,Math.atan2(at.x-rim.x,at.z-rim.z))
    ball.position.set(h.x,floor(at.x,at.z)+1.22,h.z)
    if(s.owner!==id)game.s={...s,owner:id}
    if((!q||!q.to||Math.hypot(q.at.x-q.to.x,q.at.z-q.to.z)<.2)&&game.t>1.8){
      const from={x:at.x,z:at.z},t=botThrow(from,Math.random()<botChance(toHoop(from,rim)),Math.random())
      throwBy(id,t,t.pw)
    }
  }
  // The objective line while playing.
  function line(){
    const g=game.s,d=toHoop(p,rim)
    return (flying()?'Vaata, kuhu pall lendab':g.turn===id?'Oota, '+name+' viskab':charging?'Lase lahti, kui jõud on õige: '+power(performance.now()-charging).toFixed(1)+'/'+d.toFixed(1)+' m':g.owner==='player'?'Viska korvi'+(g.challenge?' kuldsest ringist':'')+' · hoia F kauguse jaoks':'Võta pall (E)')+' · miinuseid '+minus(g)
  }
  // E by the loose ball in the player's turn.
  function prompt(){
    if(!game||game.s.turn!=='player'||game.s.owner||flying())return false
    const b=ballSpot(game.s)
    return Math.hypot(p.x-b.x,p.z-b.z)<ballReach&&ask('E','Võta pall · viis miinust',take)
  }
  const c={start,stop,take,play,line,prompt,letGo,holding,
    get game(){return game},
    get charging(){return charging},set charging(v){charging=v},
    // Throws as if F were held for ms milliseconds (tests).
    hold(ms){if(!holding())return false;charging=performance.now()-ms;letGo();return true}}
  courts.push(c)
  return c
}
// Phones get E and F buttons while any game is on.
onFrame(206,()=>{G.courtKeys=courts.some(c=>c.game)?['E','F']:null})
// F with the ball in the hand gathers power before the snack (59) or a crate (1000) take the key; letting go throws.
onKey(58,e=>{
  if(e.code!=='KeyF')return
  const c=courts.find(c=>c.holding())
  if(!c)return
  c.charging??=performance.now()
  return true
})
onSetup(()=>addEventListener('keyup',e=>{if(e.code==='KeyF')for(const c of courts)c.letGo()}))
