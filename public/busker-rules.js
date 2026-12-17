// B1080: the accordion player of Balti jaama tunnel also plays outdoors, before the waiting pavilion.
// Pure rules: where, when, how loud, and the hat everybody in the city fills together.
import {frames,world} from './balta.js'
import {waltz} from './tunes.js'
import {loudness as fade,gift,collected} from './plugins/tunnel/rules.js'
export {gift,collected}

// Station frame: u along the tracks, v towards Toompuiestee. The pavilion's front wall is at u 71.9, and
// he stands a step before it with his back to the glass, looking at the platforms.
const f=frames.jaam,at=(u,v)=>{const [x,z]=world(f,u,v);return {x,z}}
export const spot={...at(70.4,-18.6),a:f.a+Math.PI/2}
export const hatAt=at(69.2,-18.2),board={...at(71.3,-16.6),a:f.a-Math.PI/2}
export const who='Lõõtsamängija',tune=waltz,key='jar:ootesaal',goal=150
export const cause='KOGUN AUTO JAOKS',thanks='Aitäh! Juba üks ratas on olemas',reached='Lõõtsamängija sai auto raha kokku!'
// Two full waltzes and a short rest, on the clock everybody shares.
export const playing=tune.seconds*2,turn=playing+8
export const onStage=t=>{const at=((t%turn)+turn)%turn;return at<playing?at:-1}
// Outdoors the sound dies sooner than in the tunnel.
export const loudness=metres=>fade(metres*1.15)
export const sumOf=jar=>Number.isSafeInteger(jar?.sum)?jar.sum:0
export const filled=jar=>({x:Math.round(spot.x*10)/10,z:Math.round(spot.z*10)/10,sum:sumOf(jar)+gift})
export const notice=jar=>cause+' · €'+collected(sumOf(jar),goal).now+' / €'+goal
