// B1293 (M237): who feels what now, for the faces of face-art.js. Passers-by and players are asked every frame while near
// (eyes.js, 511), from what is there already: a fright, a feeling (temper.js), a fall, a blow, the health everybody is
// sent. Others say it themselves: feel(), express() and say() of face-art.js. Every page works it out for itself;
// nothing is sent for it.
import {feel,express,say,stepFaces,moving} from './face-art.js'
import {walkerMood,playerMood} from './face-rules.js'
import {lineSink} from './voice-rules.js'
import {isDown} from './folk.js'
import {G,onFrame,testApi,camera,w} from './game.js'

// One of each for all, so that asking makes nothing.
const theirs={down:false,fright:null,feel:null,wary:false,officer:false,chase:false},player={down:false,health:0,act:null,aim:false}
export function walkerFace(rec,down,wary){
  theirs.down=down;theirs.fright=rec.fright;theirs.feel=rec.feel&&G.elapsed<rec.feel.until?rec.feel.what:null
  theirs.wary=wary;theirs.officer=!!rec.officer;theirs.chase=w.wanted>0
  const mood=walkerMood(theirs);if(mood)express(rec.actor,mood)
}
// o: the player's actor, q: what is known of them ('me': id).
export function playerFace(id,o,q){
  if(!q)return
  player.down=!!o.pose;player.health=id==='me'?w.stats?.health:q.health;player.act=q.act?.k;player.aim=!!q.aim
  const mood=playerMood(player);if(mood)express(o,mood)
  if(q.talk)say(o,.25) // the microphone is open (voicechat.js)
}
// Whoever has words in a bubble says them (prims-art.js sign(), talk.js). A player's sprites are name, health and stars:
// their words come from chat.js.
lineSink((text,o)=>{
  const who=o?.isSprite?o.parent:o
  if(who?.userData&&!who.body&&/\p{L}{2}/u.test(text))say(who,text)
})
onFrame(511.5,dt=>{
  for(const o of G.officers)if(!isDown(o))express(o,'stern')
  stepFaces(dt,camera.position)
})
testApi({faces:{feel,express,say,get moving(){return moving()}}})
