// B2074: a room that stands at its real place while the city goes on round it (a luxury home, plugins/maakler): w.game.live() is true.
// Most of the page asks "in the city or in a room?" and leaves the city alone in a room. These steps of the frame draw or move the city,
// so in a live room they are run as if one stood outdoors: the tiles, the traffic, the sky's weather, the lamps, the water, the far
// silhouette. What talks to the player (prompts, errands, chases) is not among them. By file, or file and order where it has more steps.
const all=new Set(['car-models.js','trains.js','ships.js','ferry.js','ferry-harbour.js','ferry-queue.js','yacht.js','night.js','lamps.js','puddle.js','skyline.js','middle.js','led-posts.js','wet-reflect.js',
  'water-rings.js','motes.js','splash.js','exposure.js','vignette.js','flare.js','grading.js','mist.js','cloudshade.js','stars.js','rain-light.js','snow-drift.js','thunder.js','back-light.js','near-plane.js','aerial.js','volfog.js','ambience.js','leaves.js','puffs.js','climate.js'])
const some={'main.js':[100,100.5,102],'boats.js':[483],'trains.js':[202],'yacht.js':[483.5],'own-craft.js':[484]}
export const showsCity=(at,order)=>{const f=String(at).split(/[:?]/)[0];return some[f]?some[f].includes(order):all.has(f)}
// fn as one outdoors: get() is {w, p}.
export const asOutdoors=(fn,get)=>dt=>{
  const {w,p}=get(),game=w?.game
  if(!game?.live?.())return fn(dt)
  const room=p.room;w.game=null;p.room='city'
  try{return fn(dt)}finally{w.game=game;p.room=room}
}
export const live=w=>!!w?.game?.live?.()
