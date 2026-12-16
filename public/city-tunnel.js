// B885: going down into Balti jaama tunnel from the two entrances that have no marker of their own.
import {arms,jaam,outside} from './plugins/tunnel/rules.js'
import {plugins,distance,p,onPrompt,ask} from './game.js'
import {enter} from './rooms.js'

onPrompt(172,()=>{
  if(p.y>60)return
  const a=arms.find(a=>a!==jaam&&distance(outside(a))<2.3)
  return a&&ask('E','Balti jaama tunnel',()=>{const game=plugins.find(g=>g.id==='tunnel');if(game)enter(game)})
})
