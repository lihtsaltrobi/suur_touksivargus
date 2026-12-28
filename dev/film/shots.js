// B1999: a chapter's shots for the camera (dev/trailer-page.js): the data of ptk/<nr>.js and the staging of
// ptk/<nr>-kaadrid.js put together by name.
import {renderer} from '/game.js'
import {chapter} from '/__trailer/__V__-data.js'
import {spoken} from '/__trailer/__V__-time.js'
import {scenes} from '/__trailer/__V__-scenes.js'
import {mouths,script,scene_,posed,heads,wipe,tidy,talk} from '/__trailer/__V__-stage.js'

if(!renderer.isWebGLRenderer)throw Error('the film is drawn with WebGL: node --import ./dev/film/webgl.mjs dev/trailer.mjs serve --film') // docs/film.md
const voices=await (await fetch('/__trailer/__V__-voices.json')).json()
script(spoken(chapter,voices));mouths(!!chapter.lips)
export const shots=chapter.shots.filter(q=>!q.black).map(q=>{
  const s=scenes[q.name]||scenes[q.like];if(!s)throw Error('no scene '+q.name)
  const o={blur:6,settle:true,wait:8000,time:chapter.time,season:chapter.season,weather:chapter.weather,...s,...q}
  // from: how far into a scene of several shots this one begins, so that a cut goes on in the same movement.
  const at=q.from||0,cold=o.season==='winter'
  return {...o,cam:(t,k)=>s.cam.call(o,t+at,k),
    act(t,k){scene_(q.name);wipe();s.act?.call(o,t+at,k,t);tidy()},
    after(t){posed(cold);s.after?.call(o,t+at)},late(t){heads();talk();s.late?.call(o,t+at)}}
})
